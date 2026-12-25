import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import type { TensiCareDB } from '../src/types.ts';

function main() {
  const argPath = process.argv[2];
  if (!argPath) {
    console.error('Gunakan: npm run db:restore -- <path-file-backup.json>');
    process.exit(1);
  }

  const backupPath = path.resolve(process.cwd(), argPath);
  const backupsBase = path.resolve(process.cwd(), 'backups');
  if (!backupPath.startsWith(backupsBase + path.sep)) {
    console.error('ERROR: File restore harus berada di dalam direktori backups/.');
    process.exit(1);
  }
  if (!fs.existsSync(backupPath)) {
    console.error(`ERROR: File backup tidak ditemukan: ${backupPath}`);
    process.exit(1);
  }

  const raw = fs.readFileSync(backupPath, 'utf-8');
  const parsed = JSON.parse(raw) as TensiCareDB;
  if (!Array.isArray(parsed.respondents) || !Array.isArray(parsed.educationModules)) {
    console.error('ERROR: Format file backup tidak valid untuk tensicare-db.json.');
    process.exit(1);
  }

  const dataDir = path.resolve(process.cwd(), 'data');
  fs.mkdirSync(dataDir, { recursive: true });
  const dbPath = path.resolve(dataDir, 'tensicare-db.json');
  const tmpPath = path.resolve(dataDir, `tensicare-db.restore.${Date.now()}.tmp`);

  if (fs.existsSync(dbPath)) {
    const preRestore = path.resolve(
      backupsBase,
      `pre-restore-${new Date().toISOString().replace(/[:.]/g, '-')}.json`
    );
    fs.copyFileSync(dbPath, preRestore);
    console.log(`Snapshot sebelum restore disimpan di: ${preRestore}`);
  }

  fs.writeFileSync(tmpPath, JSON.stringify(parsed, null, 2), 'utf-8');
  fs.renameSync(tmpPath, dbPath);
  console.log(`Restore database JSON berhasil dari: ${backupPath}`);
}

main();
