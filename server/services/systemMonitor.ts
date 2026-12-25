import fs from 'fs';
import path from 'path';
import type { TensiCareDB } from '../../src/types.ts';
import { getSafeBackupDirectories, listSafeBackupFiles } from '../repositories/postgresSync.ts';

interface AiHealthState {
  totalCalls: number;
  failureCount: number;
  lastSuccessAt: string | null;
  lastErrorAt: string | null;
  lastErrorMessage: string | null;
}

const aiHealth: AiHealthState = {
  totalCalls: 0,
  failureCount: 0,
  lastSuccessAt: null,
  lastErrorAt: null,
  lastErrorMessage: null,
};

export function recordAiSuccess(): void {
  aiHealth.totalCalls += 1;
  aiHealth.lastSuccessAt = new Date().toISOString();
}

export function recordAiError(rawMessage: string): void {
  aiHealth.totalCalls += 1;
  aiHealth.failureCount += 1;
  aiHealth.lastErrorAt = new Date().toISOString();
  // Sanitize any potential key/token substrings before storing
  aiHealth.lastErrorMessage = rawMessage
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED]')
    .slice(0, 180);
}

export function getAiHealthSnapshot() {
  const apiKey = process.env.GEMINI_API_KEY;
  const aiConfigured = Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');
  let aiStatus: 'healthy' | 'degraded' | 'unconfigured' = 'unconfigured';
  if (aiConfigured) {
    const recentErr =
      aiHealth.lastErrorAt &&
      (!aiHealth.lastSuccessAt || aiHealth.lastErrorAt > aiHealth.lastSuccessAt);
    aiStatus = recentErr ? 'degraded' : 'healthy';
  }
  return {
    aiConfigured,
    aiStatus,
    aiTotalCalls: aiHealth.totalCalls,
    aiFailureCount: aiHealth.failureCount,
    lastAiSuccessAt: aiHealth.lastSuccessAt,
    lastAiErrorAt: aiHealth.lastErrorAt,
    lastAiErrorMessage: aiHealth.lastErrorMessage,
  };
}

export function createManualBackupSnapshot(db: TensiCareDB): {
  fileName: string;
  sizeBytes: number;
  createdAt: string;
} {
  const dirs = getSafeBackupDirectories();
  fs.mkdirSync(dirs.manual, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const fileName = `tensicare-manual-${stamp}.json`;
  const targetPath = path.resolve(dirs.manual, fileName);
  if (!targetPath.startsWith(dirs.manual + path.sep)) {
    throw new Error('Unsafe backup path.');
  }
  const serialized = JSON.stringify(db, null, 2);
  fs.writeFileSync(targetPath, serialized, { encoding: 'utf-8', mode: 0o644 });
  try {
    const dirStat = fs.statSync(dirs.manual);
    if (typeof fs.chownSync === 'function' && (dirStat.uid !== 0 || dirStat.gid !== 0)) {
      fs.chownSync(targetPath, dirStat.uid, dirStat.gid);
    }
    fs.chmodSync(targetPath, 0o644);
  } catch {
    // Non-blocking permission sync best effort
  }
  const stat = fs.statSync(targetPath);

  // Retain at most 15 newest manual backups
  const existing = fs
    .readdirSync(dirs.manual)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .reverse();
  for (const stale of existing.slice(15)) {
    const stalePath = path.resolve(dirs.manual, stale);
    if (stalePath.startsWith(dirs.manual + path.sep)) {
      fs.unlinkSync(stalePath);
    }
  }

  return {
    fileName,
    sizeBytes: stat.size,
    createdAt: stat.mtime.toISOString(),
  };
}

export function getRecentSystemBackups() {
  return listSafeBackupFiles();
}
