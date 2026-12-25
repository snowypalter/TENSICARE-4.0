import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type { Request, Response, NextFunction } from 'express';
import { getDataDir, getDb, isTokenRevoked } from './repositories/store.ts';

const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');
let cachedSecretDir: string | null = null;
let cachedRuntimeSecret: string | null = null;
let warnedMissingProdSecret = false;

export const SESSION_COOKIE_NAME = 'tensicare_session';
const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

export function getSigningSecret(): string {
  const configured = (process.env.SESSION_SECRET || '').trim();
  if (configured.length >= 32) {
    return configured;
  }

  const dataDir = getDataDir();
  if (cachedRuntimeSecret && cachedSecretDir === dataDir) {
    return cachedRuntimeSecret;
  }

  if (process.env.NODE_ENV === 'production' && !warnedMissingProdSecret) {
    warnedMissingProdSecret = true;
    console.warn(
      '[auth] SESSION_SECRET env tidak ditemukan/kurang dari 32 karakter; menggunakan secret acak server yang tersimpan aman.'
    );
  }

  try {
    const secretFile = path.resolve(dataDir, '.session-secret');
    if (fs.existsSync(secretFile)) {
      const stored = fs.readFileSync(secretFile, 'utf-8').trim();
      if (stored.length >= 32) {
        cachedSecretDir = dataDir;
        cachedRuntimeSecret = stored;
        return stored;
      }
    }

    fs.mkdirSync(dataDir, { recursive: true });
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(secretFile, generated, { encoding: 'utf-8', mode: 0o600 });
    cachedSecretDir = dataDir;
    cachedRuntimeSecret = generated;
    return generated;
  } catch {
    cachedSecretDir = dataDir;
    cachedRuntimeSecret = EPHEMERAL_FALLBACK_SECRET;
    return EPHEMERAL_FALLBACK_SECRET;
  }
}

export interface TokenPayload {
  jti: string;
  role: 'respondent' | 'admin';
  subject: string; // respondent code or 'admin'
  tv: number; // tokenVersion for session invalidation
  exp: number;
}

export function signToken(
  payload: Omit<TokenPayload, 'exp' | 'jti'>,
  ttlMs = TOKEN_TTL_MS
): string {
  const full: TokenPayload = {
    jti: crypto.randomUUID(),
    ...payload,
    exp: Date.now() + ttlMs,
  };
  const encoded = Buffer.from(JSON.stringify(full), 'utf-8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${signature}`;
}

export function verifyToken(token: string | undefined): TokenPayload | null {
  if (!token || !token.includes('.')) {
    return null;
  }
  const [encoded, signature] = token.split('.');
  if (!encoded || !signature) {
    return null;
  }
  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(signature);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as TokenPayload;
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    if (parsed.role !== 'respondent' && parsed.role !== 'admin') {
      return null;
    }
    if (!parsed.jti || isTokenRevoked(parsed.jti)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function parseCookieValue(cookieHeader: string | undefined, name: string): string | undefined {
  if (!cookieHeader) return undefined;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return undefined;
}

export function extractAuthToken(req: Request): { token?: string; source: 'bearer' | 'cookie' | 'none' } {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice('Bearer '.length).trim();
    if (bearer && bearer !== 'cookie-session' && bearer !== 'null' && bearer !== 'undefined') {
      return { token: bearer, source: 'bearer' };
    }
  }
  const cookieToken = parseCookieValue(req.headers.cookie, SESSION_COOKIE_NAME);
  if (cookieToken) {
    return { token: cookieToken, source: 'cookie' };
  }
  return { source: 'none' };
}

export function isCookieCsrfSafe(req: Request): boolean {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return true;
  }
  if (req.headers['x-requested-with']) {
    return true;
  }
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '').toString().split(',')[0].trim();
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      return originHost === host;
    } catch {
      return false;
    }
  }
  return false;
}

