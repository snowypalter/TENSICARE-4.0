import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type {
  ActivityLog,
  ChatMessageRecord,
  ConsentAuditLog,
  ContentRevision,
  TensiCareDB,
} from '../../src/types.ts';
import { hashPassword, verifyPassword } from '../auth.ts';
import { createDefaultResearchSettings, createSeedDatabase } from '../seed.ts';
import {
  ADDITIONAL_MEDICATIONS,
  MEDICATION_STRENGTHS_MAP,
  MODULE_QUIZZES,
} from '../data/clinicalAdditions.ts';
import {
  EXTRA_EDUCATION_MODULES,
  createExtraDemoRespondents,
  createExtraDemoSubmissions,
  createSeedAdminAccount,
  createSeedBpLogs,
  createSeedDirectMessages,
  createSeedMedicationSchedules,
  createSeedQuestionnaireItems,
  createSeedSubmissions,
  createSeedVideoLogs,
  createSeedVideos,
  enrichRespondentWithClinicalDemoData,
} from '../data/portalSeed.ts';
import {
  flushSnapshotToPostgres,
  hydrateStoreFromPostgres,
  queuePostgresSnapshotSync,
} from './postgresSync.ts';

const DEFAULT_DATA_DIR = path.resolve(process.cwd(), 'data');
let activeDbPath = path.resolve(DEFAULT_DATA_DIR, 'tensicare-db.json');
let memoryDb: TensiCareDB | null = null;
let autoBackupDone = false;
let isCustomTestPath = false;

function ensurePathSafe(targetPath: string): void {
  const dir = path.dirname(activeDbPath);
  const resolved = path.resolve(targetPath);
  if (!resolved.startsWith(dir + path.sep) && resolved !== activeDbPath) {
    throw new Error('Unsafe database path detected.');
  }
}

export function setDatabasePathForTest(customPath: string): void {
  activeDbPath = path.resolve(customPath);
  memoryDb = null;
  autoBackupDone = true;
  isCustomTestPath = true;
}

export function resetStoreCache(): void {
  memoryDb = null;
}

export function getDataDir(): string {
  return path.dirname(activeDbPath);
}

export function getBooksStorageDir(): string {
  return path.resolve(path.dirname(activeDbPath), 'books');
}

