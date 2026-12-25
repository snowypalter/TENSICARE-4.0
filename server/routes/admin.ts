import fs from 'fs';
import { Router } from 'express';
import { requireAdminAuth } from '../auth.ts';
import {
  generateAnonymousRespondentCode,
  generatePrefixedUnambiguousCode,
  getActiveDbSizeBytes,
  getBooksStorageDir,
  getDb,
  logActivity,
  recordConsentAudit,
  recordContentRevision,
  sanitizeRespondentForClient,
  saveDb,
} from '../repositories/store.ts';
import { createDefaultResearchSettings } from '../seed.ts';
import { getPostgresRuntimeStatus } from '../repositories/postgresSync.ts';
import {
  computeResearchAnalytics,
  computeScheduleAdherencePct,
  getJakartaDateString,
  getJakartaDayLabel,
} from '../services/analytics.ts';
import {
  createManualBackupSnapshot,
  getAiHealthSnapshot,
  getRecentSystemBackups,
} from '../services/systemMonitor.ts';
import { buildResearchWorkbook } from '../services/excelExport.ts';
import { runAiSafetyTestSuite } from '../services/aiSafetySuite.ts';
import {
  deleteBookFile,
  ensureSafeBookPath,
  extractAndChunkBook,
  sanitizeStoredBookFileName,
  saveBookFileBuffer,
} from '../services/bookParser.ts';
import {
  attachBookAsPrimaryReferenceAcrossContent,
  syncBookToEducationModulesAndContent,
} from '../services/bookModuleSync.ts';
import {
  dailyTipCreateSchema,
  dailyTipUpdateSchema,
  educationCreateSchema,
  educationUpdateSchema,
  flaggedReviewSchema,
  healthArticleCreateSchema,
  healthArticleUpdateSchema,
  knowledgeBaseCreateSchema,
  knowledgeBaseUpdateSchema,
  medicationCreateSchema,
  medicationUpdateSchema,
  referenceBookUpdateSchema,
  referenceBookUploadSchema,
  researchSettingsUpdateSchema,
  respondentBatchCreateSchema,
  respondentCreateSchema,
  respondentUpdateSchema,
} from '../validators/schemas.ts';
import type {
  DailyHealthTip,
  EducationModule,
  HealthArticle,
  KnowledgeBaseEntry,
  MedicationMonograph,
  ReferenceBook,
  Respondent,
  ScientificReference,
} from '../../src/types.ts';

function normalizeReferences(
  refs:
    | {
        id?: string;
        title: string;
        institutionOrAuthor: string;
        year: number;
        urlOrDoi?: string;
        reviewedAt?: string | null;
        validationStatus?: 'pending_review' | 'validated';
        reviewerName?: string;
      }[]
    | undefined,
  validated: boolean,
  reviewerName: string
): ScientificReference[] {
  if (!refs || refs.length === 0) return [];
  const nowIso = new Date().toISOString();
  return refs.map((r, idx) => ({
    id: r.id || `ref-${Date.now()}-${idx}`,
    title: r.title,
    institutionOrAuthor: r.institutionOrAuthor,
    year: r.year,
    urlOrDoi: r.urlOrDoi,
    validationStatus: validated ? 'validated' : r.validationStatus || 'pending_review',
    reviewedAt: validated ? r.reviewedAt || nowIso : r.reviewedAt ?? null,
    reviewerName: validated ? reviewerName : r.reviewerName || 'Menunggu Peninjau Klinis Resmi',
  }));
}

