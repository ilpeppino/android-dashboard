import { spawn } from 'node:child_process';
import type { DeviceInfo } from '../shared/types.js';

function runCommand(args: string[], timeoutMs = 7000): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn('adb', args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    const timer = setTimeout(() => {
      child.kill('SIGTERM');
      reject(new Error(`adb ${args.join(' ')} timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    child.stdout.on('data', (d) => (stdout += d.toString()));
    child.stderr.on('data', (d) => (stderr += d.toString()));

    child.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });

    child.on('exit', (code) => {
      clearTimeout(timer);
      if (code === 0) resolve(stdout);
      else reject(new Error(stderr.trim() || `adb exited with code ${code}`));
    });
  });
}

export async function adbExists(): Promise<boolean> {
  try {
    await runCommand(['version'], 4000);
    return true;
  } catch {
    return false;
  }
}

export async function listDevices(packageName?: string): Promise<DeviceInfo[]> {
  const output = await runCommand(['devices', '-l']);
  const lines = output
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('List of devices'));

  const devices: DeviceInfo[] = await Promise.all(
    lines.map(async (line) => {
      const [id, state, ...rest] = line.split(/\s+/);
      const modelToken = rest.find((token) => token.startsWith('model:'));
      const model = modelToken?.split(':')[1];

      const info: DeviceInfo = { id, state, model };
      if (state !== 'device') return info;

      try {
        const [androidVersion, apiLevel] = await Promise.all([
          runCommand(['-s', id, 'shell', 'getprop', 'ro.build.version.release'], 4000).then((s) => s.trim()),
          runCommand(['-s', id, 'shell', 'getprop', 'ro.build.version.sdk'], 4000).then((s) => s.trim())
        ]);
        info.androidVersion = androidVersion;
        info.apiLevel = apiLevel;
      } catch {
        // Keep basic device info if metadata retrieval fails.
      }

      if (packageName) {
        try {
          const pkg = await runCommand(['-s', id, 'shell', 'dumpsys', 'package', packageName], 5000);
          info.appInstalled = pkg.includes(`Package [${packageName}]`);
          if (info.appInstalled) {
            const versionName = pkg.match(/versionName=([^\s]+)/)?.[1];
            const versionCode = pkg.match(/versionCode=(\d+)/)?.[1];
            info.appVersionName = versionName;
            info.appVersionCode = versionCode;
          }
        } catch {
          info.appInstalled = false;
        }
      }

      return info;
    })
  );

  return devices;
}

export function startLogcatStream(deviceId: string) {
  return spawn('adb', ['-s', deviceId, 'logcat', '-v', 'threadtime'], {
    stdio: ['ignore', 'pipe', 'pipe']
  });
}
