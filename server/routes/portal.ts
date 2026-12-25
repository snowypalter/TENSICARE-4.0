import crypto from 'crypto';
import { Router } from 'express';
import {
  extractAuthToken,
  hashPassword,
  isCookieCsrfSafe,
  requireAdminAuth,
  verifyToken,
  type AuthedRequest,
} from '../auth.ts';
import { getDb, sanitizeRespondentForClient, saveDb } from '../repositories/store.ts';
import {
  computeQuestionnaireScore,
  DEMO_ADMIN_NAME,
} from '../data/portalSeed.ts';
import {
  computeAdminDashboardMetrics,
  generateAdminAiInsight,
  generatePatientAiInsight,
} from '../services/aiInsights.ts';
import { sanitizeExcelCell } from '../security/excel.ts';
import type {
  AssignedMedication,
  DirectChatMessage,
  EducationVideo,
  EducationVideoCategory,
  QuestionnaireInstrument,
  QuestionnaireItem,
  QuestionnairePhase,
  QuestionnaireSubmission,
  Respondent,
} from '../../src/types.ts';

const ALLOWED_VIDEO_CATEGORIES: EducationVideoCategory[] = [
  'Dasar Hipertensi',
  'Kepatuhan Obat',
  'Pola Hidup',
  'Efek Samping',
  'Kegawatdaruratan',
];

function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function csvEscape(val: unknown): string {
  const safe = String(sanitizeExcelCell(val === null || val === undefined ? '' : String(val)));
  return `"${safe.replace(/"/g, '""')}"`;
}

function requireAnyPortalAuth(req: AuthedRequest, res: import('express').Response, next: import('express').NextFunction) {
  const { token, source } = extractAuthToken(req);
  if (source === 'cookie' && !isCookieCsrfSafe(req)) {
    res.status(403).json({ error: 'Permintaan lintas situs ditolak.' });
    return;
  }
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Silakan masuk terlebih dahulu.' });
    return;
  }
  const db = getDb();
  if (payload.role === 'admin') {
    const adminTv = db.adminAccount?.tokenVersion ?? db.adminAuth?.tokenVersion ?? 1;
    if (payload.tv !== adminTv) {
      res.status(401).json({ error: 'Sesi admin telah berakhir. Silakan masuk kembali.' });
      return;
    }
    req.auth = payload;
    next();
    return;
  }
  const resp = db.respondents.find((r) => r.code.toUpperCase() === payload.subject.toUpperCase());
  if (!resp || resp.status !== 'active' || (resp.tokenVersion ?? 1) !== payload.tv) {
    res.status(401).json({ error: 'Sesi pasien tidak aktif atau telah berakhir.' });
    return;
  }
  req.auth = payload;
  next();
}

function requirePatientOnlyAuth(req: AuthedRequest, res: import('express').Response, next: import('express').NextFunction) {
  requireAnyPortalAuth(req, res, () => {
    if (req.auth?.role !== 'respondent') {
      res.status(403).json({ error: 'Akses khusus akun pasien.' });
      return;
    }
    next();
  });
}

function findAuthRespondent(req: AuthedRequest): Respondent | null {
  if (req.auth?.role !== 'respondent') return null;
  const db = getDb();
  return (
    db.respondents.find((r) => r.code.toUpperCase() === (req.auth?.subject || '').toUpperCase()) || null
  );
}

