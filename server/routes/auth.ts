import { Router } from 'express';
import {
  clearSessionCookie,
  extractAuthToken,
  hashPassword,
  isCookieCsrfSafe,
  requireRespondentAuth,
  setSessionCookie,
  signToken,
  verifyConstantTimeString,
  verifyPassword,
  verifyToken,
  type AuthedRequest,
} from '../auth.ts';
import {
  getDb,
  logActivity,
  recordConsentAudit,
  revokeTokenJti,
  saveDb,
} from '../repositories/store.ts';
import {
  checkAdminLockout,
  clearAdminFailures,
  createAuthRateLimiter,
  getRateLimitClientKey,
  recordAdminFailure,
} from '../security/rateLimit.ts';
import { respondentLoginSchema } from '../validators/schemas.ts';
import { findAdminTeamMember } from '../data/portalSeed.ts';

function resolveAdminProfile(subject: string, db: ReturnType<typeof getDb>) {
  const teamMember = findAdminTeamMember(subject);
  if (teamMember) {
    return {
      email: teamMember.email,
      name: teamMember.name,
      roleTitle: teamMember.roleTitle,
    };
  }
  return {
    email: db.adminAccount?.email || 'admin@tensicare.id',
    name: db.adminAccount?.name || 'Tim Pengembang TensiCare',
    roleTitle: db.adminAccount?.roleTitle || 'Admin · Andika, Nur Abdullah & Syahrul',
  };
}

