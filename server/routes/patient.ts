import fs from 'fs';
import crypto from 'crypto';
import { Router } from 'express';
import { requireConsentedPatient, type AuthedRequest } from '../auth.ts';
import { getBooksStorageDir, getDb, logActivity, sanitizeRespondentForClient, saveDb } from '../repositories/store.ts';
import { createDefaultResearchSettings } from '../seed.ts';
import { ensureSafeBookPath } from '../services/bookParser.ts';
import { computeScheduleAdherencePct, getJakartaDateString } from '../services/analytics.ts';
import { redactPII } from '../security/pii.ts';
import {
  bpLogCreateSchema,
  guestTrackerSyncSchema,
  medicationScheduleCreateSchema,
  medicationScheduleUpdateSchema,
  quizSubmitSchema,
} from '../validators/schemas.ts';

function resolveActiveRespondent(req: AuthedRequest) {
  const db = getDb();
  if (req.auth?.role !== 'respondent') return null;
  return (
    db.respondents.find((r) => r.code.toUpperCase() === req.auth?.subject.toUpperCase()) || null
  );
}

function classifyBloodPressure(systolic: number, diastolic: number): {
  classification: string;
  isAlert: boolean;
} {
  if (systolic >= 180 || diastolic >= 120) {
    return { classification: 'Krisis Hipertensi (Darurat Medis)', isAlert: true };
  }
  if (systolic < 90 || diastolic < 60) {
    return { classification: 'Hipotensi (Tekanan Darah Rendah)', isAlert: true };
  }
  if (systolic >= 160 || diastolic >= 100) {
    return { classification: 'Hipertensi Derajat 2–3', isAlert: false };
  }
  if (systolic >= 140 || diastolic >= 90) {
    return { classification: 'Hipertensi Derajat 1', isAlert: false };
  }
  if (systolic >= 130 || diastolic >= 85) {
    return { classification: 'Normal-Tinggi', isAlert: false };
  }
  if (systolic >= 120 || diastolic >= 80) {
    return { classification: 'Normal', isAlert: false };
  }
  return { classification: 'Optimal', isAlert: false };
}

