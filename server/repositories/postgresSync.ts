import fs from 'fs';
import path from 'path';
import type { TensiCareDB } from '../../src/types.ts';
import { createPool, isPostgresConfigured } from '../../src/db/index.ts';

interface PgRuntimeState {
  connected: boolean;
  lastSyncAt: string | null;
  lastError: string | null;
}

const pgState: PgRuntimeState = {
  connected: false,
  lastSyncAt: null,
  lastError: null,
};

let pendingSyncTimer: ReturnType<typeof setTimeout> | null = null;
let syncInFlight: Promise<void> = Promise.resolve();

async function ensureSnapshotTable(): Promise<void> {
  const pool = createPool();
  await pool.query(`
    CREATE TABLE IF NOT EXISTS app_state_snapshots (
      id TEXT PRIMARY KEY,
      payload JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}

export async function hydrateStoreFromPostgres(): Promise<TensiCareDB | null> {
  if (!isPostgresConfigured()) {
    return null;
  }
  try {
    await ensureSnapshotTable();
    const pool = createPool();
    const res = await pool.query<{ payload: TensiCareDB; updated_at: string }>(
      `SELECT payload, updated_at FROM app_state_snapshots WHERE id = $1 LIMIT 1`,
      ['primary']
    );
    pgState.connected = true;
    pgState.lastError = null;
    if (res.rows.length > 0 && res.rows[0]?.payload) {
      pgState.lastSyncAt = new Date(res.rows[0].updated_at).toISOString();
      return res.rows[0].payload;
    }
    return null;
  } catch (err: unknown) {
    pgState.connected = false;
    pgState.lastError = err instanceof Error ? err.message : 'Gagal terhubung ke PostgreSQL.';
    return null;
  }
}

export async function flushSnapshotToPostgres(snapshot: TensiCareDB): Promise<boolean> {
  if (!isPostgresConfigured()) {
    return false;
  }
  try {
    await ensureSnapshotTable();
    const pool = createPool();
    await pool.query(
      `INSERT INTO app_state_snapshots (id, payload, updated_at)
       VALUES ($1, $2::jsonb, NOW())
       ON CONFLICT (id) DO UPDATE
       SET payload = EXCLUDED.payload, updated_at = NOW()`,
      ['primary', JSON.stringify(snapshot)]
    );
    pgState.connected = true;
    pgState.lastSyncAt = new Date().toISOString();
    pgState.lastError = null;
    return true;
  } catch (err: unknown) {
    pgState.connected = false;
    pgState.lastError = err instanceof Error ? err.message : 'Sinkronisasi PostgreSQL gagal.';
    return false;
  }
}

export function queuePostgresSnapshotSync(getSnapshot: () => TensiCareDB): void {
  if (!isPostgresConfigured()) {
    return;
  }
  if (pendingSyncTimer) {
    clearTimeout(pendingSyncTimer);
  }
  pendingSyncTimer = setTimeout(() => {
    pendingSyncTimer = null;
    const snap = JSON.parse(JSON.stringify(getSnapshot())) as TensiCareDB;
    syncInFlight = syncInFlight
      .then(() => flushSnapshotToPostgres(snap).then(() => undefined))
      .catch(() => undefined);
  }, 150);
}

export function getPostgresRuntimeStatus() {
  return {
    postgresConfigured: isPostgresConfigured(),
    postgresConnected: pgState.connected,
    lastPgSyncAt: pgState.lastSyncAt,
    lastPgError: pgState.lastError,
  };
}

export function getSafeBackupDirectories() {
  const root = path.resolve(process.cwd(), 'backups');
  return {
    root,
    auto: path.resolve(root, 'auto'),
    manual: path.resolve(root, 'manual'),
  };
}

export function listSafeBackupFiles(): {
  fileName: string;
  sizeBytes: number;
  createdAt: string;
  kind: 'auto' | 'manual';
}[] {
  const dirs = getSafeBackupDirectories();
  const entries: {
    fileName: string;
    sizeBytes: number;
    createdAt: string;
    kind: 'auto' | 'manual';
  }[] = [];

  for (const [kind, dir] of [
    ['manual', dirs.manual],
    ['auto', dirs.auto],
  ] as const) {
    if (!fs.existsSync(dir)) continue;
    const files = fs.readdirSync(dir).filter((f) => f.endsWith('.json'));
    for (const fileName of files) {
      const fullPath = path.resolve(dir, fileName);
      if (!fullPath.startsWith(dir + path.sep)) continue;
      try {
        const stat = fs.statSync(fullPath);
        entries.push({
          fileName,
          sizeBytes: stat.size,
          createdAt: stat.mtime.toISOString(),
          kind,
        });
      } catch {
        // Ignore stat error
      }
    }
  }

  return entries
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 12);
}