function hydrateLegacyDb(db: TensiCareDB): boolean {
  let mutated = false;
  const seed = createSeedDatabase();

  if (!Array.isArray(db.chatMessages)) {
    db.chatMessages = [];
    mutated = true;
  }
  if (!Array.isArray(db.contentRevisions)) {
    db.contentRevisions = [];
    mutated = true;
  }
  if (!Array.isArray(db.consentAuditLogs)) {
    db.consentAuditLogs = [];
    mutated = true;
  }
  if (!Array.isArray(db.revokedTokens)) {
    db.revokedTokens = [];
    mutated = true;
  }
  if (!db.researchSettings) {
    db.researchSettings = createDefaultResearchSettings();
    mutated = true;
  }

  // Ensure every respondent has completedModules & tokenVersion
  for (const r of db.respondents) {
    if (!Array.isArray(r.completedModules)) {
      r.completedModules = [];
      mutated = true;
    }
    if (typeof r.tokenVersion !== 'number') {
      r.tokenVersion = 1;
      mutated = true;
    }
  }

  // Enrich seed education modules if they lack references or still carry old unreviewed placeholder
  const LEGACY_PENDING_LABEL = 'Menunggu Validasi Resmi Apoteker/Dokter Peneliti';
  const seedEduMap = new Map(seed.educationModules.map((m) => [m.id, m]));
  for (const mod of db.educationModules) {
    const seedMod = seedEduMap.get(mod.id);
    if (seedMod) {
      if (!Array.isArray(mod.references) || mod.references.length === 0) {
        mod.references = seedMod.references;
        mod.validationStatus = seedMod.validationStatus;
        mutated = true;
      }
      if (
        mod.validatedBy === 'dr. Ratna Kusuma, Sp.PD' ||
        mod.validatedBy === 'apt. Hendra Wijaya, M.Farm.Klin' ||
        (mod.validated && mod.validatedBy === LEGACY_PENDING_LABEL)
      ) {
        mod.title = seedMod.title;
        mod.subtitle = seedMod.subtitle;
        mod.summary = seedMod.summary;
        mod.content = seedMod.content;
        mod.keyTakeaways = seedMod.keyTakeaways;
        mod.references = seedMod.references;
        mod.validationStatus = 'validated';
        mod.validatedBy = seedMod.validatedBy;
        mod.validatedAt = seedMod.validatedAt;
        mutated = true;
      }
    }
  }
  if (!db.educationModules.some((m) => m.id === 'edu-6')) {
    const seedEdu6 = seedEduMap.get('edu-6');
    if (seedEdu6) {
      db.educationModules.push(seedEdu6);
      mutated = true;
    }
  }

  // Enrich seed medications with new clinical safety fields & validated status
  const seedMedMap = new Map(seed.medications.map((m) => [m.id, m]));
  for (const med of db.medications) {
    const seedMed = seedMedMap.get(med.id);
    if (seedMed) {
      if (!med.indication) {
        med.indication = seedMed.indication;
        mutated = true;
      }
      if (!Array.isArray(med.contraindications) || med.contraindications.length === 0) {
        med.contraindications = seedMed.contraindications;
        mutated = true;
      }
      if (!Array.isArray(med.specialPrecautions) || med.specialPrecautions.length === 0) {
        med.specialPrecautions = seedMed.specialPrecautions;
        mutated = true;
      }
      if (!Array.isArray(med.drugInteractions) || med.drugInteractions.length === 0) {
        med.drugInteractions = seedMed.drugInteractions;
        mutated = true;
      }
      if (!med.pregnancyWarning) {
        med.pregnancyWarning = seedMed.pregnancyWarning;
        mutated = true;
      }
      if (!Array.isArray(med.references) || med.references.length === 0) {
        med.references = seedMed.references;
        mutated = true;
      }
      if (
        med.validatedBy === 'apt. Hendra Wijaya, M.Farm.Klin' ||
        (med.validated && med.validatedBy === LEGACY_PENDING_LABEL)
      ) {
        med.references = seedMed.references;
        med.validationStatus = 'validated';
        med.validatedBy = seedMed.validatedBy;
        med.validatedAt = seedMed.validatedAt;
        mutated = true;
      }
    }
  }

  // Enrich seed KB entries with references and validated status
  const seedKbMap = new Map(seed.knowledgeBase.map((k) => [k.id, k]));
  for (const kb of db.knowledgeBase) {
    const seedKb = seedKbMap.get(kb.id);
    if (
      seedKb &&
      (!Array.isArray(kb.references) ||
        kb.references.length === 0 ||
        kb.reviewedBy === LEGACY_PENDING_LABEL)
    ) {
      kb.content = seedKb.content;
      kb.title = seedKb.title;
      kb.source = seedKb.source;
      kb.references = seedKb.references;
      kb.validationStatus = 'validated';
      kb.reviewedBy = seedKb.reviewedBy;
      kb.reviewedAt = seedKb.reviewedAt;
      mutated = true;
    }
  }
  for (const seedKb of seed.knowledgeBase) {
    if (!db.knowledgeBase.some((k) => k.id === seedKb.id)) {
      db.knowledgeBase.push(seedKb);
      mutated = true;
    }
  }

  if (!Array.isArray(db.healthArticles) || db.healthArticles.length === 0) {
    db.healthArticles = seed.healthArticles || [];
    mutated = true;
  }

  if (!Array.isArray(db.dailyTips) || db.dailyTips.length === 0) {
    db.dailyTips = seed.dailyTips || [];
    mutated = true;
  }

  if (!Array.isArray(db.referenceBooks)) {
    db.referenceBooks = [];
    mutated = true;
  }

  if (!Array.isArray(db.bloodPressureLogs)) {
    db.bloodPressureLogs = [];
    mutated = true;
  }

  if (!Array.isArray(db.medicationSchedules)) {
    db.medicationSchedules = [];
    mutated = true;
  }

  for (const mod of db.educationModules) {
    if (!Array.isArray(mod.quizQuestions) || mod.quizQuestions.length === 0) {
      const q = MODULE_QUIZZES[mod.id];
      if (q && q.length > 0) {
        mod.quizQuestions = q;
        mutated = true;
      }
    }
  }

  for (const med of db.medications) {
    if (!Array.isArray(med.commonStrengths) || med.commonStrengths.length === 0) {
      const s = MEDICATION_STRENGTHS_MAP[med.id];
      if (s && s.length > 0) {
        med.commonStrengths = s;
        mutated = true;
      }
    }
  }

  for (const extraMed of ADDITIONAL_MEDICATIONS) {
    if (!db.medications.some((m) => m.id === extraMed.id)) {
      db.medications.push({ ...extraMed });
      mutated = true;
    }
  }

  // Hydrate 2 additional Edukasi modules so all requested topics are covered
  for (const extraEdu of EXTRA_EDUCATION_MODULES) {
    if (!db.educationModules.some((m) => m.id === extraEdu.id)) {
      db.educationModules.push({ ...extraEdu });
      mutated = true;
    }
  }
  for (const mod of db.educationModules) {
    if (mod.imageUrl === '/src/assets/images/patient_elderly_home_1796460489021.jpg') {
      mod.imageUrl = '/src/assets/images/patient_middle_aged_couple_1796460489193.jpg';
      mutated = true;
    }
  }

  // Ensure 12 realistic demo respondents exist for lively thesis defense charts
  for (const extraResp of createExtraDemoRespondents()) {
    if (!db.respondents.some((r) => r.code === extraResp.code)) {
      db.respondents.push(extraResp);
      mutated = true;
    }
  }

  // Hydrate clinical demo fields & demo login hashes (never overwrites existing user values)
  for (const r of db.respondents) {
    if (enrichRespondentWithClinicalDemoData(r)) {
      mutated = true;
    }
  }

  if (!db.adminAccount) {
    db.adminAccount = createSeedAdminAccount();
    mutated = true;
  } else {
    if (
      db.adminAccount.name === 'apt. Rina Wulandari, M.Farm.Klin' ||
      db.adminAccount.roleTitle === 'Admin · Apoteker Peneliti'
    ) {
      db.adminAccount.name = 'Tim Pengembang TensiCare';
      db.adminAccount.roleTitle = 'Admin · Andika, Nur Abdullah & Syahrul';
      mutated = true;
    }
    if (verifyPassword('AdminTensiCare2026!', db.adminAccount.salt, db.adminAccount.hash)) {
      const { salt, hash } = hashPassword('TRIOKANDATENSICARE');
      db.adminAccount.salt = salt;
      db.adminAccount.hash = hash;
      db.adminAccount.updatedAt = new Date().toISOString();
      mutated = true;
    }
  }

  if (!Array.isArray(db.questionnaireItems) || db.questionnaireItems.length === 0) {
    db.questionnaireItems = createSeedQuestionnaireItems();
    mutated = true;
  }

  if (!Array.isArray(db.questionnaireSubmissions) || db.questionnaireSubmissions.length === 0) {
    db.questionnaireSubmissions = createSeedSubmissions(db.respondents);
    mutated = true;
  }

  // Ensure extra demo submissions (R-007..R-012) exist without duplicating
  for (const extraSub of createExtraDemoSubmissions(db.respondents)) {
    if (!db.questionnaireSubmissions.some((s) => s.id === extraSub.id)) {
      db.questionnaireSubmissions.push(extraSub);
      mutated = true;
    }
  }

  if (db.bloodPressureLogs.length === 0) {
    db.bloodPressureLogs = createSeedBpLogs(db.respondents);
    mutated = true;
  }

  if (db.medicationSchedules.length === 0) {
    db.medicationSchedules = createSeedMedicationSchedules(db.respondents);
    mutated = true;
  }

  if (!Array.isArray(db.educationVideos) || db.educationVideos.length === 0) {
    db.educationVideos = createSeedVideos();
    mutated = true;
  }

  if (!Array.isArray(db.videoViewLogs)) {
    db.videoViewLogs = createSeedVideoLogs(db.respondents);
    mutated = true;
  }

  if (!Array.isArray(db.directMessages)) {
    db.directMessages = createSeedDirectMessages(db.respondents);
    mutated = true;
  }

  if (!db.aiInsights || typeof db.aiInsights !== 'object') {
    db.aiInsights = {};
    mutated = true;
  }

  return mutated;
}