export function createPatientRouter(): Router {
  const router = Router();

  // Read-only public editorial homepage content & guest educational catalog (does not bypass research gates for tracking/chat)
  router.get('/public/research-info', (_req, res) => {
    const db = getDb();
    res.json({
      researchSettings: db.researchSettings || createDefaultResearchSettings(),
    });
  });

  router.get('/public/home', (_req, res) => {
    const db = getDb();
    const articles = [...(db.healthArticles || [])]
      .filter((a) => a.published)
      .sort((a, b) => a.order - b.order);
    const dailyTips = [...(db.dailyTips || [])]
      .filter((t) => t.active)
      .sort((a, b) => a.order - b.order);
    res.json({ articles, dailyTips });
  });

  router.get('/public/education', (_req, res) => {
    const db = getDb();
    const validatedModules = db.educationModules
      .filter((m) => m.validated)
      .sort((a, b) => a.order - b.order);
    res.json({ modules: validatedModules });
  });

  router.get('/public/medications', (_req, res) => {
    const db = getDb();
    const validatedMeds = db.medications.filter((m) => m.validated);
    res.json({ medications: validatedMeds });
  });

  router.get('/public/books', (_req, res) => {
    const db = getDb();
    const books = (db.referenceBooks || [])
      .filter((b) => b.showAsReference || b.usedAsModuleBasis)
      .map((b) => ({
        id: b.id,
        title: b.title,
        authorOrPublisher: b.authorOrPublisher,
        year: b.year,
        category: b.category,
        description: b.description,
        fileName: b.fileName,
        mimeType: b.mimeType,
        fileSizeBytes: b.fileSizeBytes,
        pageCount: b.pageCount,
        chunkCount: b.chunks.length,
        activeForAi: b.activeForAi,
        showAsReference: b.showAsReference,
        usedAsModuleBasis: Boolean(b.usedAsModuleBasis),
        validationStatus: b.validationStatus,
        uploadedAt: b.uploadedAt,
      }));
    res.json({ books });
  });

  router.get('/public/books/:id/sections', (req, res) => {
    const db = getDb();
    const book = (db.referenceBooks || []).find(
      (b) => b.id === req.params.id && (b.showAsReference || b.usedAsModuleBasis)
    );
    if (!book) {
      res.status(404).json({ error: 'Buku acuan tidak ditemukan.' });
      return;
    }
    res.json({
      book: {
        id: book.id,
        title: book.title,
        authorOrPublisher: book.authorOrPublisher,
        year: book.year,
        category: book.category,
        description: book.description,
        pageCount: book.pageCount,
        chunks: (book.chunks || []).slice(0, 60),
      },
    });
  });

  router.get('/public/books/:id/download', (req, res) => {
    const db = getDb();
    const book = (db.referenceBooks || []).find(
      (b) => b.id === req.params.id && (b.showAsReference || b.usedAsModuleBasis)
    );
    if (!book) {
      res.status(404).json({ error: 'Buku acuan tidak ditemukan.' });
      return;
    }
    try {
      const filePath = ensureSafeBookPath(getBooksStorageDir(), book.storedFileName);
      if (!fs.existsSync(filePath)) {
        res.status(404).json({ error: 'Berkas buku acuan tidak ditemukan.' });
        return;
      }
      const disposition = req.query.download === '1' ? 'attachment' : 'inline';
      const safeName = book.fileName.replace(/["\r\n]/g, '_');
      res.setHeader('Content-Type', book.mimeType || 'application/pdf');
      res.setHeader('Content-Disposition', `${disposition}; filename="${safeName}"`);
      res.sendFile(filePath);
    } catch {
      res.status(400).json({ error: 'Berkas tidak dapat diakses.' });
    }
  });

  router.get('/education', requireConsentedPatient, (req: AuthedRequest, res) => {
    const db = getDb();
    const validatedModules = db.educationModules
      .filter((m) => m.validated)
      .sort((a, b) => a.order - b.order);

    let completedModules: string[] = [];
    let moduleQuizScores: Record<
      string,
      { score: number; total: number; passed: boolean; answeredAt: string }
    > = {};
    const resp = resolveActiveRespondent(req);
    if (resp) {
      completedModules = resp.completedModules || [];
      moduleQuizScores = resp.moduleQuizScores || {};
      const moduleId =
        typeof req.query.trackId === 'string'
          ? req.query.trackId
          : req.query.autoTrack === '1' && validatedModules[0]
            ? validatedModules[0].id
            : null;

      if (moduleId) {
        const mod = validatedModules.find((m) => m.id === moduleId);
        if (mod) {
          resp.lastActiveAt = new Date().toISOString();
          logActivity(resp.code, 'education_view', `Membaca modul: ${mod.title}`, resp.id);
        }
      }
    }

    res.json({ modules: validatedModules, completedModules, moduleQuizScores });
  });

  router.post('/education/:id/track', requireConsentedPatient, (req: AuthedRequest, res) => {
    const db = getDb();
    const mod = db.educationModules.find((m) => m.id === req.params.id && m.validated);
    if (!mod) {
      res.status(404).json({ error: 'Modul tidak ditemukan.' });
      return;
    }
    const resp = resolveActiveRespondent(req);
    if (resp) {
      resp.lastActiveAt = new Date().toISOString();
      logActivity(resp.code, 'education_view', `Membaca modul: ${mod.title}`, resp.id);
    }
    res.json({ ok: true });
  });

  router.post('/education/:id/complete', requireConsentedPatient, (req: AuthedRequest, res) => {
    const db = getDb();
    const mod = db.educationModules.find((m) => m.id === req.params.id && m.validated);
    if (!mod) {
      res.status(404).json({ error: 'Modul tidak ditemukan.' });
      return;
    }

    let completedModules: string[] = [];
    const resp = resolveActiveRespondent(req);
    if (resp) {
      if (!Array.isArray(resp.completedModules)) {
        resp.completedModules = [];
      }
      if (!resp.completedModules.includes(mod.id)) {
        resp.completedModules.push(mod.id);
        logActivity(
          resp.code,
          'education_complete',
          `Menyelesaikan modul edukasi: ${mod.title}`,
          resp.id
        );
      }
      resp.lastActiveAt = new Date().toISOString();
      saveDb();
      completedModules = resp.completedModules;
    }

    res.json({ ok: true, completedModules });
  });

  router.post('/education/:id/quiz', requireConsentedPatient, (req: AuthedRequest, res) => {
    const db = getDb();
    const mod = db.educationModules.find((m) => m.id === req.params.id && m.validated);
    if (!mod || !Array.isArray(mod.quizQuestions) || mod.quizQuestions.length === 0) {
      res.status(404).json({ error: 'Kuis untuk modul ini belum tersedia.' });
      return;
    }

    const parsed = quizSubmitSchema.safeParse(req.body);
    if (!parsed.success || parsed.data.answers.length !== mod.quizQuestions.length) {
      res.status(400).json({ error: 'Jawab seluruh pertanyaan kuis terlebih dahulu.' });
      return;
    }

    let correctCount = 0;
    const results = mod.quizQuestions.map((q, idx) => {
      const selectedIndex = parsed.data.answers[idx];
      const isCorrect = selectedIndex === q.correctIndex;
      if (isCorrect) correctCount += 1;
      return {
        questionId: q.id,
        selectedIndex,
        correctIndex: q.correctIndex,
        isCorrect,
        explanation: q.explanation,
      };
    });

    const total = mod.quizQuestions.length;
    const passed = correctCount / total >= 0.5;
    const resp = resolveActiveRespondent(req);
    let completedModules = resp?.completedModules || [];
    let moduleQuizScores = resp?.moduleQuizScores || {};

    if (resp) {
      if (!resp.moduleQuizScores) resp.moduleQuizScores = {};
      resp.moduleQuizScores[mod.id] = {
        score: correctCount,
        total,
        passed,
        answeredAt: new Date().toISOString(),
      };
      if (passed) {
        if (!Array.isArray(resp.completedModules)) resp.completedModules = [];
        if (!resp.completedModules.includes(mod.id)) {
          resp.completedModules.push(mod.id);
        }
      }
      resp.lastActiveAt = new Date().toISOString();
      logActivity(
        resp.code,
        'quiz_submit',
        `Mengikuti kuis modul "${mod.title}" (skor ${correctCount}/${total})`,
        resp.id
      );
      saveDb();
      completedModules = resp.completedModules || [];
      moduleQuizScores = resp.moduleQuizScores;
    }

    res.json({
      score: correctCount,
      total,
      passed,
      results,
      completedModules,
      moduleQuizScores,
    });
  });

  router.get('/medications', requireConsentedPatient, (_req, res) => {
    const db = getDb();
    const validatedMeds = db.medications.filter((m) => m.validated);
    res.json({ medications: validatedMeds });
  });

  router.post('/medications/:id/track', requireConsentedPatient, (req: AuthedRequest, res) => {
    const db = getDb();
    const med = db.medications.find((m) => m.id === req.params.id && m.validated);
    if (!med) {
      res.status(404).json({ error: 'Monografi obat tidak ditemukan.' });
      return;
    }
    const resp = resolveActiveRespondent(req);
    if (resp) {
      resp.lastActiveAt = new Date().toISOString();
      logActivity(resp.code, 'medication_view', `Melihat monografi obat: ${med.name}`, resp.id);
    }
    res.json({ ok: true });
  });

  // Personal HBPM Blood Pressure Logbook & Medication Alarm Schedules
  router.get('/tracker', requireConsentedPatient, (req: AuthedRequest, res) => {
    const db = getDb();
    const respondentCode = req.auth?.role === 'respondent' ? req.auth.subject : 'ADMIN-TEST';
    const bpLogs = (db.bloodPressureLogs || [])
      .filter((l) => l.respondentCode.toUpperCase() === respondentCode.toUpperCase())
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 60);

    const schedules = (db.medicationSchedules || [])
      .filter((s) => s.respondentCode.toUpperCase() === respondentCode.toUpperCase())
      .sort((a, b) => a.timeOfDay.localeCompare(b.timeOfDay));

    const todayDate = getJakartaDateString(new Date());
    res.json({
      todayDate,
      bpLogs,
      schedules,
      adherenceSummary: {
        adherence7dPct: computeScheduleAdherencePct(schedules, todayDate, 7),
        adherence30dPct: computeScheduleAdherencePct(schedules, todayDate, 30),
      },
    });
  });

  router.post('/tracker/bp', requireConsentedPatient, (req: AuthedRequest, res) => {
    const parsed = bpLogCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Angka tensi tidak valid.' });
      return;
    }
    if (parsed.data.diastolic >= parsed.data.systolic) {
      res.status(400).json({ error: 'Angka sistolik (atas) harus lebih tinggi dari diastolik (bawah).' });
      return;
    }

    const db = getDb();
    if (!Array.isArray(db.bloodPressureLogs)) db.bloodPressureLogs = [];
    const respondentCode = req.auth?.role === 'respondent' ? req.auth.subject : 'ADMIN-TEST';
    const resp = resolveActiveRespondent(req);

    const { classification, isAlert } = classifyBloodPressure(
      parsed.data.systolic,
      parsed.data.diastolic
    );
    const pulseAlert = parsed.data.pulse !== null && parsed.data.pulse < 50;
    const finalAlert = isAlert || pulseAlert;

    const record = {
      id: `bp-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      respondentId: resp?.id || null,
      respondentCode,
      systolic: parsed.data.systolic,
      diastolic: parsed.data.diastolic,
      pulse: parsed.data.pulse ?? null,
      period: parsed.data.period,
      notes: parsed.data.notes,
      classification: pulseAlert ? `${classification} · Nadi Lambat (${parsed.data.pulse} bpm)` : classification,
      isAlert: finalAlert,
      createdAt: new Date().toISOString(),
    };

    db.bloodPressureLogs.unshift(record);
    if (resp) resp.lastActiveAt = new Date().toISOString();
    logActivity(
      respondentCode,
      'bp_log',
      `Mencatat tensi ${record.systolic}/${record.diastolic} mmHg (${record.classification})`,
      resp?.id || null
    );
    saveDb();

    res.status(201).json({ log: record });
  });

  router.delete('/tracker/bp/:id', requireConsentedPatient, (req: AuthedRequest, res) => {
    const db = getDb();
    const respondentCode = req.auth?.role === 'respondent' ? req.auth.subject : 'ADMIN-TEST';
    const before = (db.bloodPressureLogs || []).length;
    db.bloodPressureLogs = (db.bloodPressureLogs || []).filter(
      (l) =>
        !(l.id === req.params.id && l.respondentCode.toUpperCase() === respondentCode.toUpperCase())
    );
    if (db.bloodPressureLogs.length === before) {
      res.status(404).json({ error: 'Catatan tensi tidak ditemukan.' });
      return;
    }
    saveDb();
    res.json({ ok: true });
  });

  router.post('/tracker/schedules', requireConsentedPatient, (req: AuthedRequest, res) => {
    const parsed = medicationScheduleCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Jadwal obat tidak valid.' });
      return;
    }

    const db = getDb();
    if (!Array.isArray(db.medicationSchedules)) db.medicationSchedules = [];
    const respondentCode = req.auth?.role === 'respondent' ? req.auth.subject : 'ADMIN-TEST';
    const resp = resolveActiveRespondent(req);

    const schedule = {
      id: `sched-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      respondentId: resp?.id || null,
      respondentCode,
      drugName: parsed.data.drugName,
      doseLabel: parsed.data.doseLabel,
      timeOfDay: parsed.data.timeOfDay,
      mealRule: parsed.data.mealRule,
      soundId: parsed.data.soundId,
      enabled: parsed.data.enabled,
      lastTakenDate: null,
      takenHistoryDates: [],
      createdAt: new Date().toISOString(),
    };

    db.medicationSchedules.push(schedule);
    if (resp) resp.lastActiveAt = new Date().toISOString();
    saveDb();

    res.status(201).json({ schedule });
  });

  router.patch('/tracker/schedules/:id', requireConsentedPatient, (req: AuthedRequest, res) => {
    const parsed = medicationScheduleUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Pembaruan jadwal tidak valid.' });
      return;
    }

    const db = getDb();
    const respondentCode = req.auth?.role === 'respondent' ? req.auth.subject : 'ADMIN-TEST';
    const schedule = (db.medicationSchedules || []).find(
      (s) => s.id === req.params.id && s.respondentCode.toUpperCase() === respondentCode.toUpperCase()
    );
    if (!schedule) {
      res.status(404).json({ error: 'Jadwal obat tidak ditemukan.' });
      return;
    }

    const resp = resolveActiveRespondent(req);
    if (parsed.data.drugName !== undefined) schedule.drugName = parsed.data.drugName;
    if (parsed.data.doseLabel !== undefined) schedule.doseLabel = parsed.data.doseLabel;
    if (parsed.data.timeOfDay !== undefined) schedule.timeOfDay = parsed.data.timeOfDay;
    if (parsed.data.mealRule !== undefined) schedule.mealRule = parsed.data.mealRule;
    if (parsed.data.soundId !== undefined) schedule.soundId = parsed.data.soundId;
    if (parsed.data.enabled !== undefined) schedule.enabled = parsed.data.enabled;

    const todayStr = getJakartaDateString(new Date());
    if (parsed.data.markTakenToday === true) {
      schedule.lastTakenDate = todayStr;
      if (!Array.isArray(schedule.takenHistoryDates)) schedule.takenHistoryDates = [];
      if (!schedule.takenHistoryDates.includes(todayStr)) {
        schedule.takenHistoryDates.push(todayStr);
      }
      logActivity(
        respondentCode,
        'medication_taken',
        `Menandai minum obat: ${schedule.drugName} (${schedule.doseLabel}) pukul ${schedule.timeOfDay}`,
        resp?.id || null
      );
    } else if (parsed.data.markTakenToday === false) {
      schedule.lastTakenDate = null;
      if (Array.isArray(schedule.takenHistoryDates)) {
        schedule.takenHistoryDates = schedule.takenHistoryDates.filter((d) => d !== todayStr);
      }
    }

    if (resp) resp.lastActiveAt = new Date().toISOString();
    saveDb();

    res.json({ schedule, todayDate: todayStr });
  });

  router.delete('/tracker/schedules/:id', requireConsentedPatient, (req: AuthedRequest, res) => {
    const db = getDb();
    const respondentCode = req.auth?.role === 'respondent' ? req.auth.subject : 'ADMIN-TEST';
    const before = (db.medicationSchedules || []).length;
    db.medicationSchedules = (db.medicationSchedules || []).filter(
      (s) =>
        !(s.id === req.params.id && s.respondentCode.toUpperCase() === respondentCode.toUpperCase())
    );
    if (db.medicationSchedules.length === before) {
      res.status(404).json({ error: 'Jadwal obat tidak ditemukan.' });
      return;
    }
    saveDb();
    res.json({ ok: true });
  });

  // Restore locally cached medication schedules cleanly when server has none after ephemeral restart
  router.post('/tracker/schedules/restore', requireConsentedPatient, (req: AuthedRequest, res) => {
    const items = Array.isArray(req.body?.schedules) ? req.body.schedules : [];
    const db = getDb();
    if (!Array.isArray(db.medicationSchedules)) db.medicationSchedules = [];
    const respondentCode = req.auth?.role === 'respondent' ? req.auth.subject : 'ADMIN-TEST';
    const resp = resolveActiveRespondent(req);

    const existing = db.medicationSchedules.filter(
      (s) => s.respondentCode.toUpperCase() === respondentCode.toUpperCase()
    );
    let restoredCount = 0;

    for (const raw of items.slice(0, 12)) {
      const parsed = medicationScheduleCreateSchema.safeParse(raw);
      if (!parsed.success) continue;
      const duplicate = existing.some(
        (e) =>
          e.drugName.toLowerCase() === parsed.data.drugName.toLowerCase() &&
          e.timeOfDay === parsed.data.timeOfDay
      );
      if (duplicate) continue;

      const schedule = {
        id: `sched-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
        respondentId: resp?.id || null,
        respondentCode,
        drugName: parsed.data.drugName,
        doseLabel: parsed.data.doseLabel,
        timeOfDay: parsed.data.timeOfDay,
        mealRule: parsed.data.mealRule,
        soundId: parsed.data.soundId,
        enabled: parsed.data.enabled,
        lastTakenDate: null,
        takenHistoryDates: [],
        createdAt: new Date().toISOString(),
      };
      db.medicationSchedules.push(schedule);
      existing.push(schedule);
      restoredCount += 1;
    }

    if (restoredCount > 0) {
      saveDb();
    }
    res.json({ restoredCount });
  });

  // Sync Guest Mode BP logs and medication schedules after respondent login & consent
  router.post('/tracker/sync-guest', requireConsentedPatient, (req: AuthedRequest, res) => {
    const parsed = guestTrackerSyncSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Data sinkronisasi tidak valid.' });
      return;
    }

    const db = getDb();
    if (!Array.isArray(db.bloodPressureLogs)) db.bloodPressureLogs = [];
    if (!Array.isArray(db.medicationSchedules)) db.medicationSchedules = [];

    const respondentCode = req.auth?.role === 'respondent' ? req.auth.subject : 'ADMIN-TEST';
    const resp = resolveActiveRespondent(req);

    const existingLogs = db.bloodPressureLogs.filter(
      (l) => l.respondentCode.toUpperCase() === respondentCode.toUpperCase()
    );
    const existingSchedules = db.medicationSchedules.filter(
      (s) => s.respondentCode.toUpperCase() === respondentCode.toUpperCase()
    );

    let importedBpCount = 0;
    let importedScheduleCount = 0;

    for (const item of parsed.data.bpLogs) {
      if (item.diastolic >= item.systolic) continue;
      const itemTime =
        item.createdAt && !Number.isNaN(Date.parse(item.createdAt))
          ? new Date(item.createdAt).toISOString()
          : new Date().toISOString();

      const dup = existingLogs.some(
        (e) =>
          e.systolic === item.systolic &&
          e.diastolic === item.diastolic &&
          e.createdAt.slice(0, 16) === itemTime.slice(0, 16)
      );
      if (dup) continue;

      const { classification, isAlert } = classifyBloodPressure(item.systolic, item.diastolic);
      const pulseAlert = item.pulse !== null && item.pulse < 50;
      const record = {
        id: `bp-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
        respondentId: resp?.id || null,
        respondentCode,
        systolic: item.systolic,
        diastolic: item.diastolic,
        pulse: item.pulse ?? null,
        period: item.period,
        notes: item.notes,
        classification: pulseAlert
          ? `${classification} · Nadi Lambat (${item.pulse} bpm)`
          : classification,
        isAlert: isAlert || pulseAlert,
        createdAt: itemTime,
      };
      db.bloodPressureLogs.unshift(record);
      existingLogs.push(record);
      importedBpCount += 1;
    }

    for (const sched of parsed.data.schedules) {
      const dup = existingSchedules.some(
        (e) =>
          e.drugName.toLowerCase() === sched.drugName.toLowerCase() &&
          e.timeOfDay === sched.timeOfDay
      );
      if (dup) continue;

      const schedule = {
        id: `sched-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
        respondentId: resp?.id || null,
        respondentCode,
        drugName: sched.drugName,
        doseLabel: sched.doseLabel,
        timeOfDay: sched.timeOfDay,
        mealRule: sched.mealRule,
        soundId: sched.soundId,
        enabled: sched.enabled,
        lastTakenDate: null,
        takenHistoryDates: [],
        createdAt: new Date().toISOString(),
      };
      db.medicationSchedules.push(schedule);
      existingSchedules.push(schedule);
      importedScheduleCount += 1;
    }

    if (importedBpCount > 0 || importedScheduleCount > 0) {
      if (resp) resp.lastActiveAt = new Date().toISOString();
      logActivity(
        respondentCode,
        'bp_log',
        `Sinkronisasi data mode tamu (${importedBpCount} catatan tensi, ${importedScheduleCount} jadwal obat)`,
        resp?.id || null
      );
      saveDb();
    }

    res.json({ importedBpCount, importedScheduleCount });
  });

  // Uploaded Reference Books ("Buku Acuan Resmi") visible to consented patients & Tanya AI
  router.get('/books', requireConsentedPatient, (_req, res) => {
    const db = getDb();
    const books = (db.referenceBooks || [])
      .filter((b) => b.showAsReference || b.activeForAi)
      .map((b) => ({
        id: b.id,
        title: b.title,
        authorOrPublisher: b.authorOrPublisher,
        year: b.year,
        category: b.category,
        description: b.description,
        fileName: b.fileName,
        mimeType: b.mimeType,
        fileSizeBytes: b.fileSizeBytes,
        pageCount: b.pageCount,
        chunkCount: b.chunks.length,
        activeForAi: b.activeForAi,
        showAsReference: b.showAsReference,
        usedAsModuleBasis: Boolean(b.usedAsModuleBasis),
        validationStatus: b.validationStatus,
        uploadedAt: b.uploadedAt,
      }));
    res.json({ books });
  });

  router.get('/books/:id/sections', requireConsentedPatient, (req, res) => {
    const db = getDb();
    const book = (db.referenceBooks || []).find(
      (b) => b.id === req.params.id && (b.showAsReference || b.usedAsModuleBasis || b.activeForAi)
    );
    if (!book) {
      res.status(404).json({ error: 'Buku acuan tidak ditemukan.' });
      return;
    }
    res.json({
      book: {
        id: book.id,
        title: book.title,
        authorOrPublisher: book.authorOrPublisher,
        year: book.year,
        category: book.category,
        description: book.description,
        pageCount: book.pageCount,
        chunks: (book.chunks || []).slice(0, 60),
      },
    });
  });

  router.get('/books/:id/download', requireConsentedPatient, (req, res) => {
    const db = getDb();
    const book = (db.referenceBooks || []).find(
      (b) => b.id === req.params.id && (b.showAsReference || b.usedAsModuleBasis || b.activeForAi)
    );
    if (!book) {
      res.status(404).json({ error: 'Buku acuan tidak ditemukan.' });
      return;
    }
    try {
      const filePath = ensureSafeBookPath(getBooksStorageDir(), book.storedFileName);
      if (!fs.existsSync(filePath)) {
        res.status(404).json({ error: 'Berkas buku acuan tidak ditemukan.' });
        return;
      }
      const disposition = req.query.download === '1' ? 'attachment' : 'inline';
      const safeName = book.fileName.replace(/["\r\n]/g, '_');
      res.setHeader('Content-Type', book.mimeType || 'application/pdf');
      res.setHeader('Content-Disposition', `${disposition}; filename="${safeName}"`);
      res.sendFile(filePath);
    } catch {
      res.status(400).json({ error: 'Berkas tidak dapat diakses.' });
    }
  });

  router.post('/patient/survey', requireConsentedPatient, (req: AuthedRequest, res) => {
    const resp = resolveActiveRespondent(req);
    if (!resp) {
      return res.status(404).json({ error: 'Responden tidak ditemukan.' });
    }
    const { rating, easeOfUse, contentRating, susAnswers, comments } = req.body || {};

    let validatedSusAnswers: number[] | undefined;
    let computedSusScore: number | undefined;
    let computedSusCategory: string | undefined;

    if (Array.isArray(susAnswers)) {
      if (susAnswers.length !== 10) {
        return res.status(400).json({ error: 'Harap jawab seluruh 10 pernyataan kuesioner SUS.' });
      }
      const cleaned = susAnswers.map((v) => Math.round(Number(v)));
      if (cleaned.some((v) => !Number.isFinite(v) || v < 1 || v > 5)) {
        return res.status(400).json({ error: 'Setiap pernyataan SUS harus bernilai antara 1 sampai 5.' });
      }
      validatedSusAnswers = cleaned;
      let total = 0;
      for (let i = 0; i < 10; i++) {
        total += i % 2 === 0 ? cleaned[i] - 1 : 5 - cleaned[i];
      }
      computedSusScore = Math.round(total * 2.5 * 10) / 10;
      computedSusCategory =
        computedSusScore >= 80.3
          ? 'Sangat Layak (Grade A)'
          : computedSusScore >= 68
            ? 'Layak / Praktis (Memenuhi ≥68)'
            : computedSusScore >= 51
              ? 'Perlu Perbaikan'
              : 'Kurang Layak';
    }

    const derivedRating =
      rating !== undefined && rating !== null && Number.isFinite(Number(rating))
        ? Math.round(Number(rating))
        : computedSusScore !== undefined
          ? Math.max(1, Math.min(5, Math.round(computedSusScore / 20)))
          : NaN;
    const derivedEase =
      easeOfUse !== undefined && easeOfUse !== null && Number.isFinite(Number(easeOfUse))
        ? Math.round(Number(easeOfUse))
        : validatedSusAnswers
          ? validatedSusAnswers[2]
          : derivedRating;
    const derivedContent =
      contentRating !== undefined && contentRating !== null && Number.isFinite(Number(contentRating))
        ? Math.round(Number(contentRating))
        : validatedSusAnswers
          ? validatedSusAnswers[4]
          : derivedRating;

    if (
      !Number.isFinite(derivedRating) ||
      derivedRating < 1 ||
      derivedRating > 5 ||
      !Number.isFinite(derivedEase) ||
      derivedEase < 1 ||
      derivedEase > 5 ||
      !Number.isFinite(derivedContent) ||
      derivedContent < 1 ||
      derivedContent > 5
    ) {
      return res.status(400).json({ error: 'Nilai rating harus berada di antara 1 sampai 5.' });
    }

    const rawComments = typeof comments === 'string' ? comments.trim().slice(0, 1000) : '';
    const safeComments = rawComments ? redactPII(rawComments).redactedText : '';

    resp.satisfactionSurvey = {
      rating: derivedRating,
      easeOfUse: derivedEase,
      contentRating: derivedContent,
      ...(validatedSusAnswers ? { susAnswers: validatedSusAnswers } : {}),
      ...(computedSusScore !== undefined ? { susScore: computedSusScore } : {}),
      ...(computedSusCategory ? { susCategory: computedSusCategory } : {}),
      comments: safeComments,
      submittedAt: new Date().toISOString(),
    };
    resp.lastActiveAt = new Date().toISOString();
    saveDb();
    logActivity(
      resp.code,
      'satisfaction_survey',
      computedSusScore !== undefined
        ? `Mengisi kuesioner SUS & kepuasan (SUS: ${computedSusScore}/100 - ${computedSusCategory}, Rating: ${derivedRating}/5)`
        : `Mengisi survei kepuasan (Rating: ${derivedRating}/5, Kemudahan: ${derivedEase}/5, Materi: ${derivedContent}/5)`
    );
    res.json({ success: true, survey: resp.satisfactionSurvey, respondent: sanitizeRespondentForClient(resp) });
  });

  return router;
}