export function createPortalRouter(): Router {
  const router = Router();

  // =========================================================================
  // 1. DASBOR AI (ADMIN & PASIEN)
  // =========================================================================
  router.get('/admin/dashboard-ai', requireAdminAuth, (_req, res) => {
    const db = getDb();
    const metrics = computeAdminDashboardMetrics(db);
    const insight = db.aiInsights?.admin || null;
    const unreadChatCount = (db.directMessages || []).filter(
      (m) => m.senderRole === 'patient' && !m.readByAdmin
    ).length;

    res.json({
      metrics,
      insight,
      unreadChatCount,
      totalVideos: (db.educationVideos || []).length,
      totalModules: db.educationModules.length,
    });
  });

  router.post('/admin/dashboard-ai/regenerate', requireAdminAuth, async (_req, res) => {
    try {
      const db = getDb();
      const insight = await generateAdminAiInsight(db);
      if (!db.aiInsights) db.aiInsights = {};
      db.aiInsights.admin = insight;
      saveDb();
      res.json({ insight });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal membuat Insight AI.';
      res.status(502).json({ error: msg });
    }
  });

  router.get('/patient/dashboard', requirePatientOnlyAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const me = findAuthRespondent(req);
    if (!me) {
      res.status(404).json({ error: 'Data pasien tidak ditemukan.' });
      return;
    }

    const mySubs = (db.questionnaireSubmissions || [])
      .filter((s) => s.respondentCode.toUpperCase() === me.code.toUpperCase())
      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));

    const latestMmas = mySubs.find((s) => s.instrument === 'mmas8') || null;
    const latestHkls = mySubs.find((s) => s.instrument === 'hkls') || null;
    const mySchedules = (db.medicationSchedules || []).filter(
      (s) => s.respondentCode.toUpperCase() === me.code.toUpperCase()
    );
    const unreadChatCount = (db.directMessages || []).filter(
      (m) =>
        m.respondentCode.toUpperCase() === me.code.toUpperCase() &&
        m.senderRole === 'admin' &&
        !m.readByPatient
    ).length;

    const totalValidatedModules = db.educationModules.filter((m) => m.validated).length;
    const completedModulesCount = (me.completedModules || []).length;

    res.json({
      patient: sanitizeRespondentForClient(me),
      latestMmas,
      latestHkls,
      submissionHistory: mySubs,
      assignedMedications: me.assignedMedications || [],
      schedules: mySchedules,
      completedModulesCount,
      totalValidatedModules,
      unreadChatCount,
      insight: db.aiInsights?.[me.code.toUpperCase()] || null,
    });
  });

  router.post('/patient/dashboard/regenerate-insight', requirePatientOnlyAuth, async (req: AuthedRequest, res) => {
    try {
      const db = getDb();
      const me = findAuthRespondent(req);
      if (!me) {
        res.status(404).json({ error: 'Data pasien tidak ditemukan.' });
        return;
      }
      const insight = await generatePatientAiInsight(db, me);
      if (!db.aiInsights) db.aiInsights = {};
      db.aiInsights[me.code.toUpperCase()] = insight;
      saveDb();
      res.json({ insight });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal membuat saran AI.';
      res.status(502).json({ error: msg });
    }
  });

  // =========================================================================
  // 2. DATA PASIEN & MANAJEMEN PASIEN (DENGAN CEK KEPEMILIKAN KETAT)
  // =========================================================================
  // Strict access check: patient can ONLY fetch their own ID/code
  router.get('/patients/:idOrCode', requireAnyPortalAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const targetParam = String(req.params.idOrCode || '').trim();
    const target = db.respondents.find(
      (r) => r.id === targetParam || r.code.toUpperCase() === targetParam.toUpperCase()
    );
    if (!target) {
      res.status(404).json({ error: 'Data pasien tidak ditemukan.' });
      return;
    }

    if (req.auth?.role === 'respondent') {
      if (target.code.toUpperCase() !== req.auth.subject.toUpperCase()) {
        res.status(403).json({
          error: 'Akses ditolak. Pasien hanya diizinkan membuka data miliknya sendiri.',
        });
        return;
      }
    }

    res.json({ patient: sanitizeRespondentForClient(target) });
  });

  router.get('/patient/me', requirePatientOnlyAuth, (req: AuthedRequest, res) => {
    const me = findAuthRespondent(req);
    if (!me) {
      res.status(404).json({ error: 'Profil pasien tidak ditemukan.' });
      return;
    }
    res.json({ patient: sanitizeRespondentForClient(me) });
  });

  router.patch('/patient/me', requirePatientOnlyAuth, (req: AuthedRequest, res) => {
    const me = findAuthRespondent(req);
    if (!me) {
      res.status(404).json({ error: 'Profil pasien tidak ditemukan.' });
      return;
    }

    const body = req.body || {};
    if (typeof body.fullName === 'string' && body.fullName.trim()) {
      me.fullName = body.fullName.trim().slice(0, 120);
    }
    if (typeof body.phone === 'string') {
      me.phone = body.phone.trim().slice(0, 30);
    }
    if (body.age !== undefined && body.age !== '' && body.age !== null) {
      const ageNum = Number(body.age);
      if (Number.isFinite(ageNum) && ageNum >= 15 && ageNum <= 120) {
        me.age = Math.round(ageNum);
        me.ageGroup = me.age >= 60 ? 'Lansia' : me.age >= 40 ? 'Paruh Baya' : 'Dewasa Muda';
      }
    }
    if (body.gender === 'Laki-laki' || body.gender === 'Perempuan') {
      me.gender = body.gender;
    }
    if (typeof body.educationLevel === 'string') {
      me.educationLevel = body.educationLevel.trim().slice(0, 60);
    }
    if (typeof body.treatmentDuration === 'string') {
      me.treatmentDuration = body.treatmentDuration.trim().slice(0, 80);
    }
    if (body.lastSystolic !== undefined && body.lastSystolic !== '' && body.lastSystolic !== null) {
      const sys = Number(body.lastSystolic);
      if (Number.isFinite(sys) && sys >= 50 && sys <= 300) me.lastSystolic = Math.round(sys);
    }
    if (body.lastDiastolic !== undefined && body.lastDiastolic !== '' && body.lastDiastolic !== null) {
      const dia = Number(body.lastDiastolic);
      if (Number.isFinite(dia) && dia >= 30 && dia <= 200) me.lastDiastolic = Math.round(dia);
    }
    if (body.comorbidStatus === 'tanpa_komorbid' || body.comorbidStatus === 'dengan_komorbid') {
      me.comorbidStatus = body.comorbidStatus;
      if (body.comorbidStatus === 'tanpa_komorbid') {
        me.comorbidities = [];
      }
    }
    if (Array.isArray(body.comorbidities)) {
      const cleaned = body.comorbidities
        .map((c: unknown) => String(c).trim())
        .filter(Boolean)
        .slice(0, 15);
      me.comorbidities = cleaned;
      if (cleaned.length > 0) me.comorbidStatus = 'dengan_komorbid';
    }

    me.lastActiveAt = new Date().toISOString();
    saveDb();
    res.json({ patient: sanitizeRespondentForClient(me) });
  });

  router.get('/admin/patients', requireAdminAuth, (_req, res) => {
    const db = getDb();
    res.json({
      patients: db.respondents.map((r) => sanitizeRespondentForClient(r)),
    });
  });

  router.post('/admin/patients', requireAdminAuth, (req, res) => {
    const db = getDb();
    const b = req.body || {};
    const fullName = typeof b.fullName === 'string' ? b.fullName.trim().slice(0, 120) : '';
    if (fullName.length < 2) {
      res.status(400).json({ error: 'Nama pasien wajib diisi (minimal 2 karakter).' });
      return;
    }

    const rawCode =
      typeof b.code === 'string' && b.code.trim()
        ? b.code.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '')
        : `R-${String(db.respondents.length + 1).padStart(3, '0')}`;

    let finalCode = rawCode;
    let attempt = 1;
    while (db.respondents.some((r) => r.code.toUpperCase() === finalCode)) {
      attempt += 1;
      finalCode = `${rawCode}-${attempt}`;
    }

    const email =
      typeof b.email === 'string' && b.email.trim() ? b.email.trim().toLowerCase() : undefined;
    if (email && db.respondents.some((r) => r.email?.toLowerCase() === email)) {
      res.status(409).json({ error: 'Email tersebut sudah digunakan pasien lain.' });
      return;
    }

    let passwordSalt: string | undefined;
    let passwordHash: string | undefined;
    if (typeof b.password === 'string' && b.password.trim().length >= 6) {
      const hashed = hashPassword(b.password.trim());
      passwordSalt = hashed.salt;
      passwordHash = hashed.hash;
    }

    const ageVal = b.age !== undefined && b.age !== '' && b.age !== null ? Number(b.age) : null;
    const age = ageVal !== null && Number.isFinite(ageVal) ? Math.round(ageVal) : null;
    const ageGroup: Respondent['ageGroup'] =
      age !== null ? (age >= 60 ? 'Lansia' : age >= 40 ? 'Paruh Baya' : 'Dewasa Muda') : b.ageGroup || 'Paruh Baya';

    const newPatient: Respondent = {
      id: `resp-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      code: finalCode,
      label: fullName,
      fullName,
      email,
      passwordSalt,
      passwordHash,
      phone: typeof b.phone === 'string' ? b.phone.trim().slice(0, 30) : '',
      age,
      ageGroup,
      gender: b.gender === 'Laki-laki' ? 'Laki-laki' : 'Perempuan',
      educationLevel: typeof b.educationLevel === 'string' ? b.educationLevel.trim().slice(0, 60) : '',
      treatmentDuration: typeof b.treatmentDuration === 'string' ? b.treatmentDuration.trim().slice(0, 80) : '',
      lastSystolic:
        b.lastSystolic !== undefined && b.lastSystolic !== '' && b.lastSystolic !== null
          ? Number(b.lastSystolic)
          : null,
      lastDiastolic:
        b.lastDiastolic !== undefined && b.lastDiastolic !== '' && b.lastDiastolic !== null
          ? Number(b.lastDiastolic)
          : null,
      comorbidStatus:
        b.comorbidStatus === 'dengan_komorbid' ? 'dengan_komorbid' : 'tanpa_komorbid',
      comorbidities: Array.isArray(b.comorbidities)
        ? b.comorbidities.map((c: unknown) => String(c).trim()).filter(Boolean)
        : [],
      researchGroup: typeof b.researchGroup === 'string' && b.researchGroup.trim() ? b.researchGroup.trim() : 'Aplikasi',
      assignedMedications: Array.isArray(b.assignedMedications) ? b.assignedMedications : [],
      status: b.status === 'inactive' ? 'inactive' : 'active',
      consented: Boolean(b.consented),
      consentedAt: b.consented ? new Date().toISOString() : null,
      lastActiveAt: null,
      pretestScore: null,
      posttestScore: null,
      scoreNotes: '',
      completedModules: [],
      tokenVersion: 1,
      createdAt: new Date().toISOString(),
    };

    db.respondents.push(newPatient);
    saveDb();
    res.status(201).json({ patient: sanitizeRespondentForClient(newPatient) });
  });

  router.patch('/admin/patients/:id', requireAdminAuth, (req, res) => {
    const db = getDb();
    const target = db.respondents.find((r) => r.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Pasien tidak ditemukan.' });
      return;
    }

    const b = req.body || {};
    if (typeof b.fullName === 'string' && b.fullName.trim()) {
      const cleanName = b.fullName.trim().slice(0, 120);
      target.fullName = cleanName;
      target.label = cleanName;
    }
    if (typeof b.email === 'string') {
      const normalized = b.email.trim().toLowerCase();
      if (normalized && db.respondents.some((r) => r.id !== target.id && r.email?.toLowerCase() === normalized)) {
        res.status(409).json({ error: 'Email sudah digunakan pasien lain.' });
        return;
      }
      target.email = normalized || undefined;
    }
    if (typeof b.password === 'string' && b.password.trim().length >= 6) {
      const hashed = hashPassword(b.password.trim());
      target.passwordSalt = hashed.salt;
      target.passwordHash = hashed.hash;
    }
    if (typeof b.phone === 'string') target.phone = b.phone.trim().slice(0, 30);
    if (b.age !== undefined) {
      const ageNum = b.age === '' || b.age === null ? null : Number(b.age);
      target.age = ageNum !== null && Number.isFinite(ageNum) ? Math.round(ageNum) : null;
      if (target.age !== null) {
        target.ageGroup = target.age >= 60 ? 'Lansia' : target.age >= 40 ? 'Paruh Baya' : 'Dewasa Muda';
      }
    }
    if (b.gender === 'Laki-laki' || b.gender === 'Perempuan') target.gender = b.gender;
    if (typeof b.educationLevel === 'string') target.educationLevel = b.educationLevel.trim().slice(0, 60);
    if (typeof b.treatmentDuration === 'string') target.treatmentDuration = b.treatmentDuration.trim().slice(0, 80);
    if (b.lastSystolic !== undefined) {
      target.lastSystolic = b.lastSystolic === '' || b.lastSystolic === null ? null : Number(b.lastSystolic);
    }
    if (b.lastDiastolic !== undefined) {
      target.lastDiastolic = b.lastDiastolic === '' || b.lastDiastolic === null ? null : Number(b.lastDiastolic);
    }
    if (b.comorbidStatus === 'tanpa_komorbid' || b.comorbidStatus === 'dengan_komorbid') {
      target.comorbidStatus = b.comorbidStatus;
      if (b.comorbidStatus === 'tanpa_komorbid') target.comorbidities = [];
    }
    if (Array.isArray(b.comorbidities)) {
      target.comorbidities = b.comorbidities.map((c: unknown) => String(c).trim()).filter(Boolean);
    }
    if (typeof b.researchGroup === 'string' && b.researchGroup.trim()) {
      target.researchGroup = b.researchGroup.trim().slice(0, 60);
    }
    if (b.status === 'active' || b.status === 'inactive') {
      target.status = b.status;
      if (b.status === 'inactive') {
        target.tokenVersion = (target.tokenVersion ?? 1) + 1;
      }
    }
    if (typeof b.consented === 'boolean') {
      target.consented = b.consented;
      if (b.consented && !target.consentedAt) target.consentedAt = new Date().toISOString();
    }
    if (Array.isArray(b.assignedMedications)) {
      target.assignedMedications = b.assignedMedications as AssignedMedication[];
    }

    saveDb();
    res.json({ patient: sanitizeRespondentForClient(target) });
  });

  router.delete('/admin/patients/:id', requireAdminAuth, (req, res) => {
    const db = getDb();
    const idx = db.respondents.findIndex((r) => r.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Pasien tidak ditemukan.' });
      return;
    }
    db.respondents.splice(idx, 1);
    saveDb();
    res.json({ ok: true });
  });

  router.get('/admin/patients-export/csv', requireAdminAuth, (_req, res) => {
    const db = getDb();
    const subs = db.questionnaireSubmissions || [];
    const header = [
      'Kode',
      'Nama Pasien',
      'Email',
      'Kelompok Penelitian',
      'Usia',
      'Jenis Kelamin',
      'Riwayat Pendidikan',
      'Lama Pengobatan',
      'TD Terakhir',
      'Status Komorbid',
      'Daftar Komorbid',
      'Obat Dikonsumsi',
      'MMAS-8 Terakhir',
      'Kategori Kepatuhan',
      'HK-LS Terakhir',
      'Kategori Pengetahuan',
      'Status Akun',
    ];
    const rows = db.respondents.map((r) => {
      const latestMmas = subs
        .filter((s) => s.respondentCode === r.code && s.instrument === 'mmas8')
        .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0];
      const latestHkls = subs
        .filter((s) => s.respondentCode === r.code && s.instrument === 'hkls')
        .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0];

      return [
        r.code,
        r.fullName || r.label,
        r.email || '',
        r.researchGroup || 'Aplikasi',
        r.age ?? '',
        r.gender,
        r.educationLevel || '',
        r.treatmentDuration || '',
        r.lastSystolic && r.lastDiastolic ? `${r.lastSystolic}/${r.lastDiastolic}` : '',
        r.comorbidStatus === 'dengan_komorbid' ? 'Dengan Komorbid' : 'Tanpa Komorbid',
        (r.comorbidities || []).join('; '),
        (r.assignedMedications || []).map((m) => `${m.drugName} ${m.dose} (${m.category})`).join('; '),
        latestMmas ? latestMmas.score : '',
        latestMmas ? latestMmas.category : '',
        latestHkls ? latestHkls.score : '',
        latestHkls ? latestHkls.category : '',
        r.status === 'active' ? 'Aktif' : 'Nonaktif',
      ]
        .map(csvEscape)
        .join(',');
    });

    const csvContent = `\uFEFF${header.map(csvEscape).join(',')}\n${rows.join('\n')}`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="data-pasien-tensicare.csv"');
    res.send(csvContent);
  });

  // =========================================================================
  // 3. KEPATUHAN OBAT (MMAS-8) & PENGETAHUAN (HK-LS)
  // =========================================================================
  router.get('/questionnaires', requireAnyPortalAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const items = [...(db.questionnaireItems || [])].sort((a, b) => a.order - b.order);
    const allSubs = [...(db.questionnaireSubmissions || [])].sort((a, b) =>
      b.submittedAt.localeCompare(a.submittedAt)
    );

    if (req.auth?.role === 'respondent') {
      const meCode = req.auth.subject.toUpperCase();
      res.json({
        items,
        submissions: allSubs.filter((s) => s.respondentCode.toUpperCase() === meCode),
        patients: [],
        groupComparison: [],
      });
      return;
    }

    const metrics = computeAdminDashboardMetrics(db);
    res.json({
      items,
      submissions: allSubs,
      patients: db.respondents.map((r) => ({
        id: r.id,
        code: r.code,
        fullName: r.fullName || r.label,
        researchGroup: r.researchGroup || 'Aplikasi',
      })),
      groupComparison: metrics.groupComparison,
    });
  });

  router.post('/questionnaires/submit', requireAnyPortalAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const b = req.body || {};
    const instrument: QuestionnaireInstrument = b.instrument === 'hkls' ? 'hkls' : 'mmas8';
    const phase: QuestionnairePhase = b.phase === 'posttest' ? 'posttest' : 'pretest';
    const answers = b.answers && typeof b.answers === 'object' ? (b.answers as Record<string, number>) : {};

    let targetRespondent: Respondent | undefined;
    if (req.auth?.role === 'respondent') {
      targetRespondent = db.respondents.find(
        (r) => r.code.toUpperCase() === req.auth!.subject.toUpperCase()
      );
      if (b.respondentCode && String(b.respondentCode).toUpperCase() !== req.auth.subject.toUpperCase()) {
        res.status(403).json({ error: 'Pasien hanya dapat mengisi kuesioner untuk dirinya sendiri.' });
        return;
      }
    } else {
      const reqCode = typeof b.respondentCode === 'string' ? b.respondentCode.trim().toUpperCase() : '';
      targetRespondent = db.respondents.find((r) => r.code.toUpperCase() === reqCode);
    }

    if (!targetRespondent) {
      res.status(404).json({ error: 'Pasien tujuan tidak ditemukan.' });
      return;
    }

    const items = db.questionnaireItems || [];
    const { score, maxScore, category } = computeQuestionnaireScore(items, instrument, answers);

    const record: QuestionnaireSubmission = {
      id: `sub-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      respondentId: targetRespondent.id,
      respondentCode: targetRespondent.code,
      instrument,
      phase,
      answers,
      score,
      maxScore,
      category,
      submittedAt: new Date().toISOString(),
    };

    if (!Array.isArray(db.questionnaireSubmissions)) db.questionnaireSubmissions = [];
    db.questionnaireSubmissions.unshift(record);

    // Sync HK-LS score to Respondent pretestScore/posttestScore for compatibility with Research Analytics
    if (instrument === 'hkls') {
      if (phase === 'pretest') targetRespondent.pretestScore = score;
      else targetRespondent.posttestScore = score;
    }

    saveDb();
    res.status(201).json({ submission: record });
  });

  router.post('/admin/questionnaires/items', requireAdminAuth, (req, res) => {
    const db = getDb();
    const b = req.body || {};
    const instrument: QuestionnaireInstrument = b.instrument === 'hkls' ? 'hkls' : 'mmas8';
    const question = typeof b.question === 'string' ? b.question.trim() : '';
    if (question.length < 5) {
      res.status(400).json({ error: 'Pertanyaan minimal 5 karakter.' });
      return;
    }
    const options = Array.isArray(b.options)
      ? b.options.map((o: unknown) => String(o).trim()).filter(Boolean)
      : instrument === 'mmas8'
        ? ['Ya', 'Tidak']
        : ['Benar', 'Salah', 'Tidak tahu'];

    if (!Array.isArray(db.questionnaireItems)) db.questionnaireItems = [];
    const sameInstrument = db.questionnaireItems.filter((q) => q.instrument === instrument);
    const newItem: QuestionnaireItem = {
      id: `${instrument}-${Date.now()}`,
      instrument,
      order: sameInstrument.length + 1,
      question,
      type: options.length === 2 ? 'yesno' : 'choice',
      options,
      correctIndex: Math.max(0, Math.min(options.length - 1, Number(b.correctIndex) || 0)),
      isExample: false,
    };

    db.questionnaireItems.push(newItem);
    saveDb();
    res.status(201).json({ item: newItem });
  });

  router.patch('/admin/questionnaires/items/:id', requireAdminAuth, (req, res) => {
    const db = getDb();
    const item = (db.questionnaireItems || []).find((q) => q.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Pertanyaan tidak ditemukan.' });
      return;
    }
    const b = req.body || {};
    if (typeof b.question === 'string' && b.question.trim().length >= 5) {
      item.question = b.question.trim();
      item.isExample = false;
    }
    if (Array.isArray(b.options) && b.options.length >= 2) {
      item.options = b.options.map((o: unknown) => String(o).trim()).filter(Boolean);
    }
    if (b.correctIndex !== undefined) {
      item.correctIndex = Math.max(0, Math.min(item.options.length - 1, Number(b.correctIndex) || 0));
    }
    saveDb();
    res.json({ item });
  });

  router.delete('/admin/questionnaires/items/:id', requireAdminAuth, (req, res) => {
    const db = getDb();
    const list = db.questionnaireItems || [];
    const idx = list.findIndex((q) => q.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Pertanyaan tidak ditemukan.' });
      return;
    }
    list.splice(idx, 1);
    saveDb();
    res.json({ ok: true });
  });

  // =========================================================================
  // 4. OBAT SAYA (PASIEN HANYA MELIHAT MILIKNYA)
  // =========================================================================
  router.get('/patient/medications', requirePatientOnlyAuth, (req: AuthedRequest, res) => {
    const me = findAuthRespondent(req);
    if (!me) {
      res.status(404).json({ error: 'Pasien tidak ditemukan.' });
      return;
    }
    const db = getDb();
    res.json({
      assignedMedications: me.assignedMedications || [],
      catalog: db.medications.filter((m) => m.validated),
    });
  });

  // =========================================================================
  // 5. EDUKASI VIDEO, KONTEN & LAPORAN
  // =========================================================================
  router.get('/videos', requireAnyPortalAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const videos = [...(db.educationVideos || [])].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
    if (req.auth?.role === 'respondent') {
      const myCode = req.auth.subject.toUpperCase();
      res.json({
        videos: videos.map((v) => ({
          ...v,
          watchedByMe: (v.viewerCodes || []).some((c) => c.toUpperCase() === myCode),
          viewerCodes: undefined,
        })),
      });
      return;
    }
    res.json({ videos });
  });

  router.post('/videos/:id/watch', requireAnyPortalAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const video = (db.educationVideos || []).find((v) => v.id === req.params.id);
    if (!video) {
      res.status(404).json({ error: 'Video tidak ditemukan.' });
      return;
    }
    video.viewCount = (video.viewCount || 0) + 1;

    if (req.auth?.role === 'respondent') {
      const me = findAuthRespondent(req);
      if (me) {
        if (!Array.isArray(video.viewerCodes)) video.viewerCodes = [];
        if (!video.viewerCodes.includes(me.code)) {
          video.viewerCodes.push(me.code);
        }
        if (!Array.isArray(db.videoViewLogs)) db.videoViewLogs = [];
        db.videoViewLogs.unshift({
          id: `vlog-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
          videoId: video.id,
          videoTitle: video.title,
          respondentId: me.id,
          respondentCode: me.code,
          researchGroup: me.researchGroup || 'Aplikasi',
          watchedAt: new Date().toISOString(),
        });
      }
    }
    saveDb();
    res.json({ ok: true, viewCount: video.viewCount });
  });

  router.post('/admin/videos', requireAdminAuth, (req, res) => {
    const db = getDb();
    const b = req.body || {};
    const title = typeof b.title === 'string' ? b.title.trim() : '';
    const videoUrl = typeof b.videoUrl === 'string' ? b.videoUrl.trim() : '';
    if (title.length < 3) {
      res.status(400).json({ error: 'Judul video minimal 3 karakter.' });
      return;
    }
    if (!isSafeHttpUrl(videoUrl)) {
      res.status(400).json({ error: 'URL video harus diawali https:// atau http://' });
      return;
    }
    const category: EducationVideoCategory = ALLOWED_VIDEO_CATEGORIES.includes(b.category)
      ? b.category
      : 'Dasar Hipertensi';

    const newVideo: EducationVideo = {
      id: `vid-${Date.now()}`,
      title,
      description: typeof b.description === 'string' ? b.description.trim().slice(0, 600) : '',
      category,
      videoUrl,
      durationLabel: typeof b.durationLabel === 'string' ? b.durationLabel.trim().slice(0, 20) : '05:00',
      isExample: false,
      viewCount: 0,
      viewerCodes: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    if (!Array.isArray(db.educationVideos)) db.educationVideos = [];
    db.educationVideos.unshift(newVideo);
    saveDb();
    res.status(201).json({ video: newVideo });
  });

  router.patch('/admin/videos/:id', requireAdminAuth, (req, res) => {
    const db = getDb();
    const video = (db.educationVideos || []).find((v) => v.id === req.params.id);
    if (!video) {
      res.status(404).json({ error: 'Video tidak ditemukan.' });
      return;
    }
    const b = req.body || {};
    if (typeof b.title === 'string' && b.title.trim().length >= 3) video.title = b.title.trim();
    if (typeof b.description === 'string') video.description = b.description.trim().slice(0, 600);
    if (ALLOWED_VIDEO_CATEGORIES.includes(b.category)) video.category = b.category;
    if (typeof b.videoUrl === 'string' && isSafeHttpUrl(b.videoUrl.trim())) {
      video.videoUrl = b.videoUrl.trim();
    }
    if (typeof b.durationLabel === 'string') video.durationLabel = b.durationLabel.trim().slice(0, 20);
    video.updatedAt = new Date().toISOString();
    saveDb();
    res.json({ video });
  });

  router.delete('/admin/videos/:id', requireAdminAuth, (req, res) => {
    const db = getDb();
    const list = db.educationVideos || [];
    const idx = list.findIndex((v) => v.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Video tidak ditemukan.' });
      return;
    }
    list.splice(idx, 1);
    saveDb();
    res.json({ ok: true });
  });

  router.get('/admin/reports', requireAdminAuth, (req, res) => {
    const db = getDb();
    const startDate = typeof req.query.startDate === 'string' ? req.query.startDate : '';
    const endDate = typeof req.query.endDate === 'string' ? req.query.endDate : '';
    const groupFilter = typeof req.query.group === 'string' ? req.query.group : 'all';

    const matchesDate = (iso: string) => {
      const d = iso.slice(0, 10);
      if (startDate && d < startDate) return false;
      if (endDate && d > endDate) return false;
      return true;
    };

    const allowedCodes = new Set(
      db.respondents
        .filter((r) => groupFilter === 'all' || (r.researchGroup || 'Aplikasi') === groupFilter)
        .map((r) => r.code.toUpperCase())
    );

    const subs = (db.questionnaireSubmissions || []).filter(
      (s) => allowedCodes.has(s.respondentCode.toUpperCase()) && matchesDate(s.submittedAt)
    );
    const videoLogs = (db.videoViewLogs || []).filter(
      (v) => allowedCodes.has(v.respondentCode.toUpperCase()) && matchesDate(v.watchedAt)
    );

    const mmasVals = subs.filter((s) => s.instrument === 'mmas8').map((s) => s.score);
    const hklsVals = subs.filter((s) => s.instrument === 'hkls').map((s) => s.score);

    res.json({
      summary: {
        filteredPatientsCount: allowedCodes.size,
        totalSubmissions: subs.length,
        avgMmas:
          mmasVals.length > 0
            ? Math.round((mmasVals.reduce((a, b) => a + b, 0) / mmasVals.length) * 100) / 100
            : null,
        avgHkls:
          hklsVals.length > 0
            ? Math.round((hklsVals.reduce((a, b) => a + b, 0) / hklsVals.length) * 10) / 10
            : null,
        totalVideoViews: videoLogs.length,
      },
      submissions: subs.map((s) => {
        const p = db.respondents.find((r) => r.code === s.respondentCode);
        return {
          ...s,
          patientName: p?.fullName || p?.label || s.respondentCode,
          researchGroup: p?.researchGroup || 'Aplikasi',
        };
      }),
      videoLogs,
    });
  });

  // =========================================================================
  // 6. CHAT LANGSUNG PASIEN <-> APOTEKER / ADMIN
  // =========================================================================
  router.get('/chat/threads', requireAnyPortalAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const msgs = db.directMessages || [];

    if (req.auth?.role === 'respondent') {
      const me = findAuthRespondent(req);
      if (!me) {
        res.status(404).json({ error: 'Pasien tidak ditemukan.' });
        return;
      }
      const myMsgs = msgs
        .filter((m) => m.respondentCode.toUpperCase() === me.code.toUpperCase())
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      const unreadCount = myMsgs.filter((m) => m.senderRole === 'admin' && !m.readByPatient).length;

      res.json({
        threads: [
          {
            respondentId: me.id,
            respondentCode: me.code,
            name: db.adminAccount?.name || DEMO_ADMIN_NAME,
            subtitle: 'Apoteker / Admin Penelitian',
            unreadCount,
            lastMessage: myMsgs[myMsgs.length - 1] || null,
          },
        ],
      });
      return;
    }

    // Admin sees all patients as chat threads
    const threads = db.respondents.map((r) => {
      const rMsgs = msgs
        .filter((m) => m.respondentCode.toUpperCase() === r.code.toUpperCase())
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      const unreadCount = rMsgs.filter((m) => m.senderRole === 'patient' && !m.readByAdmin).length;
      return {
        respondentId: r.id,
        respondentCode: r.code,
        name: r.fullName || r.label,
        subtitle: `Kelompok ${r.researchGroup || 'Aplikasi'} · ${r.code}`,
        unreadCount,
        lastMessage: rMsgs[rMsgs.length - 1] || null,
      };
    });

    threads.sort((a, b) => {
      if (a.unreadCount !== b.unreadCount) return b.unreadCount - a.unreadCount;
      const tA = a.lastMessage?.createdAt || '';
      const tB = b.lastMessage?.createdAt || '';
      return tB.localeCompare(tA);
    });

    res.json({ threads });
  });

  router.get('/chat/messages/:respondentCode', requireAnyPortalAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const targetCode = String(req.params.respondentCode || '').trim().toUpperCase();

    if (req.auth?.role === 'respondent' && targetCode !== req.auth.subject.toUpperCase()) {
      res.status(403).json({
        error: 'Akses ditolak. Pasien hanya dapat membaca percakapan miliknya sendiri.',
      });
      return;
    }

    const msgs = (db.directMessages || [])
      .filter((m) => m.respondentCode.toUpperCase() === targetCode)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

    let changed = false;
    for (const m of msgs) {
      if (req.auth?.role === 'admin' && m.senderRole === 'patient' && !m.readByAdmin) {
        m.readByAdmin = true;
        changed = true;
      }
      if (req.auth?.role === 'respondent' && m.senderRole === 'admin' && !m.readByPatient) {
        m.readByPatient = true;
        changed = true;
      }
    }
    if (changed) saveDb();

    res.json({ messages: msgs });
  });

  router.post('/chat/messages/:respondentCode', requireAnyPortalAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const targetCode = String(req.params.respondentCode || '').trim().toUpperCase();
    const content = typeof req.body?.content === 'string' ? req.body.content.trim().slice(0, 1500) : '';
    if (!content) {
      res.status(400).json({ error: 'Pesan tidak boleh kosong.' });
      return;
    }

    if (req.auth?.role === 'respondent' && targetCode !== req.auth.subject.toUpperCase()) {
      res.status(403).json({ error: 'Pasien hanya dapat mengirim pesan pada percakapan sendiri.' });
      return;
    }

    const target = db.respondents.find((r) => r.code.toUpperCase() === targetCode);
    if (!target) {
      res.status(404).json({ error: 'Pasien tidak ditemukan.' });
      return;
    }

    const isAdmin = req.auth?.role === 'admin';
    const msg: DirectChatMessage = {
      id: `dm-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      respondentId: target.id,
      respondentCode: target.code,
      senderRole: isAdmin ? 'admin' : 'patient',
      senderName: isAdmin
        ? db.adminAccount?.name || DEMO_ADMIN_NAME
        : target.fullName || target.label,
      content,
      readByAdmin: isAdmin,
      readByPatient: !isAdmin,
      createdAt: new Date().toISOString(),
    };

    if (!Array.isArray(db.directMessages)) db.directMessages = [];
    db.directMessages.push(msg);
    saveDb();
    res.status(201).json({ message: msg });
  });

  return router;
}