export function sanitizeRespondentForClient<T extends { passwordSalt?: string; passwordHash?: string }>(
  r: T
): Omit<T, 'passwordSalt' | 'passwordHash'> {
  const { passwordSalt: _s, passwordHash: _h, ...safe } = r;
  return safe;
}

export async function initPersistentStore(): Promise<TensiCareDB> {
  if (!isCustomTestPath) {
    const pgSnapshot = await hydrateStoreFromPostgres();
    if (pgSnapshot && Array.isArray(pgSnapshot.respondents) && Array.isArray(pgSnapshot.educationModules)) {
      hydrateLegacyDb(pgSnapshot);
      memoryDb = pgSnapshot;
      saveDb();
      return memoryDb;
    }
  }
  const db = getDb();
  if (!isCustomTestPath) {
    await flushSnapshotToPostgres(db);
  }
  return db;
}

export function getActiveDbSizeBytes(): number {
  try {
    if (fs.existsSync(activeDbPath)) {
      return fs.statSync(activeDbPath).size;
    }
  } catch {
    // Ignore stat errors
  }
  return memoryDb ? Buffer.byteLength(JSON.stringify(memoryDb), 'utf-8') : 0;
}

export function getDb(): TensiCareDB {
  if (memoryDb) {
    return memoryDb;
  }

  ensurePathSafe(activeDbPath);

  if (fs.existsSync(activeDbPath)) {
    try {
      const raw = fs.readFileSync(activeDbPath, 'utf-8');
      const parsed = JSON.parse(raw) as TensiCareDB;
      if (parsed && Array.isArray(parsed.respondents) && Array.isArray(parsed.educationModules)) {
        const enriched = hydrateLegacyDb(parsed);
        memoryDb = parsed;
        if (enriched) {
          saveDb();
        }
        return memoryDb;
      }
    } catch (err) {
      // Preserve corrupted file for recovery before falling back to seed
      console.warn('[TensiCare Store] Failed to parse database JSON, backing up and re-seeding:', err instanceof Error ? err.message : err);
      try {
        const autoDir = path.resolve(process.cwd(), 'backups', 'auto');
        fs.mkdirSync(autoDir, { recursive: true });
        const stamp = new Date().toISOString().replace(/[:.]/g, '-');
        fs.copyFileSync(activeDbPath, path.join(autoDir, `tensicare-corrupt-${stamp}.json`));
      } catch {
        // Non-blocking backup best effort
      }
    }
  }

  memoryDb = createSeedDatabase();
  hydrateLegacyDb(memoryDb);
  saveDb();
  return memoryDb;
}

