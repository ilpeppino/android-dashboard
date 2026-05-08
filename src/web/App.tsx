import { useEffect, useMemo, useState } from 'react';
import type { CrashReport, DashboardConfig, DeviceInfo, LogEntry, ProjectProfile, Session } from '../shared/types';

const screens = ['Dashboard', 'Devices', 'Live Logs', 'Crashes', 'Sessions', 'Project Config', 'Exports', 'Settings'] as const;
type Screen = (typeof screens)[number];

async function api<T>(path: string, init?: globalThis.RequestInit): Promise<T> {
  const res = await fetch(path, { headers: { 'Content-Type': 'application/json' }, ...init });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export function App() {
  const [screen, setScreen] = useState<Screen>('Dashboard');
  const [devices, setDevices] = useState<DeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState('');
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [crashes, setCrashes] = useState<CrashReport[]>([]);
  const [query, setQuery] = useState('');
  const [levels, setLevels] = useState(new Set(['E', 'W', 'I', 'D', 'V', 'F']));
  const [config, setConfig] = useState<DashboardConfig | null>(null);
  const [activeProject, setActiveProject] = useState<ProjectProfile | null>(null);
  const [streamActive, setStreamActive] = useState(false);
  const [activeSession, setActiveSession] = useState<Session | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [exportResult, setExportResult] = useState('');

  useEffect(() => {
    void loadInitial();
    const ws = new WebSocket('ws://127.0.0.1:8787/ws');
    ws.onmessage = (message) => {
      const data = JSON.parse(message.data as string) as { event: string; payload: unknown };
      if (data.event === 'log') setLogs((prev) => [...prev, data.payload as LogEntry]);
      if (data.event === 'crash') setCrashes((prev) => [data.payload as CrashReport, ...prev]);
      if (data.event === 'devices') setDevices(data.payload as DeviceInfo[]);
      if (data.event === 'streamStatus') setStreamActive(Boolean((data.payload as { active: boolean }).active));
      if (data.event === 'project') setActiveProject(data.payload as ProjectProfile);
      if (data.event === 'bootstrap') {
        const payload = data.payload as {
          activeProject: ProjectProfile;
          selectedDeviceId: string;
          logs: LogEntry[];
          crashes: CrashReport[];
          streamActive: boolean;
          currentSession: Session | null;
        };
        setActiveProject(payload.activeProject);
        setSelectedDeviceId(payload.selectedDeviceId);
        setLogs(payload.logs);
        setCrashes(payload.crashes);
        setStreamActive(payload.streamActive);
        setActiveSession(payload.currentSession);
      }
    };
    return () => ws.close();
  }, []);

  async function loadInitial() {
    const [deviceResp, projectResp, logResp, sessionResp] = await Promise.all([
      api<{ devices: DeviceInfo[]; selectedDeviceId: string }>('/api/devices'),
      api<{ config: DashboardConfig; activeProject: ProjectProfile }>('/api/projects'),
      api<{ logs: LogEntry[]; crashes: CrashReport[] }>('/api/logs'),
      api<{ sessions: Session[]; activeSession: Session | null }>('/api/sessions')
    ]);
    setDevices(deviceResp.devices);
    setSelectedDeviceId(deviceResp.selectedDeviceId || deviceResp.devices[0]?.id || '');
    setConfig(projectResp.config);
    setActiveProject(projectResp.activeProject);
    setLogs(logResp.logs);
    setCrashes(logResp.crashes);
    setSessions(sessionResp.sessions);
    setActiveSession(sessionResp.activeSession);
  }

  const filtered = useMemo(() => {
    return logs.filter((l) => {
      if (!levels.has(l.level)) return false;
      if (query && !`${l.tag} ${l.message}`.toLowerCase().includes(query.toLowerCase())) return false;
      return true;
    });
  }, [logs, levels, query]);

  const dashboardStats = useMemo(() => {
    const errorCount = logs.filter((l) => l.level === 'E').length;
    const warningCount = logs.filter((l) => l.level === 'W').length;
    return { errorCount, warningCount, logCount: logs.length };
  }, [logs]);

  async function startStream() {
    await api('/api/logs/start', { method: 'POST', body: JSON.stringify({ deviceId: selectedDeviceId }) });
  }

  async function stopStream() {
    await api('/api/logs/stop', { method: 'POST' });
  }

  async function clearLogs() {
    await api('/api/logs/clear', { method: 'POST' });
    setLogs([]);
    setCrashes([]);
  }

  async function refreshDevices() {
    const data = await api<{ devices: DeviceInfo[]; selectedDeviceId: string }>('/api/devices');
    setDevices(data.devices);
    if (data.selectedDeviceId) setSelectedDeviceId(data.selectedDeviceId);
  }

  async function startSession() {
    const data = await api<{ session: Session }>('/api/session/start', { method: 'POST', body: JSON.stringify({}) });
    setActiveSession(data.session);
    await loadSessions();
  }

  async function stopSession() {
    const data = await api<{ session: Session }>('/api/session/stop', { method: 'POST', body: JSON.stringify({}) });
    setActiveSession(null);
    setSessions((prev) => [data.session, ...prev]);
  }

  async function loadSessions() {
    const data = await api<{ sessions: Session[]; activeSession: Session | null }>('/api/sessions');
    setSessions(data.sessions);
    setActiveSession(data.activeSession);
  }

  async function doExport(format: 'json' | 'txt') {
    const data = await api<{ filePath: string }>('/api/export/current', {
      method: 'POST',
      body: JSON.stringify({ format })
    });
    setExportResult(data.filePath);
  }

  async function selectProject(name: string) {
    const data = await api<{ activeProject: ProjectProfile }>('/api/projects/select', {
      method: 'POST',
      body: JSON.stringify({ projectName: name })
    });
    setActiveProject(data.activeProject);
  }

  return (
    <div className="layout">
      <aside className="sidebar">
        <h1>Android Dashboard</h1>
        {screens.map((s) => (
          <button key={s} className={screen === s ? 'active' : ''} onClick={() => setScreen(s)}>
            {s}
          </button>
        ))}
      </aside>
      <main>
        <header className="topbar">
          <div>
            <label>Project</label>
            <select value={activeProject?.projectName ?? ''} onChange={(e) => void selectProject(e.target.value)}>
              {config?.profiles.map((p) => (
                <option key={p.projectName} value={p.projectName}>
                  {p.displayName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label>Device</label>
            <select value={selectedDeviceId} onChange={(e) => setSelectedDeviceId(e.target.value)}>
              {devices.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.id} ({d.state})
                </option>
              ))}
            </select>
          </div>
          <div className={streamActive ? 'status on' : 'status off'}>{streamActive ? 'Streaming' : 'Stopped'}</div>
        </header>

        {screen === 'Dashboard' && (
          <section className="panel">
            <h2>Overview</h2>
            <p>Current project: {activeProject?.projectName ?? '-'}</p>
            <p>Package: {activeProject?.packageName ?? '-'}</p>
            <p>Connected devices: {devices.length}</p>
            <p>Last detected crash: {crashes[0]?.headline ?? 'None'}</p>
            <p>Logs captured: {dashboardStats.logCount}</p>
            <p>Errors: {dashboardStats.errorCount} | Warnings: {dashboardStats.warningCount}</p>
            <div className="row">
              <button onClick={() => void startStream()}>Start log stream</button>
              <button onClick={() => void stopStream()}>Stop log stream</button>
              <button onClick={() => void clearLogs()}>Clear logs</button>
              <button onClick={() => void doExport('json')}>Export session</button>
            </div>
          </section>
        )}

        {screen === 'Devices' && (
          <section className="panel">
            <h2>Devices</h2>
            <button onClick={() => void refreshDevices()}>Refresh devices</button>
            <table>
              <thead>
                <tr>
                  <th>ID</th><th>State</th><th>Model</th><th>Android</th><th>API</th><th>Installed</th><th>Version</th>
                </tr>
              </thead>
              <tbody>
                {devices.map((d) => (
                  <tr key={d.id}>
                    <td>{d.id}</td><td>{d.state}</td><td>{d.model}</td><td>{d.androidVersion}</td><td>{d.apiLevel}</td>
                    <td>{String(d.appInstalled ?? false)}</td>
                    <td>{d.appVersionName ?? '-'} ({d.appVersionCode ?? '-'})</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {screen === 'Live Logs' && (
          <section className="panel">
            <h2>Live Logs</h2>
            <div className="row">
              <input placeholder="Search logs" value={query} onChange={(e) => setQuery(e.target.value)} />
              {['E', 'W', 'I', 'D', 'V', 'F'].map((lvl) => (
                <label key={lvl}>
                  <input
                    type="checkbox"
                    checked={levels.has(lvl)}
                    onChange={() => {
                      setLevels((prev) => {
                        const next = new Set(prev);
                        if (next.has(lvl)) next.delete(lvl);
                        else next.add(lvl);
                        return next;
                      });
                    }}
                  />
                  {lvl}
                </label>
              ))}
            </div>
            <div className="logs">
              {filtered.slice(-600).map((l) => (
                <div key={l.id} className={`log ${l.level.toLowerCase()}`}>
                  <span>{l.timestamp}</span>
                  <span>{l.level}</span>
                  <span>{l.tag}</span>
                  <span>{l.message}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {screen === 'Crashes' && (
          <section className="panel">
            <h2>Crashes</h2>
            {crashes.map((c) => (
              <div key={c.id} className="crash">
                <strong>{c.timestamp}</strong> {c.headline}
              </div>
            ))}
          </section>
        )}

        {screen === 'Sessions' && (
          <section className="panel">
            <h2>Sessions</h2>
            <div className="row">
              <button onClick={() => void startSession()} disabled={Boolean(activeSession)}>Start session</button>
              <button onClick={() => void stopSession()} disabled={!activeSession}>Stop session</button>
            </div>
            <p>Active: {activeSession?.id ?? 'None'}</p>
            {sessions.map((s) => (
              <div key={s.id} className="session">
                {s.id} | {s.startedAt} | logs={s.logCount} | E={s.errorCount} | W={s.warningCount} | crash={s.crashCount}
              </div>
            ))}
          </section>
        )}

        {screen === 'Project Config' && (
          <section className="panel">
            <h2>Project Config</h2>
            <pre>{JSON.stringify(activeProject, null, 2)}</pre>
          </section>
        )}

        {screen === 'Exports' && (
          <section className="panel">
            <h2>Exports</h2>
            <p>This diagnostic bundle is local. It will not be uploaded automatically. Review before sharing.</p>
            <div className="row">
              <button onClick={() => void doExport('json')}>Export JSON</button>
              <button onClick={() => void doExport('txt')}>Export TXT</button>
            </div>
            {exportResult && <p>Saved: {exportResult}</p>}
          </section>
        )}

        {screen === 'Settings' && (
          <section className="panel">
            <h2>Settings</h2>
            <p>Server bind: 127.0.0.1 only (default).</p>
          </section>
        )}
      </main>
    </div>
  );
}
