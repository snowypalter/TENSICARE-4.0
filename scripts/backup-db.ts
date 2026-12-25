import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { getDbClient, isPostgresConfigured, createPool } from '../src/db/index.ts';
import {
  respondents,
  consentAuditLogs,
  educationModules,
  medications,
  knowledgeBaseEntries,
  contentRevisions,
  flaggedConversations,
  chatMessages,
  activityLogs,
  revokedTokens,
  adminAuth,
} from '../src/db/schema.ts';

async function main() {
  const backupDir = path.resolve(process.cwd(), 'backups', 'manual');
  fs.mkdirSync(backupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');

  const jsonPath = path.resolve(process.cwd(), 'data', 'tensicare-db.json');
  if (fs.existsSync(jsonPath)) {
    const jsonTarget = path.join(backupDir, `tensicare-json-${stamp}.json`);
    fs.copyFileSync(jsonPath, jsonTarget);
    console.log(`Backup JSON disimpan: ${jsonTarget}`);
  }

  if (isPostgresConfigured()) {
    const db = getDbClient();
    const snapshot = {
      exportedAt: new Date().toISOString(),
      respondents: await db.select().from(respondents),
      consentAuditLogs: await db.select().from(consentAuditLogs),
      educationModules: await db.select().from(educationModules),
      medications: await db.select().from(medications),
      knowledgeBaseEntries: await db.select().from(knowledgeBaseEntries),
      contentRevisions: await db.select().from(contentRevisions),
      flaggedConversations: await db.select().from(flaggedConversations),
      chatMessages: await db.select().from(chatMessages),
      activityLogs: await db.select().from(activityLogs),
      revokedTokens: await db.select().from(revokedTokens),
      adminAuth: await db.select().from(adminAuth),
    };
    const pgTarget = path.join(backupDir, `tensicare-pg-${stamp}.json`);
    fs.writeFileSync(pgTarget, JSON.stringify(snapshot, null, 2), 'utf-8');
    console.log(`Backup PostgreSQL logikal disimpan: ${pgTarget}`);
    await createPool().end();
  } else {
    console.log('Info: Variabel SQL_* belum disetel; hanya backup JSON lokal yang dibuat.');
  }
}

main().catch((err) => {
  console.error('Backup gagal:', err);
  process.exit(1);
});