export function saveDb(): void {
  if (!memoryDb) {
    return;
  }
  ensurePathSafe(activeDbPath);
  const dir = path.dirname(activeDbPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  // Automatic rolling backup on first write of server session (non-test), capped at 3 files
  if (!autoBackupDone && fs.existsSync(activeDbPath)) {
    autoBackupDone = true;
    try {
      const autoDir = path.resolve(process.cwd(), 'backups', 'auto');
      fs.mkdirSync(autoDir, { recursive: true });
      const stamp = new Date().toISOString().replace(/[:.]/g, '-');
      fs.copyFileSync(activeDbPath, path.join(autoDir, `tensicare-auto-${stamp}.json`));
      const existing = fs
        .readdirSync(autoDir)
        .filter((f) => f.startsWith('tensicare-auto-') && f.endsWith('.json'))
        .sort();
      while (existing.length > 3) {
        const oldest = existing.shift();
        if (oldest) {
          fs.unlinkSync(path.join(autoDir, oldest));
        }
      }
    } catch {
      // Non-blocking backup best effort
    }
  }

  const tmpPath = path.resolve(dir, `${path.basename(activeDbPath)}.${process.pid}.${Date.now()}.tmp`);
  ensurePathSafe(tmpPath);
  try {
    fs.writeFileSync(tmpPath, JSON.stringify(memoryDb, null, 2), { encoding: 'utf-8', mode: 0o644 });
    try {
      const dirStat = fs.statSync(dir);
      if (typeof fs.chownSync === 'function' && (dirStat.uid !== 0 || dirStat.gid !== 0)) {
        fs.chownSync(tmpPath, dirStat.uid, dirStat.gid);
      }
      fs.chmodSync(tmpPath, 0o644);
    } catch {
      // Non-blocking permission sync best effort
    }
    fs.renameSync(tmpPath, activeDbPath);
  } catch (err) {
    try {
      if (fs.existsSync(tmpPath)) {
        fs.unlinkSync(tmpPath);
      }
    } catch {
      // Ignore cleanup failure
    }
    throw err;
  }

  if (!isCustomTestPath) {
    queuePostgresSnapshotSync(() => memoryDb!);
  }
}

export function logActivity(
  respondentCode: string,
  action: ActivityLog['action'],
  detail: string,
  respondentId?: string | null
): void {
  const db = getDb();
  const matchedResp =
    respondentId !== undefined
      ? respondentId
      : db.respondents.find((r) => r.code.toUpperCase() === respondentCode.toUpperCase())?.id || null;

  db.activityLogs.unshift({
    id: `act-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    respondentId: matchedResp,
    respondentCode,
    action,
    detail,
    timestamp: new Date().toISOString(),
  });
  saveDb();
}

export function recordContentRevision(
  entityType: ContentRevision['entityType'],
  entityId: string,
  entityTitle: string,
  action: ContentRevision['action'],
  changedBy: string,
  summary: string,
  previousValidated: boolean
): void {
  const db = getDb();
  if (!Array.isArray(db.contentRevisions)) db.contentRevisions = [];
  db.contentRevisions.unshift({
    id: `rev-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    entityType,
    entityId,
    entityTitle,
    action,
    changedBy,
    summary,
    previousValidated,
    createdAt: new Date().toISOString(),
  });
}

export function recordConsentAudit(
  respondentId: string,
  respondentCode: string,
  action: ConsentAuditLog['action'],
  actor: string,
  reason: string
): void {
  const db = getDb();
  if (!Array.isArray(db.consentAuditLogs)) db.consentAuditLogs = [];
  db.consentAuditLogs.unshift({
    id: `ca-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    respondentId,
    respondentCode,
    action,
    actor,
    reason,
    timestamp: new Date().toISOString(),
  });
}

export function appendChatMessage(msg: Omit<ChatMessageRecord, 'id'>): ChatMessageRecord {
  const db = getDb();
  if (!Array.isArray(db.chatMessages)) db.chatMessages = [];
  const record: ChatMessageRecord = {
    ...msg,
    id: `msg-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
  };
  db.chatMessages.push(record);
  saveDb();
  return record;
}

export function revokeTokenJti(
  jti: string,
  role: 'respondent' | 'admin',
  subject: string,
  expMs: number
): void {
  const db = getDb();
  if (!Array.isArray(db.revokedTokens)) db.revokedTokens = [];
  const now = Date.now();
  // Prune already-expired revocation records
  db.revokedTokens = db.revokedTokens.filter((t) => t.expiresAt > now);
  if (!db.revokedTokens.some((t) => t.jti === jti)) {
    db.revokedTokens.push({
      jti,
      role,
      subject,
      expiresAt: expMs,
      revokedAt: new Date().toISOString(),
    });
  }
  saveDb();
}

export function isTokenRevoked(jti: string): boolean {
  const db = getDb();
  if (!Array.isArray(db.revokedTokens)) return false;
  return db.revokedTokens.some((t) => t.jti === jti);
}

export function generateAnonymousRespondentCode(existingCodes: string[]): string {
  return generatePrefixedUnambiguousCode('TC', existingCodes, 6);
}

export function generatePrefixedUnambiguousCode(
  prefix: string,
  existingCodes: string[],
  length = 4
): string {
  const existingSet = new Set(existingCodes.map((c) => c.toUpperCase()));
  // Unambiguous alphabet excluding 0, O, 1, I, L for elderly readability
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const cleanPrefix = prefix.replace(/[^A-Z]/gi, '').toUpperCase() || 'HTN';
  for (let attempt = 0; attempt < 80; attempt++) {
    const bytes = crypto.randomBytes(length);
    let suffix = '';
    for (let i = 0; i < length; i++) {
      suffix += alphabet[bytes[i] % alphabet.length];
    }
    const candidate = `${cleanPrefix}-${suffix}`;
    if (!existingSet.has(candidate)) {
      return candidate;
    }
  }
  return `${cleanPrefix}-${Date.now().toString(36).toUpperCase().slice(-length)}`;
}