export function createAuthRouter(): Router {
  const router = Router();
  const authLimiter = createAuthRateLimiter(30, 15 * 60 * 1000);

  // Restore session silently on reload (cookie or Bearer)
  router.get('/session', (req, res) => {
    const { token } = extractAuthToken(req);
    const payload = verifyToken(token);
    if (!payload) {
      res.json({ authenticated: false, role: null });
      return;
    }

    const db = getDb();
    if (payload.role === 'admin') {
      const adminTv = db.adminAccount?.tokenVersion ?? db.adminAuth?.tokenVersion ?? 1;
      if (payload.tv !== adminTv) {
        clearSessionCookie(res);
        res.json({ authenticated: false, role: null });
        return;
      }
      res.json({
        authenticated: true,
        role: 'admin',
        token,
        admin: resolveAdminProfile(payload.subject, db),
      });
      return;
    }

    const resp = db.respondents.find(
      (r) => r.code.toUpperCase() === payload.subject.toUpperCase()
    );
    if (!resp || resp.status !== 'active' || (resp.tokenVersion ?? 1) !== payload.tv) {
      clearSessionCookie(res);
      res.json({ authenticated: false, role: null });
      return;
    }

    res.json({
      authenticated: true,
      role: 'respondent',
      token,
      respondent: {
        id: resp.id,
        code: resp.code,
        label: resp.label,
        fullName: resp.fullName || resp.label,
        email: resp.email || '',
        researchGroup: resp.researchGroup || 'Aplikasi',
        consented: resp.consented,
        consentedAt: resp.consentedAt,
        completedModules: resp.completedModules || [],
      },
    });
  });

  // Logout & revoke active JWT/session token
  router.post('/logout', (req, res) => {
    const { token } = extractAuthToken(req);
    const payload = verifyToken(token);
    if (payload) {
      revokeTokenJti(payload.jti, payload.role, payload.subject, payload.exp);
      if (payload.role === 'respondent') {
        logActivity(payload.subject, 'logout', 'Responden keluar dari sesi aplikasi');
      }
    }
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  // Respondent Login
  router.post('/respondent/login', authLimiter, (req, res) => {
    const parsed = respondentLoginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Masukkan kode responden terlebih dahulu.',
      });
      return;
    }
    const rawCode = parsed.data.code.toUpperCase();

    const db = getDb();
    const respondent = db.respondents.find((r) => r.code.toUpperCase() === rawCode);
    if (!respondent) {
      res.status(404).json({
        error: 'Kode responden tidak ditemukan. Periksa kembali kode yang diberikan peneliti.',
      });
      return;
    }
    if (respondent.status !== 'active') {
      res.status(403).json({
        error: 'Kode responden ini sedang nonaktif. Hubungi tim peneliti TensiCare.',
      });
      return;
    }

    respondent.lastActiveAt = new Date().toISOString();
    if (typeof respondent.tokenVersion !== 'number') {
      respondent.tokenVersion = 1;
    }
    logActivity(respondent.code, 'login', 'Responden masuk ke aplikasi', respondent.id);
    saveDb();

    const token = signToken({
      role: 'respondent',
      subject: respondent.code,
      tv: respondent.tokenVersion,
    });
    setSessionCookie(res, token);

    res.json({
      token,
      respondent: {
        id: respondent.id,
        code: respondent.code,
        label: respondent.label,
        fullName: respondent.fullName || respondent.label,
        email: respondent.email || '',
        researchGroup: respondent.researchGroup || 'Aplikasi',
        consented: respondent.consented,
        consentedAt: respondent.consentedAt,
        completedModules: respondent.completedModules || [],
      },
    });
  });

  // Patient Email/Code + Password Login (role-separated login)
  router.post('/patient/login', authLimiter, (req, res) => {
    const identifier = typeof req.body?.identifier === 'string' ? req.body.identifier.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!identifier || !password) {
      res.status(400).json({ error: 'Masukkan email/kode pasien dan kata sandi.' });
      return;
    }

    const db = getDb();
    const lower = identifier.toLowerCase();
    const upper = identifier.toUpperCase();
    const respondent = db.respondents.find(
      (r) => (r.email && r.email.toLowerCase() === lower) || r.code.toUpperCase() === upper
    );
    if (!respondent || !respondent.passwordHash || !respondent.passwordSalt) {
      res.status(401).json({ error: 'Email/kode atau kata sandi pasien tidak sesuai.' });
      return;
    }
    if (respondent.status !== 'active') {
      res.status(403).json({ error: 'Akun pasien sedang nonaktif. Hubungi admin penelitian.' });
      return;
    }
    if (!verifyPassword(password, respondent.passwordSalt, respondent.passwordHash)) {
      res.status(401).json({ error: 'Email/kode atau kata sandi pasien tidak sesuai.' });
      return;
    }

    respondent.lastActiveAt = new Date().toISOString();
    if (typeof respondent.tokenVersion !== 'number') respondent.tokenVersion = 1;
    logActivity(respondent.code, 'login', 'Pasien masuk melalui email & kata sandi', respondent.id);
    saveDb();

    const token = signToken({
      role: 'respondent',
      subject: respondent.code,
      tv: respondent.tokenVersion,
    });
    setSessionCookie(res, token);

    res.json({
      token,
      respondent: {
        id: respondent.id,
        code: respondent.code,
        label: respondent.label,
        fullName: respondent.fullName || respondent.label,
        email: respondent.email || '',
        researchGroup: respondent.researchGroup || 'Aplikasi',
        consented: respondent.consented,
        consentedAt: respondent.consentedAt,
        completedModules: respondent.completedModules || [],
      },
    });
  });

  // Respondent Research Consent
  router.post('/respondent/consent', requireRespondentAuth, (req: AuthedRequest, res) => {
    const agreed = req.body?.agreed === true;
    if (!agreed) {
      res.status(400).json({ error: 'Anda perlu menyetujui ketentuan penelitian untuk melanjutkan.' });
      return;
    }
    const db = getDb();
    const resp = db.respondents.find(
      (r) => r.code.toUpperCase() === (req.auth?.subject || '').toUpperCase()
    );
    if (!resp) {
      res.status(404).json({ error: 'Responden tidak ditemukan.' });
      return;
    }

    if (!resp.consented) {
      resp.consented = true;
      resp.consentedAt = new Date().toISOString();
      recordConsentAudit(
        resp.id,
        resp.code,
        'accepted',
        resp.code,
        'Responden menyetujui lembar persetujuan penelitian elektronik'
      );
    }
    resp.lastActiveAt = new Date().toISOString();
    logActivity(resp.code, 'consent', 'Menyetujui persetujuan penelitian', resp.id);
    saveDb();

    res.json({
      respondent: {
        code: resp.code,
        label: resp.label,
        consented: resp.consented,
        consentedAt: resp.consentedAt,
        completedModules: resp.completedModules || [],
      },
    });
  });

  router.get('/respondent/me', requireRespondentAuth, (req: AuthedRequest, res) => {
    const db = getDb();
    const resp = db.respondents.find(
      (r) => r.code.toUpperCase() === (req.auth?.subject || '').toUpperCase()
    );
    if (!resp) {
      res.status(404).json({ error: 'Responden tidak ditemukan.' });
      return;
    }
    res.json({
      respondent: {
        code: resp.code,
        label: resp.label,
        consented: resp.consented,
        consentedAt: resp.consentedAt,
        completedModules: resp.completedModules || [],
      },
    });
  });

  // Admin Auth Status
  router.get('/admin/status', (_req, res) => {
    const db = getDb();
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    const needsSetup = !envPasscode && !db.adminAuth && !db.adminAccount;
    res.json({
      needsSetup,
      usingEnvPasscode: !db.adminAuth && !db.adminAccount && Boolean(envPasscode),
    });
  });

  // Admin First-Time Setup
  router.post('/admin/setup', authLimiter, (req, res) => {
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    const db = getDb();
    if (envPasscode || db.adminAuth || db.adminAccount) {
      res.status(409).json({ error: 'Kata sandi admin sudah dikonfigurasi.' });
      return;
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (passcode.length < 6) {
      res.status(400).json({ error: 'Kata sandi admin minimal harus 6 karakter.' });
      return;
    }

    const { salt, hash } = hashPassword(passcode);
    db.adminAuth = {
      salt,
      hash,
      tokenVersion: 1,
      claimedAt: new Date().toISOString(),
    };
    saveDb();

    const token = signToken({ role: 'admin', subject: 'admin', tv: 1 });
    setSessionCookie(res, token);
    res.json({ token });
  });

  // Admin Login with Brute-Force Protection
  router.post('/admin/login', authLimiter, (req, res) => {
    const clientKey = getRateLimitClientKey(req);
    const lockout = checkAdminLockout(clientKey);
    if (lockout.locked) {
      res.status(429).json({
        error: `Terlalu banyak percobaan kata sandi gagal. Coba lagi dalam ${lockout.retryAfterSec} detik.`,
        retryAfterSec: lockout.retryAfterSec,
      });
      return;
    }

    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    const password = typeof req.body?.password === 'string' ? req.body.password.trim() : passcode;
    if (!password) {
      res.status(400).json({ error: 'Masukkan kata sandi admin.' });
      return;
    }

    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    const db = getDb();
    const teamMember = email ? findAdminTeamMember(email) : undefined;
    const matchesPrimaryEmail = Boolean(
      email && db.adminAccount && db.adminAccount.email.toLowerCase() === email
    );

    let valid = false;
    if (email && !teamMember && !matchesPrimaryEmail) {
      valid = false;
    } else if (email && (teamMember || matchesPrimaryEmail)) {
      if (db.adminAuth) {
        valid =
          verifyPassword(password, db.adminAuth.salt, db.adminAuth.hash) ||
          Boolean(db.adminAccount && verifyPassword(password, db.adminAccount.salt, db.adminAccount.hash));
      } else if (db.adminAccount) {
        valid =
          verifyPassword(password, db.adminAccount.salt, db.adminAccount.hash) ||
          Boolean(envPasscode && verifyConstantTimeString(password, envPasscode));
      } else if (envPasscode) {
        valid = verifyConstantTimeString(password, envPasscode);
      } else {
        res.status(400).json({
          error: 'Kata sandi admin belum dibuat. Silakan atur kata sandi admin pertama kali.',
          needsSetup: true,
        });
        return;
      }
    } else if (db.adminAuth) {
      valid = verifyPassword(password, db.adminAuth.salt, db.adminAuth.hash);
    } else if (db.adminAccount || envPasscode) {
      valid =
        Boolean(db.adminAccount && verifyPassword(password, db.adminAccount.salt, db.adminAccount.hash)) ||
        Boolean(envPasscode && verifyConstantTimeString(password, envPasscode));
    } else {
      res.status(400).json({
        error: 'Kata sandi admin belum dibuat. Silakan atur kata sandi admin pertama kali.',
        needsSetup: true,
      });
      return;
    }

    if (!valid) {
      const failResult = recordAdminFailure(clientKey);
      if (failResult.locked) {
        res.status(429).json({
          error: 'Terlalu banyak percobaan gagal. Akses masuk admin dikunci sementara selama 5 menit.',
          retryAfterSec: 300,
        });
        return;
      }
      res.status(401).json({
        error: `Email atau kata sandi admin tidak sesuai. Sisa percobaan sebelum penguncian sementara: ${failResult.remainingAttempts}.`,
      });
      return;
    }

    clearAdminFailures(clientKey);
    const adminTv = db.adminAccount?.tokenVersion ?? db.adminAuth?.tokenVersion ?? 1;
    const adminSubject = teamMember ? teamMember.email : db.adminAccount?.email || 'admin';
    const token = signToken({ role: 'admin', subject: adminSubject, tv: adminTv });
    setSessionCookie(res, token);
    res.json({
      token,
      admin: resolveAdminProfile(adminSubject, db),
    });
  });

  // Account Profile & Password Update (Both Admin & Patient)
  router.patch('/account/profile', (req, res) => {
    const { token, source } = extractAuthToken(req);
    if (source === 'cookie' && !isCookieCsrfSafe(req)) {
      res.status(403).json({ error: 'Permintaan lintas situs ditolak.' });
      return;
    }
    const payload = verifyToken(token);
    if (!payload) {
      res.status(401).json({ error: 'Sesi tidak valid.' });
      return;
    }
    const db = getDb();
    const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 120) : '';
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase().slice(0, 120) : '';

    if (payload.role === 'admin') {
      const adminTv = db.adminAccount?.tokenVersion ?? db.adminAuth?.tokenVersion ?? 1;
      if (payload.tv !== adminTv) {
        res.status(401).json({ error: 'Sesi admin telah berakhir. Silakan masuk kembali.' });
        return;
      }
      if (!db.adminAccount) {
        res.status(404).json({ error: 'Akun admin tidak ditemukan.' });
        return;
      }
      if (name.length >= 2) db.adminAccount.name = name;
      if (email.includes('@')) db.adminAccount.email = email;
      db.adminAccount.updatedAt = new Date().toISOString();
      saveDb();
      res.json({
        admin: {
          email: db.adminAccount.email,
          name: db.adminAccount.name,
          roleTitle: db.adminAccount.roleTitle,
        },
      });
      return;
    }

    const resp = db.respondents.find((r) => r.code.toUpperCase() === payload.subject.toUpperCase());
    if (!resp) {
      res.status(404).json({ error: 'Akun pasien tidak ditemukan.' });
      return;
    }
    if (resp.status !== 'active' || (resp.tokenVersion ?? 1) !== payload.tv) {
      res.status(401).json({ error: 'Sesi pasien tidak aktif atau telah berakhir.' });
      return;
    }
    if (name.length >= 2) resp.fullName = name;
    if (email && email.includes('@')) {
      const taken = db.respondents.some((r) => r.id !== resp.id && r.email?.toLowerCase() === email);
      if (taken) {
        res.status(409).json({ error: 'Email sudah digunakan akun lain.' });
        return;
      }
      resp.email = email;
    }
    saveDb();
    res.json({
      respondent: {
        id: resp.id,
        code: resp.code,
        label: resp.label,
        fullName: resp.fullName || resp.label,
        email: resp.email || '',
        researchGroup: resp.researchGroup || 'Aplikasi',
        consented: resp.consented,
        consentedAt: resp.consentedAt,
        completedModules: resp.completedModules || [],
      },
    });
  });

  router.patch('/account/password', (req, res) => {
    const { token, source } = extractAuthToken(req);
    if (source === 'cookie' && !isCookieCsrfSafe(req)) {
      res.status(403).json({ error: 'Permintaan lintas situs ditolak.' });
      return;
    }
    const payload = verifyToken(token);
    if (!payload) {
      res.status(401).json({ error: 'Sesi tidak valid.' });
      return;
    }
    const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword.trim() : '';
    const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
    if (newPassword.length < 6) {
      res.status(400).json({ error: 'Kata sandi baru minimal 6 karakter.' });
      return;
    }
    const db = getDb();
    if (payload.role === 'admin') {
      const adminTv = db.adminAccount?.tokenVersion ?? db.adminAuth?.tokenVersion ?? 1;
      if (payload.tv !== adminTv) {
        res.status(401).json({ error: 'Sesi admin telah berakhir. Silakan masuk kembali.' });
        return;
      }
      if (!db.adminAccount && !db.adminAuth) {
        res.status(404).json({ error: 'Akun admin tidak ditemukan.' });
        return;
      }
      const matchesCurrent =
        (db.adminAccount && verifyPassword(currentPassword, db.adminAccount.salt, db.adminAccount.hash)) ||
        (db.adminAuth && verifyPassword(currentPassword, db.adminAuth.salt, db.adminAuth.hash));
      if (!matchesCurrent) {
        res.status(400).json({ error: 'Kata sandi saat ini tidak sesuai.' });
        return;
      }
      const { salt, hash } = hashPassword(newPassword);
      if (db.adminAccount) {
        db.adminAccount.salt = salt;
        db.adminAccount.hash = hash;
        db.adminAccount.updatedAt = new Date().toISOString();
      }
      if (db.adminAuth) {
        db.adminAuth.salt = salt;
        db.adminAuth.hash = hash;
      }
      saveDb();
      res.json({ ok: true });
      return;
    }
    const resp = db.respondents.find((r) => r.code.toUpperCase() === payload.subject.toUpperCase());
    if (!resp) {
      res.status(404).json({ error: 'Akun tidak ditemukan.' });
      return;
    }
    if (resp.status !== 'active' || (resp.tokenVersion ?? 1) !== payload.tv) {
      res.status(401).json({ error: 'Sesi pasien tidak aktif atau telah berakhir.' });
      return;
    }
    if (resp.passwordHash && resp.passwordSalt) {
      if (!verifyPassword(currentPassword, resp.passwordSalt, resp.passwordHash)) {
        res.status(400).json({ error: 'Kata sandi saat ini tidak sesuai.' });
        return;
      }
    }
    const { salt, hash } = hashPassword(newPassword);
    resp.passwordSalt = salt;
    resp.passwordHash = hash;
    saveDb();
    res.json({ ok: true });
  });

  return router;
}
