import fs from 'node:fs';
import path from 'node:path';
import sqlite3 from 'sqlite3';
import type { CrashReport, LogEntry, Session } from '../shared/types.js';

export class Storage {
  private db: sqlite3.Database;

  constructor(filePath = path.resolve(process.cwd(), '.dashboard', 'dashboard.sqlite')) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    this.db = new sqlite3.Database(filePath);
    this.init();
  }

  private init() {
    this.db.serialize(() => {
      this.db.run(`CREATE TABLE IF NOT EXISTS sessions (
        id TEXT PRIMARY KEY,
        projectName TEXT NOT NULL,
        packageName TEXT NOT NULL,
        deviceId TEXT NOT NULL,
        startedAt TEXT NOT NULL,
        endedAt TEXT,
        logCount INTEGER NOT NULL,
        errorCount INTEGER NOT NULL,
        warningCount INTEGER NOT NULL,
        crashCount INTEGER NOT NULL,
        notes TEXT
      )`);

      this.db.run(`CREATE TABLE IF NOT EXISTS logs (
        id TEXT PRIMARY KEY,
        sessionId TEXT NOT NULL,
        timestamp TEXT NOT NULL,
        level TEXT NOT NULL,
        tag TEXT NOT NULL,
        message TEXT NOT NULL,
        raw TEXT NOT NULL,
        deviceId TEXT NOT NULL
      )`);

      this.db.run(`CREATE TABLE IF NOT EXISTS crashes (
        id TEXT PRIMARY KEY,
        sessionId TEXT NOT NULL,
        timestamp TEXT NOT NULL,
        headline TEXT NOT NULL,
        payload TEXT NOT NULL
      )`);
    });
  }

  run(sql: string, params: unknown[] = []) {
    return new Promise<void>((resolve, reject) => {
      this.db.run(sql, params, (err) => (err ? reject(err) : resolve()));
    });
  }

  all<T>(sql: string, params: unknown[] = []) {
    return new Promise<T[]>((resolve, reject) => {
      this.db.all(sql, params, (err, rows) => (err ? reject(err) : resolve(rows as T[])));
    });
  }

  async saveSession(session: Session) {
    await this.run(
      `INSERT OR REPLACE INTO sessions
      (id, projectName, packageName, deviceId, startedAt, endedAt, logCount, errorCount, warningCount, crashCount, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        session.id,
        session.projectName,
        session.packageName,
        session.deviceId,
        session.startedAt,
        session.endedAt ?? null,
        session.logCount,
        session.errorCount,
        session.warningCount,
        session.crashCount,
        session.notes ?? null
      ]
    );
  }

  async saveLog(sessionId: string, log: LogEntry) {
    await this.run(
      `INSERT OR REPLACE INTO logs (id, sessionId, timestamp, level, tag, message, raw, deviceId)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [log.id, sessionId, log.timestamp, log.level, log.tag, log.message, log.raw, log.deviceId]
    );
  }

  async saveCrash(sessionId: string, crash: CrashReport) {
    await this.run(
      `INSERT OR REPLACE INTO crashes (id, sessionId, timestamp, headline, payload)
      VALUES (?, ?, ?, ?, ?)`,
      [crash.id, sessionId, crash.timestamp, crash.headline, JSON.stringify(crash)]
    );
  }

  listSessions() {
    return this.all<Session>('SELECT * FROM sessions ORDER BY startedAt DESC');
  }

  async getSessionLogs(sessionId: string) {
    return this.all<LogEntry>('SELECT * FROM logs WHERE sessionId = ? ORDER BY timestamp ASC', [sessionId]);
  }

  async getSessionCrashes(sessionId: string) {
    const rows = await this.all<{ payload: string }>('SELECT payload FROM crashes WHERE sessionId = ?', [sessionId]);
    return rows.map((r) => JSON.parse(r.payload) as CrashReport);
  }
}
