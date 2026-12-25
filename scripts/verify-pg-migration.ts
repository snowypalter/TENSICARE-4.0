import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { count } from 'drizzle-orm';
import { getDbClient, isPostgresConfigured, createPool } from '../src/db/index.ts';
import {
  respondents,
  educationModules,
  medications,
  knowledgeBaseEntries,
  flaggedConversations,
  activityLogs,
} from '../src/db/schema.ts';
import type { TensiCareDB } from '../src/types.ts';

async function main() {
  if (!isPostgresConfigured()) {
    console.error(
      'ERROR: Variabel environment PostgreSQL belum lengkap (SQL_HOST, SQL_DB_NAME, SQL_USER, SQL_PASSWORD).'
    );
    process.exit(1);
  }

  const jsonPath = path.resolve(process.cwd(), 'data', 'tensicare-db.json');
  const source = JSON.parse(fs.readFileSync(jsonPath, 'utf-8')) as TensiCareDB;
  const db = getDbClient();

  const [pgResp] = await db.select({ value: count() }).from(respondents);
  const [pgEdu] = await db.select({ value: count() }).from(educationModules);
  const [pgMed] = await db.select({ value: count() }).from(medications);
  const [pgKb] = await db.select({ value: count() }).from(knowledgeBaseEntries);
  const [pgFlag] = await db.select({ value: count() }).from(flaggedConversations);
  const [pgAct] = await db.select({ value: count() }).from(activityLogs);

  const checks = [
    { name: 'respondents', json: source.respondents.length, pg: pgResp.value },
    { name: 'educationModules', json: source.educationModules.length, pg: pgEdu.value },
    { name: 'medications', json: source.medications.length, pg: pgMed.value },
    { name: 'knowledgeBase', json: source.knowledgeBase.length, pg: pgKb.value },
    { name: 'flaggedConversations', json: source.flaggedConversations.length, pg: pgFlag.value },
    { name: 'activityLogs', json: source.activityLogs.length, pg: pgAct.value },
  ];

  let mismatch = false;
  for (const c of checks) {
    const ok = c.pg >= c.json;
    if (!ok) mismatch = true;
    console.log(`${c.name}: JSON=${c.json}, PostgreSQL=${c.pg} -> ${ok ? 'OK' : 'MISMATCH'}`);
  }

  // Field-level check for respondents (codes, consent, scores)
  const pgRespondents = await db.select().from(respondents);
  const pgByCode = new Map(pgRespondents.map((r) => [r.code, r]));
  for (const jr of source.respondents) {
    const pr = pgByCode.get(jr.code.toUpperCase());
    if (!pr) {
      console.error(`MISMATCH: Responden ${jr.code} tidak ditemukan di PostgreSQL.`);
      mismatch = true;
      continue;
    }
    if (
      pr.consented !== jr.consented ||
      pr.pretestScore !== jr.pretestScore ||
      pr.posttestScore !== jr.posttestScore
    ) {
      console.error(`MISMATCH: Data responden ${jr.code} berbeda antara JSON dan PostgreSQL.`);
      mismatch = true;
    }
  }

  await createPool().end();

  if (mismatch) {
    console.error('Verifikasi migrasi GAGAL. Jangan hapus tensicare-db.json!');
    process.exit(1);
  }
  console.log('Verifikasi migrasi BERHASIL. Seluruh record dan skor konsisten.');
}

main().catch((err) => {
  console.error('Gagal menjalankan verifikasi migrasi:', err);
  process.exit(1);
});