export function setSessionCookie(res: Response, token: string): void {
  const maxAgeSec = Math.floor(TOKEN_TTL_MS / 1000);
  // Emit HttpOnly; Secure; SameSite=None; Partitioned when served over HTTPS or proxy;
  // in plain HTTP localhost supertest/local dev, browsers accept Secure on localhost or non-Secure fallback
  const isHttpsOrProxy =
    process.env.NODE_ENV === 'production' || Boolean(process.env.APP_URL && process.env.APP_URL.startsWith('https://'));
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAgeSec}`,
    ...(isHttpsOrProxy ? ['Secure', 'SameSite=None', 'Partitioned'] : ['SameSite=Lax']),
  ];
  res.setHeader('Set-Cookie', attrs.join('; '));
}

export function clearSessionCookie(res: Response): void {
  const isHttpsOrProxy =
    process.env.NODE_ENV === 'production' || Boolean(process.env.APP_URL && process.env.APP_URL.startsWith('https://'));
  const attrs = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
    ...(isHttpsOrProxy ? ['Secure', 'SameSite=None', 'Partitioned'] : ['SameSite=Lax']),
  ];
  res.setHeader('Set-Cookie', attrs.join('; '));
}

export function hashPassword(password: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

export function verifyPassword(password: string, salt: string, storedHashHex: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const stored = Buffer.from(storedHashHex, 'hex');
  if (derived.length !== stored.length) {
    return false;
  }
  return crypto.timingSafeEqual(derived, stored);
}

export function verifyConstantTimeString(input: string, target: string): boolean {
  const a = Buffer.from(input, 'utf-8');
  const b = Buffer.from(target, 'utf-8');
  if (a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

export interface AuthedRequest extends Request {
  auth?: TokenPayload;
  rawToken?: string;
}

function authenticateRequest(req: AuthedRequest, res: Response): TokenPayload | null {
  const { token, source } = extractAuthToken(req);
  if (source === 'cookie' && !isCookieCsrfSafe(req)) {
    res.status(403).json({ error: 'Permintaan lintas-origin tidak diizinkan.' });
    return null;
  }
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Sesi tidak valid atau telah berakhir. Silakan masuk kembali.' });
    return null;
  }
  req.rawToken = token;
  return payload;
}

export function requireRespondentAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const payload = authenticateRequest(req, res);
  if (!payload) return;
  if (payload.role !== 'respondent') {
    res.status(403).json({ error: 'Endpoint ini khusus untuk sesi responden.' });
    return;
  }
  const db = getDb();
  const resp = db.respondents.find((r) => r.code.toUpperCase() === payload.subject.toUpperCase());
  if (!resp || resp.status !== 'active' || (resp.tokenVersion ?? 1) !== payload.tv) {
    res.status(401).json({ error: 'Kode responden tidak aktif atau sesi telah dicabut.' });
    return;
  }
  req.auth = payload;
  next();
}

export function requireConsentedPatient(req: AuthedRequest, res: Response, next: NextFunction): void {
  const payload = authenticateRequest(req, res);
  if (!payload) return;

  const db = getDb();
  if (payload.role === 'admin') {
    const adminTv = db.adminAccount?.tokenVersion ?? db.adminAuth?.tokenVersion ?? 1;
    if (payload.tv !== adminTv) {
      res.status(401).json({ error: 'Sesi admin telah dicabut. Silakan masuk kembali.' });
      return;
    }
    req.auth = payload;
    next();
    return;
  }

  const resp = db.respondents.find((r) => r.code.toUpperCase() === payload.subject.toUpperCase());
  if (!resp || resp.status !== 'active' || (resp.tokenVersion ?? 1) !== payload.tv) {
    res.status(401).json({ error: 'Kode responden tidak aktif atau sesi telah dicabut.' });
    return;
  }
  if (!resp.consented) {
    res.status(403).json({
      error: 'Persetujuan penelitian diperlukan sebelum mengakses konten pasien.',
      requiresConsent: true,
    });
    return;
  }
  req.auth = payload;
  next();
}

export function requireAdminAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const payload = authenticateRequest(req, res);
  if (!payload) return;
  if (payload.role !== 'admin') {
    res.status(403).json({ error: 'Akses ditolak. Otorisasi administrator diperlukan.' });
    return;
  }
  const db = getDb();
  const adminTv = db.adminAccount?.tokenVersion ?? db.adminAuth?.tokenVersion ?? 1;
  if (payload.tv !== adminTv) {
    res.status(401).json({ error: 'Sesi admin telah dicabut. Silakan masuk kembali.' });
    return;
  }
  req.auth = payload;
  next();
}