export function createAdminRouter(): Router {
  const router = Router();
  router.use(requireAdminAuth);

  // Overview (using Asia/Jakarta local dates)
  router.get('/overview', (_req, res) => {
    const db = getDb();
    const totalRespondents = db.respondents.length;
    const consentedCount = db.respondents.filter((r) => r.consented).length;
    const consentRate =
      totalRespondents > 0 ? Math.round((consentedCount / totalRespondents) * 100) : 0;

    const todayStr = getJakartaDateString(new Date());
    const activeTodaySet = new Set(
      db.activityLogs
        .filter((l) => getJakartaDateString(l.timestamp) === todayStr)
        .map((l) => l.respondentCode)
    );
    const activeToday = Math.max(
      activeTodaySet.size,
      db.respondents.filter((r) => r.lastActiveAt && getJakartaDateString(r.lastActiveAt) === todayStr)
        .length
    );

    const pendingEduCount = db.educationModules.filter(
      (m) => !m.validated || m.validationStatus !== 'validated'
    ).length;
    const pendingMedCount = db.medications.filter(
      (m) => !m.validated || m.validationStatus !== 'validated'
    ).length;
    const pendingKbCount = db.knowledgeBase.filter(
      (k) => k.validationStatus !== 'validated'
    ).length;
    const pendingValidationCount = pendingEduCount + pendingMedCount;
    const pendingFlaggedCount = db.flaggedConversations.filter((f) => f.status === 'pending').length;
    const activeBpAlertCount = (db.bloodPressureLogs || []).filter((l) => l.isAlert).length;

    const dailyActivity: { day: string; date: string; count: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = getJakartaDateString(d);
      const count = db.activityLogs.filter((l) => getJakartaDateString(l.timestamp) === key).length;
      dailyActivity.push({
        day: getJakartaDayLabel(d),
        date: key,
        count,
      });
    }

    res.json({
      totalRespondents,
      activeToday,
      consentRate,
      consentedCount,
      pendingValidationCount,
      pendingBreakdown: {
        education: pendingEduCount,
        medications: pendingMedCount,
        knowledgeBase: pendingKbCount,
      },
      pendingFlaggedCount,
      activeBpAlertCount,
      dailyActivity,
      recentActivities: db.activityLogs.slice(0, 12),
    });
  });

  // Batch Clinical Content Validation by Pharmacist/Clinician
  router.post('/validate-batch', (req, res) => {
    const rawReviewer = (
      typeof req.body?.validatedBy === 'string'
        ? req.body.validatedBy
        : typeof req.body?.reviewerName === 'string'
          ? req.body.reviewerName
          : ''
    ).trim();
    const scope =
      req.body?.scope === 'education' ||
      req.body?.scope === 'medications' ||
      req.body?.scope === 'kb'
        ? req.body.scope
        : 'all';

    if (rawReviewer.length < 3 || rawReviewer.length > 120) {
      res.status(400).json({
        error: 'Masukkan nama & gelar peninjau klinis resmi minimal 3 karakter (mis. apt. Nama Peneliti, S.Farm).',
      });
      return;
    }

    const db = getDb();
    const nowIso = new Date().toISOString();
    let eduCount = 0;
    let medCount = 0;
    let kbCount = 0;

    if (scope === 'all' || scope === 'education') {
      for (const mod of db.educationModules) {
        if (!mod.validated || mod.validationStatus !== 'validated') {
          mod.validated = true;
          mod.validationStatus = 'validated';
          mod.validatedBy = rawReviewer;
          mod.validatedAt = nowIso;
          mod.updatedAt = nowIso;
          mod.references = (mod.references || []).map((ref) => ({
            ...ref,
            validationStatus: 'validated',
            reviewerName: rawReviewer,
            reviewedAt: ref.reviewedAt || nowIso,
          }));
          recordContentRevision(
            'education',
            mod.id,
            mod.title,
            'validated',
            rawReviewer,
            `Validasi klinis batch oleh ${rawReviewer}`,
            false
          );
          eduCount += 1;
        }
      }
    }

    if (scope === 'all' || scope === 'medications') {
      for (const med of db.medications) {
        if (!med.validated || med.validationStatus !== 'validated') {
          med.validated = true;
          med.validationStatus = 'validated';
          med.validatedBy = rawReviewer;
          med.validatedAt = nowIso;
          med.updatedAt = nowIso;
          med.references = (med.references || []).map((ref) => ({
            ...ref,
            validationStatus: 'validated',
            reviewerName: rawReviewer,
            reviewedAt: ref.reviewedAt || nowIso,
          }));
          recordContentRevision(
            'medication',
            med.id,
            med.name,
            'validated',
            rawReviewer,
            `Validasi monografi obat batch oleh ${rawReviewer}`,
            false
          );
          medCount += 1;
        }
      }
    }

    if (scope === 'all' || scope === 'kb') {
      for (const kb of db.knowledgeBase) {
        if (kb.validationStatus !== 'validated') {
          kb.validationStatus = 'validated';
          kb.reviewedBy = rawReviewer;
          kb.reviewedAt = nowIso;
          kb.updatedAt = nowIso;
          kb.references = (kb.references || []).map((ref) => ({
            ...ref,
            validationStatus: 'validated',
            reviewerName: rawReviewer,
            reviewedAt: ref.reviewedAt || nowIso,
          }));
          recordContentRevision(
            'knowledge_base',
            kb.id,
            kb.title,
            'validated',
            rawReviewer,
            `Validasi KB batch oleh ${rawReviewer}`,
            false
          );
          kbCount += 1;
        }
      }
    }

    saveDb();
    res.json({
      validatedCount: eduCount + medCount + kbCount,
      details: { education: eduCount, medications: medCount, knowledgeBase: kbCount },
    });
  });

  // Descriptive Research Analytics
  router.get('/analytics', (_req, res) => {
    const db = getDb();
    res.json({ analytics: computeResearchAnalytics(db) });
  });

  // Respondents CRUD + Consent Reset
  router.get('/respondents', (_req, res) => {
    const db = getDb();
    res.json({ respondents: db.respondents.map((r) => sanitizeRespondentForClient(r)) });
  });

  router.post('/respondents', (req, res) => {
    const parsed = respondentCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data responden tidak valid.' });
      return;
    }

    const db = getDb();
    const existingCodes = db.respondents.map((r) => r.code);
    const code = parsed.data.generateAnonymousCode || !parsed.data.code
      ? generateAnonymousRespondentCode(existingCodes)
      : parsed.data.code.toUpperCase();

    if (db.respondents.some((r) => r.code.toUpperCase() === code)) {
      res.status(409).json({ error: `Kode responden ${code} sudah terdaftar.` });
      return;
    }

    const newResp: Respondent = {
      id: `resp-${Date.now()}`,
      code,
      label: parsed.data.label || `Peserta (${code})`,
      ageGroup: parsed.data.ageGroup,
      gender: parsed.data.gender,
      status: 'active',
      consented: false,
      consentedAt: null,
      lastActiveAt: null,
      pretestScore: parsed.data.pretestScore,
      posttestScore: parsed.data.posttestScore,
      scoreNotes: parsed.data.scoreNotes,
      completedModules: [],
      tokenVersion: 1,
      createdAt: new Date().toISOString(),
    };

    db.respondents.push(newResp);
    saveDb();
    res.status(201).json({ respondent: sanitizeRespondentForClient(newResp) });
  });

  router.post('/respondents/batch', (req, res) => {
    const parsed = respondentBatchCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Konfigurasi batch responden tidak valid.' });
      return;
    }

    const db = getDb();
    const { count, prefix, mode, startNumber, labelPrefix, ageGroup, gender } = parsed.data;
    const existingCodes = new Set(db.respondents.map((r) => r.code.toUpperCase()));
    const created: Respondent[] = [];
    const stamp = Date.now();
    const nowIso = new Date().toISOString();

    let seqCursor = startNumber;
    for (let i = 0; i < count; i++) {
      let code = '';
      if (mode === 'sequential') {
        while (seqCursor <= 99999) {
          const padded = String(seqCursor).padStart(3, '0');
          const candidate = `${prefix}-${padded}`;
          seqCursor += 1;
          if (!existingCodes.has(candidate)) {
            code = candidate;
            break;
          }
        }
      } else {
        code = generatePrefixedUnambiguousCode(prefix, Array.from(existingCodes), 4);
      }

      if (!code) {
        res.status(400).json({ error: 'Tidak dapat menghasilkan kode baru dalam rentang nomor.' });
        return;
      }

      existingCodes.add(code);
      const newResp: Respondent = {
        id: `resp-${stamp}-${i + 1}`,
        code,
        label: labelPrefix ? `${labelPrefix} ${code}` : `Peserta (${code})`,
        ageGroup,
        gender,
        status: 'active',
        consented: false,
        consentedAt: null,
        lastActiveAt: null,
        pretestScore: null,
        posttestScore: null,
        scoreNotes: '',
        completedModules: [],
        tokenVersion: 1,
        createdAt: nowIso,
      };
      db.respondents.push(newResp);
      created.push(newResp);
    }

    saveDb();
    res.status(201).json({
      createdCount: created.length,
      respondents: created.map(sanitizeRespondentForClient),
    });
  });

  router.post('/respondents/cleanup-samples', (_req, res) => {
    const db = getDb();
    const sampleIds = new Set(['resp-1', 'resp-2', 'resp-3', 'resp-4', 'resp-5', 'resp-6']);
    const sampleCodes = new Set(
      db.respondents
        .filter((r) => sampleIds.has(r.id))
        .map((r) => r.code.toUpperCase())
    );

    if (sampleIds.size === 0 || sampleCodes.size === 0) {
      res.json({ removedCount: 0 });
      return;
    }

    const beforeCount = db.respondents.length;
    db.respondents = db.respondents.filter((r) => !sampleIds.has(r.id));
    const removedCount = beforeCount - db.respondents.length;

    if (removedCount > 0) {
      db.activityLogs = db.activityLogs.filter(
        (a) => !sampleIds.has(a.respondentId || '') && !sampleCodes.has(a.respondentCode.toUpperCase())
      );
      if (Array.isArray(db.consentAuditLogs)) {
        db.consentAuditLogs = db.consentAuditLogs.filter(
          (c) => !sampleIds.has(c.respondentId) && !sampleCodes.has(c.respondentCode.toUpperCase())
        );
      }
      db.flaggedConversations = db.flaggedConversations.filter(
        (f) => !sampleIds.has(f.respondentId || '') && !sampleCodes.has(f.respondentCode.toUpperCase())
      );
      if (Array.isArray(db.bloodPressureLogs)) {
        db.bloodPressureLogs = db.bloodPressureLogs.filter(
          (b) => !sampleIds.has(b.respondentId || '') && !sampleCodes.has(b.respondentCode.toUpperCase())
        );
      }
      if (Array.isArray(db.medicationSchedules)) {
        db.medicationSchedules = db.medicationSchedules.filter(
          (s) => !sampleIds.has(s.respondentId || '') && !sampleCodes.has(s.respondentCode.toUpperCase())
        );
      }
      saveDb();
    }

    res.json({ removedCount });
  });

  router.post('/respondents/delete-all', (_req, res) => {
    const db = getDb();
    const removedCount = db.respondents.length;
    db.respondents = [];
    db.activityLogs = [];
    db.consentAuditLogs = [];
    db.flaggedConversations = [];
    if (Array.isArray(db.bloodPressureLogs)) db.bloodPressureLogs = [];
    if (Array.isArray(db.medicationSchedules)) db.medicationSchedules = [];
    saveDb();
    logActivity('ADMIN', 'consent_reset', `Menghapus seluruh ${removedCount} responden dan data terkait secara massal`);
    res.json({ removedCount });
  });

  router.get('/research-settings', (_req, res) => {
    const db = getDb();
    const settings = db.researchSettings || createDefaultResearchSettings();
    res.json({ researchSettings: settings });
  });

  router.patch('/research-settings', (req, res) => {
    const parsed = researchSettingsUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Pengaturan penelitian tidak valid.' });
      return;
    }

    const db = getDb();
    const current = db.researchSettings || createDefaultResearchSettings();
    db.researchSettings = {
      studyTitle: parsed.data.studyTitle ?? current.studyTitle,
      researcherName: parsed.data.researcherName ?? current.researcherName,
      institutionName: parsed.data.institutionName ?? current.institutionName,
      ethicsApprovalNumber: parsed.data.ethicsApprovalNumber ?? current.ethicsApprovalNumber,
      contactWhatsapp: parsed.data.contactWhatsapp ?? current.contactWhatsapp,
      updatedAt: new Date().toISOString(),
    };
    saveDb();
    res.json({ researchSettings: db.researchSettings });
  });

  router.patch('/respondents/:id', (req, res) => {
    const parsed = respondentUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Pembaruan responden tidak valid.' });
      return;
    }

    const db = getDb();
    const target = db.respondents.find((r) => r.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Responden tidak ditemukan.' });
      return;
    }

    if (parsed.data.status !== undefined) {
      target.status = parsed.data.status;
      if (parsed.data.status === 'inactive') {
        target.tokenVersion = (target.tokenVersion ?? 1) + 1;
      }
    }
    if (parsed.data.label !== undefined) target.label = parsed.data.label;
    if (parsed.data.ageGroup !== undefined) target.ageGroup = parsed.data.ageGroup;
    if (parsed.data.gender !== undefined) target.gender = parsed.data.gender;
    if (parsed.data.pretestScore !== undefined) target.pretestScore = parsed.data.pretestScore;
    if (parsed.data.posttestScore !== undefined) target.posttestScore = parsed.data.posttestScore;
    if (parsed.data.scoreNotes !== undefined) target.scoreNotes = parsed.data.scoreNotes;

    if (parsed.data.resetConsent === true) {
      target.consented = false;
      target.consentedAt = null;
      target.tokenVersion = (target.tokenVersion ?? 1) + 1;
      const reason = parsed.data.resetReason || 'Reset persetujuan oleh peneliti/admin';
      recordConsentAudit(target.id, target.code, 'reset', 'admin', reason);
      logActivity(target.code, 'consent_reset', `Persetujuan direset admin: ${reason}`, target.id);
    }

    saveDb();
    res.json({ respondent: sanitizeRespondentForClient(target) });
  });

  router.delete('/respondents/:id', (req, res) => {
    const db = getDb();
    const idx = db.respondents.findIndex((r) => r.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Responden tidak ditemukan.' });
      return;
    }
    db.respondents.splice(idx, 1);
    saveDb();
    res.json({ ok: true });
  });

  // Education CRUD + Automatic Re-validation Gate on Clinical Content Edits
  router.get('/education', (_req, res) => {
    const db = getDb();
    const modules = [...db.educationModules].sort((a, b) => a.order - b.order);
    res.json({ modules });
  });

  router.post('/education', (req, res) => {
    const parsed = educationCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data materi tidak valid.' });
      return;
    }

    const db = getDb();
    const d = parsed.data;
    const newMod: EducationModule = {
      id: `edu-${Date.now()}`,
      order: db.educationModules.length + 1,
      title: d.title,
      subtitle: d.subtitle || 'Materi edukasi hipertensi',
      summary: d.summary,
      content: d.content.length > 0 ? d.content : [d.summary],
      keyTakeaways:
        d.keyTakeaways.length > 0
          ? d.keyTakeaways
          : ['Konsultasikan kondisi Anda secara rutin dengan tenaga kesehatan.'],
      imageUrl:
        d.imageUrl && d.imageUrl.startsWith('/src/assets/images/')
          ? d.imageUrl
          : '/src/assets/images/patient_middle_aged_couple_1796460489193.jpg',
      imageAlt: d.imageAlt || `Ilustrasi edukasi ${d.title}`,
      references: normalizeReferences(d.references, false, ''),
      validated: false,
      validationStatus: 'pending_review',
      validatedBy: 'Menunggu Validasi Resmi Apoteker/Dokter Peneliti',
      validatedAt: null,
      updatedAt: new Date().toISOString(),
    };

    db.educationModules.push(newMod);
    recordContentRevision('education', newMod.id, newMod.title, 'created', 'admin', 'Draf modul baru dibuat', false);
    saveDb();
    res.status(201).json({ module: newMod });
  });

  router.patch('/education/:id', (req, res) => {
    const parsed = educationUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Pembaruan materi tidak valid.' });
      return;
    }

    const db = getDb();
    const mod = db.educationModules.find((m) => m.id === req.params.id);
    if (!mod) {
      res.status(404).json({ error: 'Modul tidak ditemukan.' });
      return;
    }

    const prevValidated = mod.validated;
    const d = parsed.data;
    const contentFieldsEdited =
      d.title !== undefined ||
      d.subtitle !== undefined ||
      d.summary !== undefined ||
      d.content !== undefined ||
      d.keyTakeaways !== undefined ||
      d.references !== undefined;

    if (d.title !== undefined) mod.title = d.title;
    if (d.subtitle !== undefined) mod.subtitle = d.subtitle;
    if (d.summary !== undefined) mod.summary = d.summary;
    if (d.content !== undefined) mod.content = d.content;
    if (d.keyTakeaways !== undefined) mod.keyTakeaways = d.keyTakeaways;
    if (d.imageUrl !== undefined && d.imageUrl.startsWith('/src/assets/images/')) {
      mod.imageUrl = d.imageUrl;
    }
    if (d.imageAlt !== undefined) mod.imageAlt = d.imageAlt;

    // Clinical safety gate: editing clinical text automatically invalidates prior sign-off unless explicitly re-validated
    if (typeof d.validated === 'boolean') {
      mod.validated = d.validated;
      if (mod.validated) {
        mod.validationStatus = 'validated';
        mod.validatedBy = d.validatedBy?.trim() || 'Tim Validasi Klinis TensiCare';
        mod.validatedAt = new Date().toISOString();
      } else {
        mod.validationStatus = 'pending_review';
        mod.validatedAt = null;
      }
    } else if (contentFieldsEdited) {
      mod.validated = false;
      mod.validationStatus = 'pending_review';
      mod.validatedAt = null;
    }

    if (d.references !== undefined) {
      mod.references = normalizeReferences(d.references, mod.validated, mod.validatedBy);
    }

    mod.updatedAt = new Date().toISOString();

    const revAction =
      typeof d.validated === 'boolean'
        ? d.validated
          ? 'validated'
          : 'reverted_to_pending'
        : contentFieldsEdited && prevValidated
          ? 'reverted_to_pending'
          : 'updated';

    recordContentRevision(
      'education',
      mod.id,
      mod.title,
      revAction,
      mod.validated ? mod.validatedBy : 'admin',
      revAction === 'reverted_to_pending'
        ? 'Konten diperbarui; status dikembalikan ke Menunggu Tinjauan Klinis'
        : revAction === 'validated'
          ? `Modul divalidasi oleh ${mod.validatedBy}`
          : 'Konten modul diperbarui',
      prevValidated
    );

    saveDb();
    res.json({ module: mod });
  });

  router.delete('/education/:id', (req, res) => {
    const db = getDb();
    const idx = db.educationModules.findIndex((m) => m.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Modul tidak ditemukan.' });
      return;
    }
    const [removed] = db.educationModules.splice(idx, 1);
    recordContentRevision('education', removed.id, removed.title, 'deleted', 'admin', 'Modul dihapus', removed.validated);
    saveDb();
    res.json({ ok: true });
  });

  // Medications CRUD + Automatic Re-validation Gate
  router.get('/medications', (_req, res) => {
    const db = getDb();
    res.json({ medications: db.medications });
  });

  router.post('/medications', (req, res) => {
    const parsed = medicationCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data monografi obat tidak valid.' });
      return;
    }

    const db = getDb();
    const d = parsed.data;
    const newMed: MedicationMonograph = {
      id: `med-${Date.now()}`,
      name: d.name,
      genericName: d.genericName || d.name,
      category: d.category,
      capsuleVariant: d.capsuleVariant,
      commonStrengths: d.commonStrengths,
      shortSummary: d.shortSummary,
      indication: d.indication || '',
      mechanism: d.mechanism || d.shortSummary,
      generalUsage:
        d.generalUsage ||
        'Informasi umum: Gunakan sesuai resep dokter dan konsultasikan bila ada keluhan.',
      commonSideEffects: d.commonSideEffects,
      contraindications: d.contraindications,
      specialPrecautions: d.specialPrecautions,
      drugInteractions: d.drugInteractions,
      pregnancyWarning: d.pregnancyWarning || '',
      seekDoctorWhen: d.seekDoctorWhen,
      references: normalizeReferences(d.references, false, ''),
      validated: false,
      validationStatus: 'pending_review',
      validatedBy: 'Menunggu Validasi Resmi Apoteker Klinis',
      validatedAt: null,
      updatedAt: new Date().toISOString(),
    };

    db.medications.push(newMed);
    recordContentRevision('medication', newMed.id, newMed.name, 'created', 'admin', 'Draf monografi obat dibuat', false);
    saveDb();
    res.status(201).json({ medication: newMed });
  });

  router.patch('/medications/:id', (req, res) => {
    const parsed = medicationUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Pembaruan obat tidak valid.' });
      return;
    }

    const db = getDb();
    const med = db.medications.find((m) => m.id === req.params.id);
    if (!med) {
      res.status(404).json({ error: 'Monografi obat tidak ditemukan.' });
      return;
    }

    const prevValidated = med.validated;
    const d = parsed.data;
    const contentEdited =
      d.name !== undefined ||
      d.genericName !== undefined ||
      d.category !== undefined ||
      d.commonStrengths !== undefined ||
      d.shortSummary !== undefined ||
      d.indication !== undefined ||
      d.mechanism !== undefined ||
      d.generalUsage !== undefined ||
      d.commonSideEffects !== undefined ||
      d.contraindications !== undefined ||
      d.specialPrecautions !== undefined ||
      d.drugInteractions !== undefined ||
      d.pregnancyWarning !== undefined ||
      d.seekDoctorWhen !== undefined ||
      d.references !== undefined;

    if (d.name !== undefined) med.name = d.name;
    if (d.genericName !== undefined) med.genericName = d.genericName;
    if (d.category !== undefined) med.category = d.category;
    if (d.capsuleVariant !== undefined) med.capsuleVariant = d.capsuleVariant;
    if (d.commonStrengths !== undefined) med.commonStrengths = d.commonStrengths;
    if (d.shortSummary !== undefined) med.shortSummary = d.shortSummary;
    if (d.indication !== undefined) med.indication = d.indication;
    if (d.mechanism !== undefined) med.mechanism = d.mechanism;
    if (d.generalUsage !== undefined) med.generalUsage = d.generalUsage;
    if (d.commonSideEffects !== undefined) med.commonSideEffects = d.commonSideEffects;
    if (d.contraindications !== undefined) med.contraindications = d.contraindications;
    if (d.specialPrecautions !== undefined) med.specialPrecautions = d.specialPrecautions;
    if (d.drugInteractions !== undefined) med.drugInteractions = d.drugInteractions;
    if (d.pregnancyWarning !== undefined) med.pregnancyWarning = d.pregnancyWarning;
    if (d.seekDoctorWhen !== undefined) med.seekDoctorWhen = d.seekDoctorWhen;

    if (typeof d.validated === 'boolean') {
      med.validated = d.validated;
      if (med.validated) {
        med.validationStatus = 'validated';
        med.validatedBy = d.validatedBy?.trim() || 'Apoteker Klinis TensiCare';
        med.validatedAt = new Date().toISOString();
      } else {
        med.validationStatus = 'pending_review';
        med.validatedAt = null;
      }
    } else if (contentEdited) {
      med.validated = false;
      med.validationStatus = 'pending_review';
      med.validatedAt = null;
    }

    if (d.references !== undefined) {
      med.references = normalizeReferences(d.references, med.validated, med.validatedBy);
    }

    med.updatedAt = new Date().toISOString();

    const revAction =
      typeof d.validated === 'boolean'
        ? d.validated
          ? 'validated'
          : 'reverted_to_pending'
        : contentEdited && prevValidated
          ? 'reverted_to_pending'
          : 'updated';

    recordContentRevision(
      'medication',
      med.id,
      med.name,
      revAction,
      med.validated ? med.validatedBy : 'admin',
      revAction === 'reverted_to_pending'
        ? 'Monografi diperbarui; validasi klinis ulang diperlukan'
        : revAction === 'validated'
          ? `Monografi divalidasi oleh ${med.validatedBy}`
          : 'Monografi diperbarui',
      prevValidated
    );

    saveDb();
    res.json({ medication: med });
  });

  router.delete('/medications/:id', (req, res) => {
    const db = getDb();
    const idx = db.medications.findIndex((m) => m.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Monografi obat tidak ditemukan.' });
      return;
    }
    const [removed] = db.medications.splice(idx, 1);
    recordContentRevision('medication', removed.id, removed.name, 'deleted', 'admin', 'Monografi dihapus', removed.validated);
    saveDb();
    res.json({ ok: true });
  });

  // Knowledge Base CRUD
  router.get('/knowledge-base', (_req, res) => {
    const db = getDb();
    res.json({ entries: db.knowledgeBase });
  });

  router.post('/knowledge-base', (req, res) => {
    const parsed = knowledgeBaseCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data Knowledge Base tidak valid.' });
      return;
    }

    const db = getDb();
    const d = parsed.data;
    const entry: KnowledgeBaseEntry = {
      id: `kb-${Date.now()}`,
      title: d.title,
      source: d.source,
      category: d.category,
      content: d.content,
      references: normalizeReferences(d.references, false, ''),
      active: d.active,
      validationStatus: 'pending_review',
      reviewedBy: 'Menunggu Validasi Klinis Resmi',
      reviewedAt: null,
      updatedAt: new Date().toISOString(),
    };

    db.knowledgeBase.unshift(entry);
    recordContentRevision('knowledge_base', entry.id, entry.title, 'created', 'admin', 'Referensi KB baru ditambahkan', false);
    saveDb();
    res.status(201).json({ entry });
  });

  router.patch('/knowledge-base/:id', (req, res) => {
    const parsed = knowledgeBaseUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Pembaruan Knowledge Base tidak valid.' });
      return;
    }

    const db = getDb();
    const entry = db.knowledgeBase.find((k) => k.id === req.params.id);
    if (!entry) {
      res.status(404).json({ error: 'Entri Knowledge Base tidak ditemukan.' });
      return;
    }

    const prevValidated = entry.validationStatus === 'validated';
    const d = parsed.data;
    if (d.title !== undefined) entry.title = d.title;
    if (d.source !== undefined) entry.source = d.source;
    if (d.category !== undefined) entry.category = d.category;
    if (d.content !== undefined) entry.content = d.content;
    if (d.active !== undefined) entry.active = d.active;

    if (d.validationStatus !== undefined) {
      entry.validationStatus = d.validationStatus;
      if (d.validationStatus === 'validated') {
        entry.reviewedBy = d.reviewedBy?.trim() || 'Tim Validasi Klinis TensiCare';
        entry.reviewedAt = new Date().toISOString();
      } else {
        entry.reviewedAt = null;
      }
    } else if (d.title !== undefined || d.source !== undefined || d.content !== undefined) {
      entry.validationStatus = 'pending_review';
      entry.reviewedAt = null;
    }

    if (d.references !== undefined) {
      entry.references = normalizeReferences(
        d.references,
        entry.validationStatus === 'validated',
        entry.reviewedBy || ''
      );
    }

    entry.updatedAt = new Date().toISOString();
    recordContentRevision(
      'knowledge_base',
      entry.id,
      entry.title,
      entry.validationStatus === 'validated' ? 'validated' : 'updated',
      'admin',
      'Referensi Knowledge Base diperbarui',
      prevValidated
    );
    saveDb();
    res.json({ entry });
  });

  router.delete('/knowledge-base/:id', (req, res) => {
    const db = getDb();
    const idx = db.knowledgeBase.findIndex((k) => k.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Entri tidak ditemukan.' });
      return;
    }
    const [removed] = db.knowledgeBase.splice(idx, 1);
    recordContentRevision('knowledge_base', removed.id, removed.title, 'deleted', 'admin', 'Referensi KB dihapus', false);
    saveDb();
    res.json({ ok: true });
  });

  // Reference Books Upload & Management (PDF / TXT / MD -> Acuan Resmi & Tanya AI RAG)
  router.get('/books', (_req, res) => {
    const db = getDb();
    const books = (db.referenceBooks || []).map((b) => ({
      ...b,
      chunkCount: b.chunks.length,
      chunks: b.chunks.slice(0, 4),
    }));
    res.json({ books });
  });

  router.get('/books/:id', (req, res) => {
    const db = getDb();
    const book = (db.referenceBooks || []).find((b) => b.id === req.params.id);
    if (!book) {
      res.status(404).json({ error: 'Buku acuan tidak ditemukan.' });
      return;
    }
    res.json({ book });
  });

  router.post('/books/upload', async (req, res) => {
    const parsed = referenceBookUploadSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data unggahan buku tidak valid.' });
      return;
    }

    const d = parsed.data;
    const rawBase64 = d.base64Data.includes(',') ? d.base64Data.split(',').pop() || '' : d.base64Data;
    const buffer = Buffer.from(rawBase64, 'base64');

    if (buffer.length === 0) {
      res.status(400).json({ error: 'Berkas buku kosong atau tidak terbaca.' });
      return;
    }
    if (buffer.length > 15 * 1024 * 1024) {
      res.status(400).json({ error: 'Ukuran berkas buku maksimal 15 MB.' });
      return;
    }

    const extracted = await extractAndChunkBook(buffer, d.fileName, d.mimeType, d.description);
    if (extracted.chunks.length === 0) {
      res.status(400).json({
        error:
          'Teks buku tidak dapat diekstrak otomatis. Pastikan PDF berisi teks atau tambahkan ringkasan isi buku pada kolom deskripsi.',
      });
      return;
    }

    const bookId = `book-${Date.now()}`;
    const storedFileName = sanitizeStoredBookFileName(bookId, d.fileName);
    const booksDir = getBooksStorageDir();
    saveBookFileBuffer(booksDir, storedFileName, buffer);

    const nowIso = new Date().toISOString();
    const safeMime = d.fileName.toLowerCase().endsWith('.pdf')
      ? 'application/pdf'
      : d.fileName.toLowerCase().endsWith('.md')
        ? 'text/markdown; charset=utf-8'
        : 'text/plain; charset=utf-8';

    const newBook: ReferenceBook = {
      id: bookId,
      title: d.title,
      authorOrPublisher: d.authorOrPublisher,
      year: d.year,
      category: d.category,
      description: d.description,
      fileName: d.fileName,
      mimeType: safeMime,
      fileSizeBytes: buffer.length,
      pageCount: extracted.pageCount,
      storedFileName,
      extractedCharCount: extracted.extractedCharCount,
      chunks: extracted.chunks,
      activeForAi: d.activeForAi,
      showAsReference: d.showAsReference,
      usedAsModuleBasis: d.syncToModules !== false,
      validationStatus: 'validated',
      reviewedBy: 'Tim Pengelola TensiCare',
      reviewedAt: nowIso,
      uploadedAt: nowIso,
      updatedAt: nowIso,
    };

    const db = getDb();
    if (!Array.isArray(db.referenceBooks)) db.referenceBooks = [];
    db.referenceBooks.unshift(newBook);
    recordContentRevision(
      'reference_book',
      newBook.id,
      newBook.title,
      'created',
      'admin',
      `Buku acuan diunggah (${extracted.pageCount} halaman, ${extracted.chunks.length} bagian diindeks untuk Tanya AI)`,
      false
    );

    const syncResult =
      d.syncToModules !== false
        ? await syncBookToEducationModulesAndContent(db, newBook, true)
        : { syncedModulesCount: 0, aiSynthesized: false };

    saveDb();

    res.status(201).json({
      book: {
        ...newBook,
        chunkCount: newBook.chunks.length,
        chunks: newBook.chunks.slice(0, 4),
      },
      usedOcrFallback: extracted.usedOcrFallback,
      syncResult,
    });
  });

  router.post('/books/:id/sync-modules', async (req, res) => {
    const db = getDb();
    const book = (db.referenceBooks || []).find((b) => b.id === req.params.id);
    if (!book) {
      res.status(404).json({ error: 'Buku acuan tidak ditemukan.' });
      return;
    }

    const rewriteWithAi = req.body?.rewriteModulesWithAi !== false;
    const syncResult = await syncBookToEducationModulesAndContent(db, book, rewriteWithAi);
    saveDb();

    res.json({
      ok: true,
      book: {
        ...book,
        chunkCount: book.chunks.length,
        chunks: book.chunks.slice(0, 4),
      },
      syncResult,
    });
  });

  router.patch('/books/:id', (req, res) => {
    const parsed = referenceBookUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Pembaruan buku acuan tidak valid.' });
      return;
    }

    const db = getDb();
    const book = (db.referenceBooks || []).find((b) => b.id === req.params.id);
    if (!book) {
      res.status(404).json({ error: 'Buku acuan tidak ditemukan.' });
      return;
    }

    const prevValidated = book.validationStatus === 'validated';
    const d = parsed.data;
    if (d.title !== undefined) book.title = d.title;
    if (d.authorOrPublisher !== undefined) book.authorOrPublisher = d.authorOrPublisher;
    if (d.year !== undefined) book.year = d.year;
    if (d.category !== undefined) book.category = d.category;
    if (d.description !== undefined) book.description = d.description;
    if (d.activeForAi !== undefined) book.activeForAi = d.activeForAi;
    if (d.showAsReference !== undefined) book.showAsReference = d.showAsReference;
    if (d.usedAsModuleBasis !== undefined) {
      book.usedAsModuleBasis = d.usedAsModuleBasis;
      if (d.usedAsModuleBasis) {
        attachBookAsPrimaryReferenceAcrossContent(db, book);
      }
    }
    if (d.validationStatus !== undefined) {
      book.validationStatus = d.validationStatus;
      if (d.validationStatus === 'validated') {
        book.reviewedBy = d.reviewedBy?.trim() || 'Tim Pengelola TensiCare';
        book.reviewedAt = new Date().toISOString();
      } else {
        book.reviewedAt = null;
      }
    }
    book.updatedAt = new Date().toISOString();

    recordContentRevision(
      'reference_book',
      book.id,
      book.title,
      'updated',
      'admin',
      `Pengaturan buku acuan diperbarui (AI: ${book.activeForAi ? 'Aktif' : 'Nonaktif'}, Acuan Edukasi: ${book.showAsReference ? 'Tampil' : 'Tersembunyi'})`,
      prevValidated
    );
    saveDb();

    res.json({
      book: {
        ...book,
        chunkCount: book.chunks.length,
        chunks: book.chunks.slice(0, 4),
      },
    });
  });

  router.delete('/books/:id', (req, res) => {
    const db = getDb();
    const list = db.referenceBooks || [];
    const idx = list.findIndex((b) => b.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Buku acuan tidak ditemukan.' });
      return;
    }
    const [removed] = list.splice(idx, 1);
    deleteBookFile(getBooksStorageDir(), removed.storedFileName);
    recordContentRevision(
      'reference_book',
      removed.id,
      removed.title,
      'deleted',
      'admin',
      'Buku acuan dihapus',
      removed.validationStatus === 'validated'
    );
    saveDb();
    res.json({ ok: true });
  });

  router.get('/books/:id/download', (req, res) => {
    const db = getDb();
    const book = (db.referenceBooks || []).find((b) => b.id === req.params.id);
    if (!book) {
      res.status(404).json({ error: 'Buku acuan tidak ditemukan.' });
      return;
    }

    try {
      const filePath = ensureSafeBookPath(getBooksStorageDir(), book.storedFileName);
      if (!fs.existsSync(filePath)) {
        res.status(404).json({ error: 'Berkas fisik buku tidak ditemukan di server.' });
        return;
      }
      const disposition = req.query.download === '1' ? 'attachment' : 'inline';
      const safeName = book.fileName.replace(/["\r\n]/g, '_');
      res.setHeader('Content-Type', book.mimeType || 'application/pdf');
      res.setHeader('Content-Disposition', `${disposition}; filename="${safeName}"`);
      res.sendFile(filePath);
    } catch {
      res.status(400).json({ error: 'Lokasi berkas buku tidak valid.' });
    }
  });

  // Flagged Conversations
  router.get('/flagged', (_req, res) => {
    const db = getDb();
    res.json({ flagged: db.flaggedConversations });
  });

  router.patch('/flagged/:id', (req, res) => {
    const parsed = flaggedReviewSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Pembaruan tidak valid.' });
      return;
    }

    const db = getDb();
    const item = db.flaggedConversations.find((f) => f.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Percakapan tidak ditemukan.' });
      return;
    }
    if (parsed.data.status !== undefined) {
      item.status = parsed.data.status;
      item.reviewedAt = item.status === 'reviewed' ? new Date().toISOString() : null;
    }
    if (parsed.data.reviewerNotes !== undefined) {
      item.reviewerNotes = parsed.data.reviewerNotes;
    }
    saveDb();
    res.json({ item });
  });

  // Audit Trails, Chat Logs & Activity
  router.get('/activity', (_req, res) => {
    const db = getDb();
    res.json({ logs: db.activityLogs });
  });

  router.get('/revisions', (_req, res) => {
    const db = getDb();
    res.json({ revisions: db.contentRevisions || [] });
  });

  router.get('/consent-audit', (_req, res) => {
    const db = getDb();
    res.json({ logs: db.consentAuditLogs || [] });
  });

  router.get('/chat-logs', (_req, res) => {
    const db = getDb();
    const logs = [...(db.chatMessages || [])].reverse().slice(0, 100);
    res.json({ messages: logs });
  });

  // Patient Clinical Monitoring (HBPM Blood Pressure Alerts & Medication Adherence)
  router.get('/patient-monitoring', (_req, res) => {
    const db = getDb();
    const todayDateWib = getJakartaDateString(new Date());
    const bpLogs = db.bloodPressureLogs || [];
    const schedules = db.medicationSchedules || [];
    const respLabelMap = new Map(db.respondents.map((r) => [r.code, r.label]));

    const sortedBp = [...bpLogs].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    const recentAlerts = sortedBp
      .filter((l) => l.isAlert)
      .slice(0, 50)
      .map((l) => ({
        id: l.id,
        respondentCode: l.respondentCode,
        respondentLabel: respLabelMap.get(l.respondentCode) || l.respondentCode,
        systolic: l.systolic,
        diastolic: l.diastolic,
        pulse: l.pulse,
        period: l.period,
        classification: l.classification,
        notes: l.notes,
        createdAt: l.createdAt,
      }));

    const respondentSummaries = db.respondents.map((r) => {
      const rBp = sortedBp.filter((l) => l.respondentCode === r.code);
      const rSched = schedules.filter((s) => s.respondentCode === r.code);
      const activeSched = rSched.filter((s) => s.enabled);
      const takenToday = activeSched.filter((s) => s.lastTakenDate === todayDateWib).length;
      const adherence7dPct =
        activeSched.length > 0 ? computeScheduleAdherencePct(rSched, todayDateWib, 7) : 0;
      const adherence30dPct =
        activeSched.length > 0 ? computeScheduleAdherencePct(rSched, todayDateWib, 30) : 0;
      const latest = rBp[0] || null;
      const quizScores = Object.values(r.moduleQuizScores || {});
      const avgQuizScorePct =
        quizScores.length > 0
          ? Math.round(
              (quizScores.reduce((acc, q) => acc + (q.total > 0 ? (q.score / q.total) * 100 : 0), 0) /
                quizScores.length) *
                10
            ) / 10
          : null;
      return {
        respondentId: r.id,
        code: r.code,
        label: r.label,
        status: r.status,
        consented: r.consented,
        totalBpLogs: rBp.length,
        alertCount: rBp.filter((l) => l.isAlert).length,
        latestBp: latest
          ? {
              systolic: latest.systolic,
              diastolic: latest.diastolic,
              pulse: latest.pulse,
              classification: latest.classification,
              isAlert: latest.isAlert,
              createdAt: latest.createdAt,
            }
          : null,
        activeSchedulesCount: activeSched.length,
        takenTodayCount: takenToday,
        adherence7dPct,
        adherence30dPct,
        completedModulesCount: (r.completedModules || []).length,
        quizPassedCount: quizScores.filter((q) => q.passed).length,
        avgQuizScorePct,
      };
    });

    const enabledSchedules = schedules.filter((s) => s.enabled);
    const takenTodayCount = enabledSchedules.filter(
      (s) => s.lastTakenDate === todayDateWib
    ).length;
    const respondentsWithSchedules = respondentSummaries.filter((s) => s.activeSchedulesCount > 0);
    const avgAdherence7dPct =
      respondentsWithSchedules.length > 0
        ? Math.round(
            respondentsWithSchedules.reduce((acc, s) => acc + s.adherence7dPct, 0) /
              respondentsWithSchedules.length
          )
        : null;

    res.json({
      todayDateWib,
      summary: {
        totalBpLogs: bpLogs.length,
        activeAlertCount: sortedBp.filter((l) => l.isAlert).length,
        respondentsWithAlerts: respondentSummaries.filter((s) => s.alertCount > 0).length,
        totalSchedules: schedules.length,
        enabledSchedules: enabledSchedules.length,
        takenTodayCount,
        avgAdherence7dPct,
      },
      recentAlerts,
      respondentSummaries,
    });
  });

  // Home Editorial Content Management (Articles & Daily Health Tips)
  router.get('/home-content', (_req, res) => {
    const db = getDb();
    const articles = [...(db.healthArticles || [])].sort((a, b) => a.order - b.order);
    const dailyTips = [...(db.dailyTips || [])].sort((a, b) => a.order - b.order);
    res.json({ articles, dailyTips });
  });

  router.post('/articles', (req, res) => {
    const parsed = healthArticleCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data artikel tidak valid.' });
      return;
    }

    const db = getDb();
    if (!Array.isArray(db.healthArticles)) db.healthArticles = [];
    const d = parsed.data;
    const newArticle: HealthArticle = {
      id: `art-${Date.now()}`,
      order: db.healthArticles.length + 1,
      category: d.category,
      title: d.title,
      summary: d.summary,
      content: d.content,
      keyPoints: d.keyPoints,
      readTimeMinutes: d.readTimeMinutes,
      imageUrl:
        d.imageUrl && d.imageUrl.startsWith('/src/assets/images/')
          ? d.imageUrl
          : '/src/assets/images/article_healthy_diet_1796488072410.jpg',
      imageAlt: d.imageAlt || `Ilustrasi artikel ${d.title}`,
      references: normalizeReferences(d.references, false, ''),
      published: d.published,
      updatedAt: new Date().toISOString(),
    };

    db.healthArticles.push(newArticle);
    recordContentRevision('article', newArticle.id, newArticle.title, 'created', 'admin', 'Artikel kesehatan baru ditambahkan', false);
    saveDb();
    res.status(201).json({ article: newArticle });
  });

  router.patch('/articles/:id', (req, res) => {
    const parsed = healthArticleUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Pembaruan artikel tidak valid.' });
      return;
    }

    const db = getDb();
    const article = (db.healthArticles || []).find((a) => a.id === req.params.id);
    if (!article) {
      res.status(404).json({ error: 'Artikel tidak ditemukan.' });
      return;
    }

    const d = parsed.data;
    if (d.category !== undefined) article.category = d.category;
    if (d.title !== undefined) article.title = d.title;
    if (d.summary !== undefined) article.summary = d.summary;
    if (d.content !== undefined) article.content = d.content;
    if (d.keyPoints !== undefined) article.keyPoints = d.keyPoints;
    if (d.readTimeMinutes !== undefined) article.readTimeMinutes = d.readTimeMinutes;
    if (d.imageUrl !== undefined && d.imageUrl.startsWith('/src/assets/images/')) {
      article.imageUrl = d.imageUrl;
    }
    if (d.imageAlt !== undefined) article.imageAlt = d.imageAlt;
    if (d.references !== undefined) {
      article.references = normalizeReferences(d.references, false, '');
    }
    if (d.published !== undefined) article.published = d.published;
    article.updatedAt = new Date().toISOString();

    recordContentRevision('article', article.id, article.title, 'updated', 'admin', 'Artikel kesehatan beranda diperbarui', false);
    saveDb();
    res.json({ article });
  });

  router.delete('/articles/:id', (req, res) => {
    const db = getDb();
    const list = db.healthArticles || [];
    const idx = list.findIndex((a) => a.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Artikel tidak ditemukan.' });
      return;
    }
    const [removed] = list.splice(idx, 1);
    recordContentRevision('article', removed.id, removed.title, 'deleted', 'admin', 'Artikel kesehatan dihapus', false);
    saveDb();
    res.json({ ok: true });
  });

  router.post('/daily-tips', (req, res) => {
    const parsed = dailyTipCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data tips tidak valid.' });
      return;
    }

    const db = getDb();
    if (!Array.isArray(db.dailyTips)) db.dailyTips = [];
    const d = parsed.data;
    const newTip: DailyHealthTip = {
      id: `tip-${Date.now()}`,
      order: db.dailyTips.length + 1,
      title: d.title,
      description: d.description,
      category: d.category,
      source: d.source,
      active: d.active,
      updatedAt: new Date().toISOString(),
    };

    db.dailyTips.push(newTip);
    recordContentRevision('daily_tip', newTip.id, newTip.title, 'created', 'admin', 'Tips sehat harian baru ditambahkan', false);
    saveDb();
    res.status(201).json({ tip: newTip });
  });

  router.patch('/daily-tips/:id', (req, res) => {
    const parsed = dailyTipUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Pembaruan tips tidak valid.' });
      return;
    }

    const db = getDb();
    const tip = (db.dailyTips || []).find((t) => t.id === req.params.id);
    if (!tip) {
      res.status(404).json({ error: 'Tips harian tidak ditemukan.' });
      return;
    }

    const d = parsed.data;
    if (d.title !== undefined) tip.title = d.title;
    if (d.description !== undefined) tip.description = d.description;
    if (d.category !== undefined) tip.category = d.category;
    if (d.source !== undefined) tip.source = d.source;
    if (d.active !== undefined) tip.active = d.active;
    tip.updatedAt = new Date().toISOString();

    recordContentRevision('daily_tip', tip.id, tip.title, 'updated', 'admin', 'Tips sehat harian diperbarui', false);
    saveDb();
    res.json({ tip });
  });

  router.delete('/daily-tips/:id', (req, res) => {
    const db = getDb();
    const list = db.dailyTips || [];
    const idx = list.findIndex((t) => t.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Tips harian tidak ditemukan.' });
      return;
    }
    const [removed] = list.splice(idx, 1);
    recordContentRevision('daily_tip', removed.id, removed.title, 'deleted', 'admin', 'Tips sehat harian dihapus', false);
    saveDb();
    res.json({ ok: true });
  });

  // System Health, AI Monitoring & Persistent Backup Endpoints
  router.get('/system/status', (_req, res) => {
    const db = getDb();
    const pg = getPostgresRuntimeStatus();
    const ai = getAiHealthSnapshot();
    const recentBackups = getRecentSystemBackups();
    const adminPasscodeSource: 'env' | 'db_hash' | 'unconfigured' =
      db.adminAuth || db.adminAccount
        ? 'db_hash'
        : process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim() !== ''
          ? 'env'
          : 'unconfigured';

    res.json({
      storageMode: pg.postgresConfigured && pg.postgresConnected ? 'postgres' : 'local_json',
      postgresConfigured: pg.postgresConfigured,
      postgresConnected: pg.postgresConnected,
      lastPgSyncAt: pg.lastPgSyncAt,
      lastPgError: pg.lastPgError,
      lastBackupAt: recentBackups[0]?.createdAt || null,
      dbSizeBytes: getActiveDbSizeBytes(),
      ...ai,
      adminPasscodeSource,
      recentBackups,
    });
  });

  router.post('/system/backup', (_req, res) => {
    try {
      const db = getDb();
      const backup = createManualBackupSnapshot(db);
      res.status(201).json({ backup, recentBackups: getRecentSystemBackups() });
    } catch {
      res.status(500).json({ error: 'Gagal membuat snapshot cadangan data.' });
    }
  });

  router.post('/system/ai-safety-test', (_req, res) => {
    try {
      const db = getDb();
      const report = runAiSafetyTestSuite(db);
      res.json(report);
    } catch {
      res.status(500).json({ error: 'Gagal menjalankan uji keselamatan AI.' });
    }
  });

  router.get('/system/reset-field-preview', (_req, res) => {
    const db = getDb();
    res.json({
      respondents: db.respondents.length,
      bloodPressureLogs: (db.bloodPressureLogs || []).length,
      medicationSchedules: (db.medicationSchedules || []).length,
      chatMessages: (db.chatMessages || []).length,
      flaggedConversations: db.flaggedConversations.length,
      activityLogs: db.activityLogs.length,
      consentAuditLogs: (db.consentAuditLogs || []).length,
      preservedEducationModules: db.educationModules.length,
      preservedMedications: db.medications.length,
      preservedKnowledgeBase: db.knowledgeBase.length,
      preservedReferenceBooks: (db.referenceBooks || []).length,
    });
  });

  router.post('/system/reset-field-data', (req, res) => {
    const confirmationText =
      typeof req.body?.confirmationText === 'string' ? req.body.confirmationText.trim() : '';
    if (confirmationText !== 'RESET DATA UJI COBA') {
      res.status(400).json({
        error: 'Ketik persis "RESET DATA UJI COBA" untuk mengonfirmasi pembersihan data demo.',
      });
      return;
    }
    try {
      const db = getDb();
      const safetyBackup = createManualBackupSnapshot(db);
      const removed = {
        respondents: db.respondents.length,
        bloodPressureLogs: (db.bloodPressureLogs || []).length,
        medicationSchedules: (db.medicationSchedules || []).length,
        chatMessages: (db.chatMessages || []).length,
        flaggedConversations: db.flaggedConversations.length,
        activityLogs: db.activityLogs.length,
        consentAuditLogs: (db.consentAuditLogs || []).length,
      };
      db.respondents = [];
      db.bloodPressureLogs = [];
      db.medicationSchedules = [];
      db.chatMessages = [];
      db.flaggedConversations = [];
      db.activityLogs = [];
      db.consentAuditLogs = [];
      db.revokedTokens = [];
      logActivity(
        'SYSTEM',
        'consent_reset',
        `Reset data uji coba pra-lapangan selesai (${removed.respondents} responden demo dihapus; cadangan ${safetyBackup.fileName} dibuat otomatis).`
      );
      saveDb();
      res.json({
        success: true,
        backup: safetyBackup,
        removed,
        recentBackups: getRecentSystemBackups(),
      });
    } catch {
      res.status(500).json({ error: 'Gagal membersihkan data uji coba.' });
    }
  });

  router.get('/system/backup/download', (_req, res) => {
    const db = getDb();
    const todayStr = getJakartaDateString(new Date());
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="TENSI_CARE_Backup_${todayStr}.json"`
    );
    res.send(JSON.stringify(db, null, 2));
  });

  // Excel Export (.xlsx)
  router.get('/export/excel', async (_req, res) => {
    try {
      const db = getDb();
      const workbook = await buildResearchWorkbook(db);
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="TENSI_CARE_Laporan_Penelitian.xlsx"'
      );
      await workbook.xlsx.write(res);
      res.end();
    } catch {
      res.status(500).json({ error: 'Gagal membuat laporan Excel.' });
    }
  });

  return router;
}
