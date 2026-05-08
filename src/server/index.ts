import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'node:http';
import express from 'express';
import cors from 'cors';
import { WebSocketServer } from 'ws';
import { createInterface } from 'node:readline';
import { adbExists, listDevices, startLogcatStream } from './adb.js';
import { loadDashboardConfig } from './config.js';
import { parseLogcatLine, shouldIgnore } from './logParser.js';
import { detectCrash } from './crashDetector.js';
import { redactText } from './redaction.js';
import { Storage } from './storage.js';
import type { CrashReport, DashboardConfig, DeviceInfo, LogEntry, Session } from '../shared/types.js';

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

const HOST = process.env.DASHBOARD_HOST || '127.0.0.1';
const PORT = Number(process.env.DASHBOARD_PORT || '8787');
if (HOST !== '127.0.0.1') {
  console.warn(`[WARN] Non-localhost binding enabled (${HOST}). This can expose diagnostics externally.`);
}

const storage = new Storage();

let config: DashboardConfig = loadDashboardConfig();
let activeProject = config.profiles.find((p) => p.projectName === config.activeProject) ?? config.profiles[0];
let selectedDeviceId = '';
let cachedDevices: DeviceInfo[] = [];
let currentLogs: LogEntry[] = [];
let crashes: CrashReport[] = [];
let currentSession: Session | null = null;
let logcatProc: ReturnType<typeof startLogcatStream> | null = null;

const server = createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

function broadcast(event: string, payload: unknown) {
  const msg = JSON.stringify({ event, payload });
  wss.clients.forEach((client) => {
    if (client.readyState === 1) client.send(msg);
  });
}

function summarizeSessionCounters(log: LogEntry) {
  if (!currentSession) return;
  currentSession.logCount += 1;
  if (log.level === 'E') currentSession.errorCount += 1;
  if (log.level === 'W') currentSession.warningCount += 1;
}

async function refreshDevices() {
  cachedDevices = await listDevices(activeProject.packageName);
  if (!selectedDeviceId && cachedDevices[0]) selectedDeviceId = cachedDevices[0].id;
  broadcast('devices', cachedDevices);
  return cachedDevices;
}

function stopLogStream() {
  if (logcatProc) {
    logcatProc.kill('SIGTERM');
    logcatProc = null;
    broadcast('streamStatus', { active: false });
  }
}

function startLogStream(deviceId: string) {
  stopLogStream();
  selectedDeviceId = deviceId;
  logcatProc = startLogcatStream(deviceId);
  const rl = createInterface({ input: logcatProc.stdout });

  rl.on('line', async (line) => {
    const parsed = parseLogcatLine(line, deviceId, activeProject);
    if (!parsed || shouldIgnore(parsed, activeProject)) return;

    currentLogs.push(parsed);
    if (currentLogs.length > 2000) currentLogs = currentLogs.slice(-2000);
    summarizeSessionCounters(parsed);

    if (currentSession) {
      await storage.saveLog(currentSession.id, parsed);
      await storage.saveSession(currentSession);
    }

    broadcast('log', parsed);

    const maybeCrash = detectCrash([parsed], activeProject);
    if (maybeCrash) {
      crashes.unshift(maybeCrash);
      if (currentSession) {
        currentSession.crashCount += 1;
        await storage.saveSession(currentSession);
        await storage.saveCrash(currentSession.id, maybeCrash);
      }
      broadcast('crash', maybeCrash);
    }
  });

  logcatProc.stderr.on('data', (d) => broadcast('streamError', d.toString()));
  logcatProc.on('exit', () => {
    broadcast('streamStatus', { active: false });
    logcatProc = null;
  });

  broadcast('streamStatus', { active: true, deviceId });
}

app.get('/api/health', async (_req, res) => {
  res.json({ ok: true, adbAvailable: await adbExists(), host: HOST, port: PORT });
});

app.get('/api/projects', (_req, res) => {
  res.json({ config, activeProject });
});

app.post('/api/projects/select', (req, res) => {
  const { projectName } = req.body as { projectName?: string };
  const found = config.profiles.find((p) => p.projectName === projectName);
  if (!found) return res.status(404).json({ error: 'Project not found' });
  activeProject = found;
  config = { ...config, activeProject: found.projectName };
  broadcast('project', activeProject);
  return res.json({ activeProject });
});

app.post('/api/projects/reload', (_req, res) => {
  try {
    config = loadDashboardConfig();
    activeProject = config.profiles.find((p) => p.projectName === config.activeProject) ?? config.profiles[0];
    broadcast('project', activeProject);
    res.json({ ok: true, config, activeProject });
  } catch (error) {
    res.status(400).json({ ok: false, error: (error as Error).message });
  }
});

