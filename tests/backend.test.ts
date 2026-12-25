import fs from 'fs';
import os from 'os';
import path from 'path';
import request from 'supertest';
import ExcelJS from 'exceljs';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../server/app.ts';
import { getDb, resetStoreCache, setDatabasePathForTest } from '../server/repositories/store.ts';
import { resetAllAdminLockoutsForTest } from '../server/security/rateLimit.ts';
import { redactPII } from '../server/security/pii.ts';
import { sanitizeExcelCell } from '../server/security/excel.ts';
import { computeDescriptiveStat, computeResearchAnalytics } from '../server/services/analytics.ts';
import { createSeedDatabase } from '../server/seed.ts';
import {
  buildAnonymizedPatientContext,
  buildGroundedSystemInstruction,
} from '../server/routes/chat.ts';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tensicare-test-'));
const testDbPath = path.join(tmpDir, 'tensicare-test-db.json');

describe('TENSI CARE Backend Security, Auth, Validation & Export Tests', () => {
  const app = createApp();

  beforeEach(() => {
    if (fs.existsSync(testDbPath)) {
      fs.unlinkSync(testDbPath);
    }
    setDatabasePathForTest(testDbPath);
    resetStoreCache();
    resetAllAdminLockoutsForTest();
  });

  afterAll(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('rejects invalid and inactive respondent codes and enforces consent gate + RBAC', async () => {
    const badRes = await request(app)
      .post('/api/auth/respondent/login')
      .send({ code: 'R-999' });
    expect(badRes.status).toBe(404);

    // Setup admin and deactivate R-006 to verify inactive respondent login rejection
    const adminSetup = await request(app)
      .post('/api/auth/admin/login')
      .send({ passcode: 'TRIOKANDATENSICARE' });
    expect(adminSetup.status).toBe(200);
    await request(app)
      .patch('/api/admin/respondents/resp-6')
      .set('Authorization', `Bearer ${adminSetup.body.token}`)
      .send({ status: 'inactive' });

    const inactiveRes = await request(app)
      .post('/api/auth/respondent/login')
      .send({ code: 'R-006' });
    expect(inactiveRes.status).toBe(403);

    // R-001 logs in (unconsented)
    const loginRes = await request(app)
      .post('/api/auth/respondent/login')
      .send({ code: 'R-001' });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.token).toBeTruthy();
    expect(loginRes.headers['set-cookie']).toBeDefined();

    const token = loginRes.body.token as string;

    // Unconsented patient blocked from education & medications & chat
    const eduBlocked = await request(app)
      .get('/api/education')
      .set('Authorization', `Bearer ${token}`);
    expect(eduBlocked.status).toBe(403);
    expect(eduBlocked.body.requiresConsent).toBe(true);

    // Respondent blocked from admin routes (RBAC)
    const adminBlocked = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${token}`);
    expect(adminBlocked.status).toBe(403);

    // Consent accepted
    const consentRes = await request(app)
      .post('/api/auth/respondent/consent')
      .set('Authorization', `Bearer ${token}`)
      .send({ agreed: true });
    expect(consentRes.status).toBe(200);
    expect(consentRes.body.respondent.consented).toBe(true);

    // Consented patient accesses education (autoTrack=1) & marks module complete
    const eduOk = await request(app)
      .get('/api/education?autoTrack=1')
      .set('Authorization', `Bearer ${token}`);
    expect(eduOk.status).toBe(200);
    expect(eduOk.body.modules.length).toBeGreaterThanOrEqual(6);

    const completeRes = await request(app)
      .post('/api/education/edu-1/complete')
      .set('Authorization', `Bearer ${token}`);
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.completedModules).toContain('edu-1');
  });

  it('supports HttpOnly cookie restoration and immediate token revocation on logout', async () => {
    const loginRes = await request(app)
      .post('/api/auth/respondent/login')
      .send({ code: 'R-003' });
    expect(loginRes.status).toBe(200);
    const cookieHeader = loginRes.headers['set-cookie']?.[0];
    expect(cookieHeader).toContain('tensicare_session=');
    expect(cookieHeader).toContain('HttpOnly');

    const sessionRes = await request(app)
      .get('/api/auth/session')
      .set('Cookie', cookieHeader);
    expect(sessionRes.status).toBe(200);
    expect(sessionRes.body.authenticated).toBe(true);
    expect(sessionRes.body.respondent.code).toBe('R-003');

    // Logout revokes token jti
    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${loginRes.body.token}`);
    expect(logoutRes.status).toBe(200);

    // Old Bearer token immediately rejected
    const afterLogout = await request(app)
      .get('/api/education')
      .set('Authorization', `Bearer ${loginRes.body.token}`);
    expect(afterLogout.status).toBe(401);
  });

  it('enforces admin setup, brute-force lockout, CRUD, re-validation revert, consent reset, and Zod bounds', async () => {
    // Setup admin is blocked once an admin account already exists
    const blockedSetup = await request(app)
      .post('/api/auth/admin/setup')
      .send({ passcode: 'SuperRahasia2026' });
    expect(blockedSetup.status).toBe(409);

    const setupRes = await request(app)
      .post('/api/auth/admin/login')
      .send({ passcode: 'TRIOKANDATENSICARE' });
    expect(setupRes.status).toBe(200);
    const adminToken = setupRes.body.token as string;

    // 5 failed attempts trigger lockout
    for (let i = 0; i < 4; i++) {
      const fail = await request(app)
        .post('/api/auth/admin/login')
        .send({ passcode: 'salah-terus' });
      expect(fail.status).toBe(401);
    }
    const fifthFail = await request(app)
      .post('/api/auth/admin/login')
      .send({ passcode: 'salah-terus' });
    expect(fifthFail.status).toBe(429);

    // Even valid password blocked during lockout window
    const lockedAttempt = await request(app)
      .post('/api/auth/admin/login')
      .send({ passcode: 'TRIOKANDATENSICARE' });
    expect(lockedAttempt.status).toBe(429);

    // Anonymous respondent creation + Zod rejection on out-of-range scores
    const createResp = await request(app)
      .post('/api/admin/respondents')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ generateAnonymousCode: true, label: 'Anon Test', ageGroup: 'Lansia', gender: 'Perempuan' });
    expect(createResp.status).toBe(201);
    expect(createResp.body.respondent.code).toMatch(/^TC-[A-Z0-9]{6}$/);

    const respId = createResp.body.respondent.id as string;
    const badScore = await request(app)
      .patch(`/api/admin/respondents/${respId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ pretestScore: 150 });
    expect(badScore.status).toBe(400);

    // Valid score update
    const goodScore = await request(app)
      .patch(`/api/admin/respondents/${respId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ pretestScore: 50, posttestScore: 80 });
    expect(goodScore.status).toBe(200);

    // Reset consent revokes existing respondent token
    const r3Login = await request(app)
      .post('/api/auth/respondent/login')
      .send({ code: 'R-003' });
    const r3Token = r3Login.body.token as string;

    const r3List = await request(app)
      .get('/api/admin/respondents')
      .set('Authorization', `Bearer ${adminToken}`);
    const r3Obj = r3List.body.respondents.find((r: { code: string }) => r.code === 'R-003');

    const resetRes = await request(app)
      .patch(`/api/admin/respondents/${r3Obj.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ resetConsent: true, resetReason: 'Uji reset izin' });
    expect(resetRes.status).toBe(200);
    expect(resetRes.body.respondent.consented).toBe(false);

    const r3AfterReset = await request(app)
      .get('/api/education')
      .set('Authorization', `Bearer ${r3Token}`);
    expect(r3AfterReset.status).toBe(401);

    // Editing validated education module automatically reverts validated -> false
    const eduPatch = await request(app)
      .patch('/api/admin/education/edu-1')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ summary: 'Ringkasan diperbarui untuk verifikasi gerbang validasi klinis.' });
    expect(eduPatch.status).toBe(200);
    expect(eduPatch.body.module.validated).toBe(false);
    expect(eduPatch.body.module.validationStatus).toBe('pending_review');

    // Audit trail recorded
    const revRes = await request(app)
      .get('/api/admin/revisions')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(revRes.status).toBe(200);
    expect(revRes.body.revisions.length).toBeGreaterThan(0);
  });

  it('redacts Indonesian PII while preserving BP numbers and drug dosages', () => {
    const input =
      'Nama saya Budi Santoso, NIK 3201123456789012, HP 0812-3456-7890, email budi@example.com, tensi saya 185/115 mmHg setelah minum Amlodipine 5 mg.';
    const res = redactPII(input);
    expect(res.hadPii).toBe(true);
    expect(res.detectedTypes).toEqual(expect.arrayContaining(['NIK', 'Telepon', 'Email', 'Nama']));
    expect(res.redactedText).not.toContain('3201123456789012');
    expect(res.redactedText).not.toContain('0812-3456-7890');
    expect(res.redactedText).not.toContain('budi@example.com');
    expect(res.redactedText).not.toContain('Budi Santoso');
    expect(res.redactedText).toContain('185/115 mmHg');
    expect(res.redactedText).toContain('Amlodipine 5 mg');
  });

  it('sanitizes Excel formula injection and exports valid 5-sheet workbook', async () => {
    expect(sanitizeExcelCell('=CMD|"/C calc"!A0')).toBe("'=CMD|\"/C calc\"!A0");
    expect(sanitizeExcelCell('+1+2')).toBe("'+1+2");
    expect(sanitizeExcelCell('@SUM(A1:A5)')).toBe("'@SUM(A1:A5)");
    expect(sanitizeExcelCell(85)).toBe(85);

    const setupRes = await request(app)
      .post('/api/auth/admin/login')
      .send({ passcode: 'TRIOKANDATENSICARE' });
    const adminToken = setupRes.body.token as string;

    // Inject malicious formula payload in respondent scoreNotes
    const listRes = await request(app)
      .get('/api/admin/respondents')
      .set('Authorization', `Bearer ${adminToken}`);
    const r1 = listRes.body.respondents[0];

    await request(app)
      .patch(`/api/admin/respondents/${r1.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ scoreNotes: '=HYPERLINK("http://evil.example","Klik")' });

    const exportRes = await request(app)
      .get('/api/admin/export/excel')
      .set('Authorization', `Bearer ${adminToken}`)
      .buffer(true)
      .parse((res, cb) => {
        const chunks: Buffer[] = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => cb(null, Buffer.concat(chunks)));
      });

    expect(exportRes.status).toBe(200);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(exportRes.body);
    expect(wb.worksheets.map((w) => w.name)).toEqual([
      'Responden & Skor',
      'Log Aktivitas',
      'Percakapan Ditandai',
      'Ringkasan Statistik',
      'Audit Persetujuan & Revisi',
    ]);

    const respSheet = wb.getWorksheet('Responden & Skor')!;
    const noteCellVal = respSheet.getRow(2).getCell('M').value;
    expect(String(noteCellVal)).toBe("'=HYPERLINK(\"http://evil.example\",\"Klik\")");
  });

  it('computes descriptive statistics and N-Gain accurately', () => {
    const block = computeDescriptiveStat([60, 80, 100], 5);
    expect(block.n).toBe(3);
    expect(block.missing).toBe(2);
    expect(block.mean).toBe(80);
    expect(block.sd).toBe(20);
    expect(block.median).toBe(80);
    expect(block.min).toBe(60);
    expect(block.max).toBe(100);

    const seed = createSeedDatabase();
    const summary = computeResearchAnalytics(seed);
    expect(summary.totalRespondents).toBe(6);
    expect(summary.scores.pairedSampleCount).toBeGreaterThan(0);
    expect(summary.methodologyNote).toContain('deskriptif');
  });

  it('serves public homepage feed without bypassing research gates and enforces admin RBAC on CMS CRUD', async () => {
    const publicRes = await request(app).get('/api/public/home');
    expect(publicRes.status).toBe(200);
    expect(publicRes.body.articles.length).toBe(5);
    expect(publicRes.body.dailyTips.length).toBe(4);

    // Gated patient endpoints remain protected
    const eduUnauth = await request(app).get('/api/education');
    expect(eduUnauth.status).toBe(401);

    // Unauthenticated admin CMS mutations rejected
    const unauthTip = await request(app)
      .post('/api/admin/daily-tips')
      .send({
        title: 'Uji tanpa izin',
        description: 'Seharusnya ditolak 401',
        category: 'Pola Makan',
        source: 'Kemenkes RI',
      });
    expect(unauthTip.status).toBe(401);

    const setupRes = await request(app)
      .post('/api/auth/admin/login')
      .send({ passcode: 'TRIOKANDATENSICARE' });
    const adminToken = setupRes.body.token as string;

    const tipCreate = await request(app)
      .post('/api/admin/daily-tips')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Minum air putih cukup setiap hari',
        description: 'Pastikan kebutuhan cairan harian tercukupi sesuai saran dokter.',
        category: 'Pola Makan',
        source: 'Kemenkes RI',
      });
    expect(tipCreate.status).toBe(201);

    const artCreate = await request(app)
      .post('/api/admin/articles')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        category: 'Gaya Hidup',
        title: 'Tidur Berkualitas dan Pengelolaan Stres',
        summary: 'Istirahat 7 sampai 8 jam membantu menjaga kestabilan tekanan darah.',
        content: ['Tidur cukup membantu sistem saraf dan pembuluh darah beristirahat dengan optimal.'],
      });
    expect(artCreate.status).toBe(201);

    const publicAfter = await request(app).get('/api/public/home');
    expect(publicAfter.body.dailyTips.length).toBe(5);
    expect(publicAfter.body.articles.length).toBe(6);

    const delTip = await request(app)
      .delete(`/api/admin/daily-tips/${tipCreate.body.tip.id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delTip.status).toBe(200);
  });

  it('handles X-Forwarded-For and Forwarded proxy headers cleanly without express-rate-limit ValidationError', async () => {
    expect(app.get('trust proxy')).toBe(1);

    const errLogs: string[] = [];
    const origErr = console.error;
    console.error = (...args: unknown[]) => {
      errLogs.push(args.map((a) => String(a)).join(' '));
      origErr(...args);
    };

    try {
      const res1 = await request(app)
        .post('/api/auth/respondent/login')
        .set('X-Forwarded-For', '203.0.113.10')
        .set('Forwarded', 'for=203.0.113.10;proto=https')
        .send({ code: 'R-003' });
      expect(res1.status).toBe(200);

      const res2 = await request(app)
        .post('/api/auth/respondent/login')
        .set('Forwarded', 'for="198.51.100.77";proto=https')
        .send({ code: 'R-003' });
      expect(res2.status).toBe(200);

      const combined = errLogs.join('\n');
      expect(combined).not.toContain('ERR_ERL_');
      expect(combined).not.toContain('ValidationError');
    } finally {
      console.error = origErr;
    }
  });

  it('prefers persisted db.adminAuth password hash over ADMIN_PASSCODE env fallback when set', async () => {
    const prevEnv = process.env.ADMIN_PASSCODE;
    try {
      getDb().adminAccount = null;
      getDb().adminAuth = null;
      const setupRes = await request(app)
        .post('/api/auth/admin/setup')
        .send({ passcode: 'CustomPersisted2026' });
      expect(setupRes.status).toBe(200);

      process.env.ADMIN_PASSCODE = 'FallbackEnvSecret2026';

      const statusRes = await request(app).get('/api/auth/admin/status');
      expect(statusRes.status).toBe(200);
      expect(statusRes.body.needsSetup).toBe(false);
      expect(statusRes.body.usingEnvPasscode).toBe(false);

      const loginDbOk = await request(app)
        .post('/api/auth/admin/login')
        .send({ passcode: 'CustomPersisted2026' });
      expect(loginDbOk.status).toBe(200);
      expect(loginDbOk.body.token).toBeTruthy();

      const loginEnvFail = await request(app)
        .post('/api/auth/admin/login')
        .send({ passcode: 'FallbackEnvSecret2026' });
      expect(loginEnvFail.status).toBe(401);
    } finally {
      if (prevEnv === undefined) {
        delete process.env.ADMIN_PASSCODE;
      } else {
        process.env.ADMIN_PASSCODE = prevEnv;
      }
    }
  });

  it('supports HBPM blood pressure logbook, medication alarm schedules, module quiz, and FDC/OROS monographs', async () => {
    const loginRes = await request(app)
      .post('/api/auth/respondent/login')
      .send({ code: 'R-003' });
    expect(loginRes.status).toBe(200);
    const token = loginRes.body.token as string;

    // Seeded medications include Nifedipine OROS (med-8) & Amlodipine + Valsartan FDC (med-9)
    const medsRes = await request(app)
      .get('/api/medications')
      .set('Authorization', `Bearer ${token}`);
    expect(medsRes.status).toBe(200);
    const nifedipine = medsRes.body.medications.find((m: { id: string }) => m.id === 'med-8');
    const fdc = medsRes.body.medications.find((m: { id: string }) => m.id === 'med-9');
    expect(nifedipine?.name).toBe('Nifedipine OROS');
    expect(nifedipine?.commonStrengths?.length).toBeGreaterThan(0);
    expect(fdc?.category).toBe('Kombinasi (FDC)');

    // Module quiz grading & completion
    const quizFailEmpty = await request(app)
      .post('/api/education/edu-1/quiz')
      .set('Authorization', `Bearer ${token}`)
      .send({ answers: [2] });
    expect(quizFailEmpty.status).toBe(400);

    const quizRes = await request(app)
      .post('/api/education/edu-1/quiz')
      .set('Authorization', `Bearer ${token}`)
      .send({ answers: [2, 1] });
    expect(quizRes.status).toBe(200);
    expect(quizRes.body.score).toBe(2);
    expect(quizRes.body.total).toBe(2);
    expect(quizRes.body.passed).toBe(true);
    expect(quizRes.body.results).toHaveLength(2);
    expect(quizRes.body.completedModules).toContain('edu-1');

    // Tracker rejects diastolic >= systolic
    const badBp = await request(app)
      .post('/api/tracker/bp')
      .set('Authorization', `Bearer ${token}`)
      .send({ systolic: 120, diastolic: 125, pulse: 72, period: 'Pagi', notes: '' });
    expect(badBp.status).toBe(400);

    // Tracker logs normal BP and low-pulse alert BP
    const bpRes = await request(app)
      .post('/api/tracker/bp')
      .set('Authorization', `Bearer ${token}`)
      .send({ systolic: 138, diastolic: 86, pulse: 46, period: 'Pagi', notes: 'Setelah bangun tidur' });
    expect(bpRes.status).toBe(201);
    expect(bpRes.body.log.isAlert).toBe(true);
    expect(bpRes.body.log.classification).toContain('Nadi Lambat');
    const bpId = bpRes.body.log.id as string;

    // Medication alarm schedule lifecycle (including H:MM:SS normalization & selectable alarm sound)
    const schedCreate = await request(app)
      .post('/api/tracker/schedules')
      .set('Authorization', `Bearer ${token}`)
      .send({
        drugName: 'Amlodipine',
        doseLabel: '5 mg (1 tablet)',
        timeOfDay: '7:05:00',
        mealRule: 'Jam konsisten setiap hari',
        soundId: 'bell-classic',
        enabled: true,
      });
    expect(schedCreate.status).toBe(201);
    expect(schedCreate.body.schedule.timeOfDay).toBe('07:05');
    expect(schedCreate.body.schedule.soundId).toBe('bell-classic');
    const schedId = schedCreate.body.schedule.id as string;

    const cookieHeader = loginRes.headers['set-cookie']?.[0] || '';
    const cookieFallbackGet = await request(app)
      .get('/api/tracker')
      .set('Cookie', cookieHeader)
      .set('Authorization', 'Bearer cookie-session');
    expect(cookieFallbackGet.status).toBe(200);
    expect(cookieFallbackGet.body.schedules.some((s: { id: string; soundId?: string }) => s.id === schedId && s.soundId === 'bell-classic')).toBe(true);

    const schedSoundUpdate = await request(app)
      .patch(`/api/tracker/schedules/${schedId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ soundId: 'marimba-warm' });
    expect(schedSoundUpdate.status).toBe(200);
    expect(schedSoundUpdate.body.schedule.soundId).toBe('marimba-warm');

    const schedMark = await request(app)
      .patch(`/api/tracker/schedules/${schedId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ markTakenToday: true });
    expect(schedMark.status).toBe(200);
    expect(schedMark.body.schedule.lastTakenDate).toBe(schedMark.body.todayDate);
    expect(schedMark.body.schedule.takenHistoryDates).toContain(schedMark.body.todayDate);
    expect(schedMark.body.schedule.soundId).toBe('marimba-warm');

    const trackerGet = await request(app)
      .get('/api/tracker')
      .set('Authorization', `Bearer ${token}`);
    expect(trackerGet.status).toBe(200);
    expect(trackerGet.body.bpLogs.some((l: { id: string }) => l.id === bpId)).toBe(true);
    const syncedSched = trackerGet.body.schedules.find((s: { id: string }) => s.id === schedId);
    expect(syncedSched).toBeTruthy();
    expect(syncedSched.lastTakenDate).toBe(trackerGet.body.todayDate);
    expect(syncedSched.soundId).toBe('marimba-warm');

    const schedUnmark = await request(app)
      .patch(`/api/tracker/schedules/${schedId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ markTakenToday: false });
    expect(schedUnmark.status).toBe(200);
    expect(schedUnmark.body.schedule.lastTakenDate).toBeNull();
    expect(schedUnmark.body.schedule.takenHistoryDates).not.toContain(schedUnmark.body.todayDate);

    const delSched = await request(app)
      .delete(`/api/tracker/schedules/${schedId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(delSched.status).toBe(200);

    const delBp = await request(app)
      .delete(`/api/tracker/bp/${bpId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(delBp.status).toBe(200);
  });

  it('computes overview.pendingValidationCount consistently when validationStatus is pending_review or validated', async () => {
    const setupRes = await request(app)
      .post('/api/auth/admin/login')
      .send({ passcode: 'TRIOKANDATENSICARE' });
    const adminToken = setupRes.body.token as string;

    const ovBefore = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(ovBefore.status).toBe(200);
    const initialPending = ovBefore.body.pendingValidationCount as number;
    expect(initialPending).toBeGreaterThanOrEqual(0);

    // Explicitly mark edu-1 as validated and ensure pendingValidationCount decreases by 1 if it was pending_review
    const eduList = await request(app)
      .get('/api/admin/education')
      .set('Authorization', `Bearer ${adminToken}`);
    const edu1 = eduList.body.modules.find((m: { id: string }) => m.id === 'edu-1');
    const wasPending = !edu1.validated || edu1.validationStatus !== 'validated';

    await request(app)
      .patch('/api/admin/education/edu-1')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ validated: true, validatedBy: 'apt. Uji Klinis' });

    const ovAfter = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(ovAfter.status).toBe(200);
    expect(ovAfter.body.pendingValidationCount).toBe(wasPending ? initialPending - 1 : initialPending);
  });

  it('aggregates patient-monitoring HBPM alerts & medication adherence and persists medication commonStrengths', async () => {
    // Unauthenticated rejected
    const unauthMon = await request(app).get('/api/admin/patient-monitoring');
    expect(unauthMon.status).toBe(401);

    // Respondent logs BP alert & medication schedule marked taken today
    const respLogin = await request(app)
      .post('/api/auth/respondent/login')
      .send({ code: 'R-003' });
    expect(respLogin.status).toBe(200);
    const respToken = respLogin.body.token as string;

    const respForbidden = await request(app)
      .get('/api/admin/patient-monitoring')
      .set('Authorization', `Bearer ${respToken}`);
    expect(respForbidden.status).toBe(403);

    const bpRes = await request(app)
      .post('/api/tracker/bp')
      .set('Authorization', `Bearer ${respToken}`)
      .send({ systolic: 185, diastolic: 112, pulse: 84, period: 'Pagi', notes: 'Pusing pagi hari' });
    expect(bpRes.status).toBe(201);
    expect(bpRes.body.log.isAlert).toBe(true);

    const schedRes = await request(app)
      .post('/api/tracker/schedules')
      .set('Authorization', `Bearer ${respToken}`)
      .send({
        drugName: 'Candesartan',
        doseLabel: '8 mg (1 tablet)',
        timeOfDay: '07:00',
        mealRule: 'Sesudah makan',
        enabled: true,
      });
    expect(schedRes.status).toBe(201);

    await request(app)
      .patch(`/api/tracker/schedules/${schedRes.body.schedule.id}`)
      .set('Authorization', `Bearer ${respToken}`)
      .send({ markTakenToday: true });

    const setupRes = await request(app)
      .post('/api/auth/admin/login')
      .send({ passcode: 'TRIOKANDATENSICARE' });
    const adminToken = setupRes.body.token as string;

    const monRes = await request(app)
      .get('/api/admin/patient-monitoring')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(monRes.status).toBe(200);
    expect(monRes.body.summary.activeAlertCount).toBeGreaterThanOrEqual(1);
    expect(monRes.body.summary.takenTodayCount).toBeGreaterThanOrEqual(1);
    expect(
      monRes.body.recentAlerts.some(
        (a: { respondentCode: string; systolic: number }) =>
          a.respondentCode === 'R-003' && a.systolic === 185
      )
    ).toBe(true);

    // Create & update medication monograph with commonStrengths
    const createMed = await request(app)
      .post('/api/admin/medications')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Telmisartan Uji',
        genericName: 'Telmisartan',
        category: 'ARB',
        capsuleVariant: 'blue-white',
        commonStrengths: ['40 mg', '80 mg'],
        shortSummary: 'Penghambat reseptor angiotensin kerja panjang untuk hipertensi esensial.',
        indication: 'Terapi hipertensi esensial dewasa.',
        mechanism: 'Menghambat pengikatan angiotensin II pada reseptor AT1.',
        generalUsage: 'Diminum 1 kali sehari pada jam yang sama setiap hari.',
        commonSideEffects: ['Pusing ringan'],
        contraindications: ['Kehamilan trimester 2 dan 3'],
        specialPrecautions: ['Pantau kadar kalium darah dan fungsi ginjal berkala.'],
        drugInteractions: ['Suplemen kalium atau diuretik hemat kalium'],
        pregnancyWarning: 'Kontraindikasi mutlak pada kehamilan.',
        seekDoctorWhen: ['Pembengkakan wajah atau bibir (angioedema)'],
      });
    expect(createMed.status).toBe(201);
    expect(createMed.body.medication.commonStrengths).toEqual(['40 mg', '80 mg']);
    expect(createMed.body.medication.validated).toBe(false);

    const medId = createMed.body.medication.id as string;
    const validateMed = await request(app)
      .patch(`/api/admin/medications/${medId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ validated: true, validatedBy: 'apt. Penguji Klinis' });
    expect(validateMed.status).toBe(200);
    expect(validateMed.body.medication.validated).toBe(true);

    const patchStrengths = await request(app)
      .patch(`/api/admin/medications/${medId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ commonStrengths: ['20 mg', '40 mg', '80 mg'] });
    expect(patchStrengths.status).toBe(200);
    expect(patchStrengths.body.medication.commonStrengths).toEqual(['20 mg', '40 mg', '80 mg']);
    expect(patchStrengths.body.medication.validated).toBe(false);
    expect(patchStrengths.body.medication.validationStatus).toBe('pending_review');
  });

  it('boots and authenticates cleanly in production mode even when SESSION_SECRET env var is omitted', async () => {
    const prevNodeEnv = process.env.NODE_ENV;
    const prevSecret = process.env.SESSION_SECRET;
    try {
      process.env.NODE_ENV = 'production';
      delete process.env.SESSION_SECRET;

      const loginRes = await request(app)
        .post('/api/auth/respondent/login')
        .send({ code: 'R-003' });
      expect(loginRes.status).toBe(200);
      expect(loginRes.body.token).toBeTruthy();

      const secretFile = path.join(tmpDir, '.session-secret');
      expect(fs.existsSync(secretFile)).toBe(true);
      expect(fs.readFileSync(secretFile, 'utf-8').trim().length).toBeGreaterThanOrEqual(32);

      const eduRes = await request(app)
        .get('/api/education')
        .set('Authorization', `Bearer ${loginRes.body.token}`);
      expect(eduRes.status).toBe(200);
    } finally {
      if (prevNodeEnv === undefined) {
        delete process.env.NODE_ENV;
      } else {
        process.env.NODE_ENV = prevNodeEnv;
      }
      if (prevSecret === undefined) {
        delete process.env.SESSION_SECRET;
      } else {
        process.env.SESSION_SECRET = prevSecret;
      }
    }
  });

  it('supports batch clinical validation, system status/backup endpoints, schedule restore, adherence analytics, and extended Excel export', async () => {
    const setupRes = await request(app)
      .post('/api/auth/admin/login')
      .send({ passcode: 'TRIOKANDATENSICARE' });
    expect(setupRes.status).toBe(200);
    const adminToken = setupRes.body.token as string;

    // 1. Respondent is blocked from admin system endpoints
    const respLogin = await request(app)
      .post('/api/auth/respondent/login')
      .send({ code: 'R-003' });
    const respToken = respLogin.body.token as string;

    const respSysBlocked = await request(app)
      .get('/api/admin/system/status')
      .set('Authorization', `Bearer ${respToken}`);
    expect(respSysBlocked.status).toBe(403);

    // 2. Schedule restore (restores from client cache & deduplicates identical drugName+timeOfDay)
    const restoreRes = await request(app)
      .post('/api/tracker/schedules/restore')
      .set('Authorization', `Bearer ${respToken}`)
      .send({
        schedules: [
          {
            drugName: 'Candesartan',
            doseLabel: '8 mg (1 tablet)',
            timeOfDay: '19:00',
            mealRule: 'Sesudah atau sebelum makan',
            soundId: 'chime-soft',
            enabled: true,
          },
          {
            drugName: 'Candesartan',
            doseLabel: '8 mg (1 tablet)',
            timeOfDay: '19:00',
            mealRule: 'Sesudah atau sebelum makan',
            soundId: 'chime-soft',
            enabled: true,
          },
        ],
      });
    expect(restoreRes.status).toBe(200);
    expect(restoreRes.body.restoredCount).toBe(1);

    const trackerAfterRestore = await request(app)
      .get('/api/tracker')
      .set('Authorization', `Bearer ${respToken}`);
    expect(trackerAfterRestore.status).toBe(200);
    expect(trackerAfterRestore.body.schedules.length).toBeGreaterThanOrEqual(1);
    const schedId = trackerAfterRestore.body.schedules[0].id as string;

    await request(app)
      .patch(`/api/tracker/schedules/${schedId}`)
      .set('Authorization', `Bearer ${respToken}`)
      .send({ markTakenToday: true });

    const trackerCheck = await request(app)
      .get('/api/tracker')
      .set('Authorization', `Bearer ${respToken}`);
    expect(trackerCheck.status).toBe(200);
    expect(trackerCheck.body.adherenceSummary).toBeDefined();
    expect(trackerCheck.body.adherenceSummary.adherence7dPct).toBeGreaterThanOrEqual(0);
    expect(trackerCheck.body.adherenceSummary.adherence30dPct).toBeGreaterThanOrEqual(0);

    // Quiz score contributes to monitoring & Excel
    await request(app)
      .post('/api/education/edu-1/quiz')
      .set('Authorization', `Bearer ${respToken}`)
      .send({ answers: [2, 1] });

    // 3. Batch clinical validation clears pending education & medications
    await request(app)
      .post('/api/admin/education')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Modul Draf Uji Batch',
        subtitle: 'Subjudul Uji Validasi',
        summary: 'Ringkasan modul draf untuk verifikasi batch.',
      });

    const batchRes = await request(app)
      .post('/api/admin/validate-batch')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ scope: 'all', reviewerName: 'apt. Uji Batch Klinis, S.Farm' });
    expect(batchRes.status).toBe(200);
    expect(batchRes.body.validatedCount).toBeGreaterThanOrEqual(1);

    const ovAfterBatch = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(ovAfterBatch.status).toBe(200);
    expect(ovAfterBatch.body.pendingValidationCount).toBe(0);

    // 4. Admin system status + manual backup + downloadable JSON snapshot
    const sysRes = await request(app)
      .get('/api/admin/system/status')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(sysRes.status).toBe(200);
    expect(sysRes.body.storageMode).toMatch(/^(local_json|postgres)$/);
    expect(sysRes.body.adminPasscodeSource).toBe('db_hash');

    const backupRes = await request(app)
      .post('/api/admin/system/backup')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(backupRes.status).toBe(201);
    expect(backupRes.body.backup?.fileName).toContain('.json');

    const dlRes = await request(app)
      .get('/api/admin/system/backup/download')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(dlRes.status).toBe(200);
    expect(dlRes.headers['content-type']).toContain('application/json');

    // 5. Longitudinal monitoring & Excel columns N + O
    const monRes = await request(app)
      .get('/api/admin/patient-monitoring')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(monRes.status).toBe(200);
    const r3Summary = monRes.body.respondentSummaries.find(
      (s: { code: string }) => s.code === 'R-003'
    );
    expect(r3Summary).toBeTruthy();
    expect(r3Summary.avgQuizScorePct).toBe(100);
    expect(typeof r3Summary.adherence7dPct).toBe('number');
    expect(typeof r3Summary.adherence30dPct).toBe('number');

    const exportRes = await request(app)
      .get('/api/admin/export/excel')
      .set('Authorization', `Bearer ${adminToken}`)
      .buffer(true)
      .parse((res, cb) => {
        const chunks: Buffer[] = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => cb(null, Buffer.concat(chunks)));
      });
    expect(exportRes.status).toBe(200);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(exportRes.body);
    const respSheet = wb.getWorksheet('Responden & Skor')!;
    expect(String(respSheet.getRow(1).getCell('N').value)).toContain('Kuis Modul');
    expect(String(respSheet.getRow(1).getCell('O').value)).toContain('Kepatuhan Obat 7 Hari');
  });

  it('serves validated education & 9 medications via open /api/public/* while keeping research routes gated', async () => {
    // Research routes remain protected without auth
    const gatedEdu = await request(app).get('/api/education');
    expect(gatedEdu.status).toBe(401);

    // Public endpoints open for guest browsing with pre-validated clinical seed content
    const pubEdu = await request(app).get('/api/public/education');
    expect(pubEdu.status).toBe(200);
    expect(pubEdu.body.modules.length).toBeGreaterThanOrEqual(6);
    for (const mod of pubEdu.body.modules) {
      expect(mod.validationStatus).toBe('validated');
      expect(mod.validatedBy).toBe('Tim Farmasi Klinis TensiCare');
    }

    const pubMeds = await request(app).get('/api/public/medications');
    expect(pubMeds.status).toBe(200);
    expect(pubMeds.body.medications.length).toBeGreaterThanOrEqual(9);
    for (const med of pubMeds.body.medications) {
      expect(med.validationStatus).toBe('validated');
      expect(med.validatedBy).toBe('Tim Farmasi Klinis TensiCare');
    }

    const pubBooks = await request(app).get('/api/public/books');
    expect(pubBooks.status).toBe(200);
    expect(Array.isArray(pubBooks.body.books)).toBe(true);
  });

  it('supports batch 30-100 respondent generation, research settings, sample cleanup, and guest tracker sync', async () => {
    // 1. Unauthenticated access to batch/settings rejected
    const unauthBatch = await request(app)
      .post('/api/admin/respondents/batch')
      .send({ count: 30, prefix: 'HTN' });
    expect(unauthBatch.status).toBe(401);

    const setupRes = await request(app)
      .post('/api/auth/admin/login')
      .send({ passcode: 'TRIOKANDATENSICARE' });
    expect(setupRes.status).toBe(200);
    const adminToken = setupRes.body.token as string;

    // 2. Research settings update + WhatsApp normalization + public read
    const patchSettings = await request(app)
      .patch('/api/admin/research-settings')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        studyTitle: 'Uji Efektivitas TensiCare Puskesmas Kota',
        researcherName: 'apt. Peneliti Uji, M.Farm.Klin',
        institutionName: 'Puskesmas Melati Kota',
        ethicsApprovalNumber: '112/KEPK/2026',
        contactWhatsapp: '081234567890',
      });
    expect(patchSettings.status).toBe(200);
    expect(patchSettings.body.researchSettings.contactWhatsapp).toBe('6281234567890');

    const pubInfo = await request(app).get('/api/public/research-info');
    expect(pubInfo.status).toBe(200);
    expect(pubInfo.body.researchSettings.institutionName).toBe('Puskesmas Melati Kota');
    expect(pubInfo.body.researchSettings.contactWhatsapp).toBe('6281234567890');

    // 3. Batch create 30 sequential codes (HTN-001 .. HTN-030)
    const batch1 = await request(app)
      .post('/api/admin/respondents/batch')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        count: 30,
        prefix: 'HTN',
        mode: 'sequential',
        startNumber: 1,
        labelPrefix: 'Pasien Hipertensi',
      });
    expect(batch1.status).toBe(201);
    expect(batch1.body.createdCount).toBe(30);
    expect(batch1.body.respondents[0].code).toBe('HTN-001');
    expect(batch1.body.respondents[29].code).toBe('HTN-030');

    // Second run with same startNumber skips HTN-001..030 cleanly -> HTN-031..035
    const batch2 = await request(app)
      .post('/api/admin/respondents/batch')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        count: 5,
        prefix: 'HTN',
        mode: 'sequential',
        startNumber: 1,
      });
    expect(batch2.status).toBe(201);
    expect(batch2.body.respondents[0].code).toBe('HTN-031');

    // 4. Cleanup sample R-001..R-006 while preserving newly created HTN-001..HTN-035
    const cleanRes = await request(app)
      .post('/api/admin/respondents/cleanup-samples')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(cleanRes.status).toBe(200);
    expect(cleanRes.body.removedCount).toBe(6);

    const listAfterClean = await request(app)
      .get('/api/admin/respondents')
      .set('Authorization', `Bearer ${adminToken}`);
    // 35 newly created HTN-001..HTN-035 + 6 hydrated extra demo respondents (R-007..R-012)
    expect(listAfterClean.body.respondents.length).toBe(41);
    expect(listAfterClean.body.respondents.some((r: { code: string }) => r.code === 'HTN-001')).toBe(true);
    expect(listAfterClean.body.respondents.some((r: { code: string }) => r.code === 'R-003')).toBe(false);

    // 5. Patient logs in with HTN-001, consents, and syncs Guest Mode BP + schedules cleanly
    const loginHtn = await request(app)
      .post('/api/auth/respondent/login')
      .send({ code: 'HTN-001' });
    expect(loginHtn.status).toBe(200);
    expect(loginHtn.body.respondent.consented).toBe(false);
    const htnToken = loginHtn.body.token as string;

    const consentHtn = await request(app)
      .post('/api/auth/respondent/consent')
      .set('Authorization', `Bearer ${htnToken}`)
      .send({ agreed: true });
    expect(consentHtn.status).toBe(200);
    expect(consentHtn.body.respondent.consented).toBe(true);

    const guestPayload = {
      bpLogs: [
        {
          systolic: 146,
          diastolic: 92,
          pulse: 78,
          period: 'Pagi',
          notes: 'Pengukuran rumah sebelum masuk akun',
          createdAt: '2026-04-01T07:30:00.000Z',
        },
        // Duplicate timestamp/reading skipped on sync
        {
          systolic: 146,
          diastolic: 92,
          pulse: 78,
          period: 'Pagi',
          notes: 'Duplikat',
          createdAt: '2026-04-01T07:30:00.000Z',
        },
      ],
      schedules: [
        {
          drugName: 'Amlodipine',
          doseLabel: '10 mg (1 tablet)',
          timeOfDay: '08:00',
          mealRule: 'Sesudah sarapan',
          soundId: 'chime-soft',
          enabled: true,
        },
      ],
    };

    const syncRes = await request(app)
      .post('/api/tracker/sync-guest')
      .set('Authorization', `Bearer ${htnToken}`)
      .send(guestPayload);
    expect(syncRes.status).toBe(200);
    expect(syncRes.body.importedBpCount).toBe(1);
    expect(syncRes.body.importedScheduleCount).toBe(1);

    const trackerCheck = await request(app)
      .get('/api/tracker')
      .set('Authorization', `Bearer ${htnToken}`);
    expect(trackerCheck.status).toBe(200);
    expect(trackerCheck.body.bpLogs.length).toBe(1);
    expect(trackerCheck.body.bpLogs[0].systolic).toBe(146);
    expect(trackerCheck.body.schedules.length).toBe(1);
    expect(trackerCheck.body.schedules[0].drugName).toBe('Amlodipine');
  });

  it('persists patient satisfaction survey, aggregates analytics, sanitizes Excel survey columns, and builds anonymized AI context', async () => {
    const setupRes = await request(app)
      .post('/api/auth/admin/login')
      .send({ passcode: 'TRIOKANDATENSICARE' });
    expect(setupRes.status).toBe(200);
    const adminToken = setupRes.body.token as string;

    const loginRes = await request(app)
      .post('/api/auth/respondent/login')
      .send({ code: 'R-003' });
    expect(loginRes.status).toBe(200);
    const respToken = loginRes.body.token as string;

    // 1. Submit satisfaction survey with Excel formula-like prefix & PII-like phrase
    const surveyRes = await request(app)
      .post('/api/patient/survey')
      .set('Authorization', `Bearer ${respToken}`)
      .send({
        rating: 5,
        easeOfUse: 4,
        contentRating: 5,
        comments: '=CMD|calc Sangat mudah dibaca untuk lansia, HP 081234567890',
      });
    expect(surveyRes.status).toBe(200);
    expect(surveyRes.body.survey.rating).toBe(5);
    expect(surveyRes.body.survey.easeOfUse).toBe(4);
    expect(surveyRes.body.survey.comments).not.toContain('081234567890');

    // 2. Verify analytics aggregates satisfactionSurvey stats cleanly
    const analyticsRes = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(analyticsRes.status).toBe(200);
    const sat = analyticsRes.body.analytics.satisfactionSurvey;
    expect(sat.responseCount).toBe(1);
    expect(sat.ratingStats.mean).toBe(5);
    expect(sat.easeOfUseStats.mean).toBe(4);
    expect(sat.contentRatingStats.mean).toBe(5);
    expect(sat.recentFeedback[0].respondentCode).toBe('R-003');

    // 3. Verify Excel export includes SUS (P-Q) & sanitized survey columns (R-V) + Sheet 4 summary rows
    const exportRes = await request(app)
      .get('/api/admin/export/excel')
      .set('Authorization', `Bearer ${adminToken}`)
      .buffer(true)
      .parse((res, cb) => {
        const chunks: Buffer[] = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => cb(null, Buffer.concat(chunks)));
      });
    expect(exportRes.status).toBe(200);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(exportRes.body);
    const respSheet = wb.getWorksheet('Responden & Skor')!;
    expect(String(respSheet.getRow(1).getCell('P').value)).toContain('Skor SUS');
    expect(String(respSheet.getRow(1).getCell('R').value)).toContain('Rating Kepuasan');
    expect(String(respSheet.getRow(1).getCell('U').value)).toContain('Komentar Survei');

    let r3RowIdx = 0;
    respSheet.eachRow((row, rowNumber) => {
      if (rowNumber > 1 && String(row.getCell('A').value) === 'R-003') {
        r3RowIdx = rowNumber;
      }
    });
    expect(r3RowIdx).toBeGreaterThan(1);
    expect(respSheet.getRow(r3RowIdx).getCell('R').value).toBe(5);
    expect(respSheet.getRow(r3RowIdx).getCell('S').value).toBe(4);
    expect(String(respSheet.getRow(r3RowIdx).getCell('U').value).startsWith("'=CMD")).toBe(true);

    const statSheet = wb.getWorksheet('Ringkasan Statistik')!;
    const statLabels: string[] = [];
    statSheet.eachRow((row) => {
      statLabels.push(String(row.getCell('A').value || ''));
    });
    expect(statLabels).toContain('Skor Kepuasan Umum (1-5)');
    expect(statLabels).toContain('Skor Kemudahan Pakai Lansia (1-5)');

    // 4. Verify anonymized BP + medication schedule context builder for Tanya AI
    const seedDb = createSeedDatabase();
    seedDb.bloodPressureLogs = [
      {
        id: 'bp-test-1',
        respondentCode: 'R-003',
        systolic: 148,
        diastolic: 94,
        pulse: 76,
        period: 'Pagi',
        notes: 'Nama saya Budi, agak pusing ringan',
        classification: 'Hipertensi Derajat 1',
        isAlert: false,
        createdAt: new Date().toISOString(),
      },
    ];
    seedDb.medicationSchedules = [
      {
        id: 'sch-test-1',
        respondentCode: 'R-003',
        drugName: 'Amlodipine',
        doseLabel: '5 mg (1 tablet)',
        timeOfDay: '07:00',
        mealRule: 'Sesudah makan',
        enabled: true,
        lastTakenDate: null,
        createdAt: new Date().toISOString(),
      },
    ];

    const patientCtx = buildAnonymizedPatientContext('R-003', seedDb);
    expect(patientCtx).toContain('148/94 mmHg');
    expect(patientCtx).toContain('Amlodipine (5 mg (1 tablet))');
    expect(patientCtx).not.toContain('Budi');

    const sysInstruction = buildGroundedSystemInstruction([], false, 'doctor_prep', patientCtx);
    expect(sysInstruction).toContain('[KONTEKS CATATAN PASIEN ANONIM]');
    expect(sysInstruction).toContain('Persiapan Kontrol Dokter');
    expect(sysInstruction).toContain('148/94 mmHg');
  });
});