app.get('/api/devices', async (_req, res) => {
  try {
    const devices = await refreshDevices();
    res.json({ devices, selectedDeviceId });
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

app.post('/api/devices/select', (req, res) => {
  const { deviceId } = req.body as { deviceId?: string };
  if (!deviceId) return res.status(400).json({ error: 'deviceId is required' });
  selectedDeviceId = deviceId;
  res.json({ selectedDeviceId });
});

app.post('/api/logs/start', (req, res) => {
  const { deviceId } = req.body as { deviceId?: string };
  if (!deviceId) return res.status(400).json({ error: 'deviceId is required' });
  startLogStream(deviceId);
  return res.json({ ok: true });
});

app.post('/api/logs/stop', (_req, res) => {
  stopLogStream();
  res.json({ ok: true });
});

app.post('/api/logs/clear', (_req, res) => {
  currentLogs = [];
  crashes = [];
  res.json({ ok: true });
});

app.get('/api/logs', (_req, res) => {
  res.json({ logs: currentLogs, crashes });
});

app.post('/api/session/start', async (req, res) => {
  const { notes } = req.body as { notes?: string };
  if (!selectedDeviceId) return res.status(400).json({ error: 'Select a device first' });
  currentSession = {
    id: `session-${Date.now()}`,
    projectName: activeProject.projectName,
    packageName: activeProject.packageName,
    deviceId: selectedDeviceId,
    startedAt: new Date().toISOString(),
    logCount: 0,
    errorCount: 0,
    warningCount: 0,
    crashCount: 0,
    notes
  };
  await storage.saveSession(currentSession);
  res.json({ session: currentSession });
});

app.post('/api/session/stop', async (req, res) => {
  const { notes } = req.body as { notes?: string };
  if (!currentSession) return res.status(400).json({ error: 'No active session' });
  currentSession.endedAt = new Date().toISOString();
  if (notes) currentSession.notes = notes;
  await storage.saveSession(currentSession);
  res.json({ session: currentSession });
  currentSession = null;
});

app.get('/api/sessions', async (_req, res) => {
  res.json({ sessions: await storage.listSessions(), activeSession: currentSession });
});

app.delete('/api/sessions/:id', async (req, res) => {
  const id = req.params.id;
  await storage.run('DELETE FROM logs WHERE sessionId = ?', [id]);
  await storage.run('DELETE FROM crashes WHERE sessionId = ?', [id]);
  await storage.run('DELETE FROM sessions WHERE id = ?', [id]);
  res.json({ ok: true });
});

app.post('/api/export/current', async (req, res) => {
  const { format = 'json', notes = '' } = req.body as { format?: 'json' | 'txt'; notes?: string };
  const exportDir = path.resolve(process.cwd(), '.dashboard', 'exports');
  fs.mkdirSync(exportDir, { recursive: true });
  const stamp = new Date().toISOString().replaceAll(':', '-');

  const redactedLogs = currentLogs.map((l) => ({ ...l, message: redactText(l.message, activeProject.sensitivePatterns) }));
  const redactedCrashes = crashes.map((c) => ({
    ...c,
    headline: redactText(c.headline, activeProject.sensitivePatterns),
    stackExcerpt: c.stackExcerpt.map((line) => redactText(line, activeProject.sensitivePatterns))
  }));

  const payload = {
    dashboardVersion: '0.1.0',
    exportedAt: new Date().toISOString(),
    warning: 'This diagnostic bundle is local. It will not be uploaded automatically. Review before sharing.',
    projectConfigSnapshot: activeProject,
    device: cachedDevices.find((d) => d.id === selectedDeviceId) ?? null,
    session: currentSession,
    logs: redactedLogs,
    crashReports: redactedCrashes,
    filtersUsed: activeProject.defaultFilters,
    developerNotes: notes
  };

  if (format === 'txt') {
    const out = path.join(exportDir, `diag-${stamp}.txt`);
    const text = [
      `Android Dashboard Export`,
      `Timestamp: ${payload.exportedAt}`,
      `Project: ${activeProject.projectName}`,
      `Package: ${activeProject.packageName}`,
      `Notes: ${notes}`,
      '',
      'Logs:',
      ...redactedLogs.map((l) => `${l.timestamp} ${l.level}/${l.tag} (${l.pid ?? '-'}): ${l.message}`),
      '',
      'Crashes:',
      ...redactedCrashes.map((c) => `${c.timestamp} ${c.headline}`)
    ].join('\n');
    fs.writeFileSync(out, text, 'utf8');
    return res.json({ ok: true, filePath: out });
  }

  const out = path.join(exportDir, `diag-${stamp}.json`);
  fs.writeFileSync(out, JSON.stringify(payload, null, 2), 'utf8');
  return res.json({ ok: true, filePath: out });
});

wss.on('connection', (ws) => {
  ws.send(
    JSON.stringify({
      event: 'bootstrap',
      payload: {
        activeProject,
        selectedDeviceId,
        logs: currentLogs,
        crashes,
        streamActive: Boolean(logcatProc),
        currentSession
      }
    })
  );
});

server.listen(PORT, HOST, async () => {
  const adb = await adbExists();
  if (!adb) {
    console.warn('[WARN] adb was not detected in PATH. Device operations will fail until adb is installed.');
  }
  console.log(`Android Dashboard server running at http://${HOST}:${PORT}`);
});
