import { isIP } from 'net';
import type { Request } from 'express';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';

function parseRfc7239ForwardedIp(forwardedHeader: string | string[] | undefined): string | null {
  const raw = Array.isArray(forwardedHeader) ? forwardedHeader[0] : forwardedHeader;
  if (!raw) return null;

  const entries = raw.split(',');
  const latest = entries[entries.length - 1] || '';
  const match = latest.match(/for=(?:"\[?([^\];"]+)\]?"|\[?([^;\s,\]]+)\]?)/i);
  const candidate = (match?.[1] || match?.[2] || '').trim();
  if (!candidate || candidate.toLowerCase() === 'unknown' || candidate.startsWith('_')) {
    return null;
  }

  const ipv4WithPort = candidate.match(/^(\d{1,3}(?:\.\d{1,3}){3}):\d+$/);
  const cleanIp = ipv4WithPort ? ipv4WithPort[1] : candidate;
  return isIP(cleanIp) !== 0 ? cleanIp : null;
}

export function getRateLimitClientKey(req: Request): string {
  const rawIp =
    req.ip && req.ip !== req.socket?.remoteAddress
      ? req.ip
      : parseRfc7239ForwardedIp(req.headers.forwarded) || req.ip || '127.0.0.1';
  return ipKeyGenerator(rawIp);
}

export function createAuthRateLimiter(maxAttempts = 20, windowMs = 15 * 60 * 1000) {
  return rateLimit({
    windowMs,
    max: maxAttempts,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: getRateLimitClientKey,
    message: {
      error: 'Terlalu banyak percobaan masuk. Silakan tunggu beberapa menit sebelum mencoba lagi.',
    },
  });
}

export function createChatRateLimiter(maxRequests = 30, windowMs = 10 * 60 * 1000) {
  return rateLimit({
    windowMs,
    max: maxRequests,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: getRateLimitClientKey,
    message: {
      error: 'Batas permintaan Tanya AI sementara tercapai. Silakan tunggu sebentar sebelum mengirim pertanyaan baru.',
    },
  });
}

// Brute-force lockout tracker specifically for Admin login attempts
interface LockoutEntry {
  failures: number;
  lockedUntil: number | null;
}

const adminLockouts = new Map<string, LockoutEntry>();
const MAX_ADMIN_FAILURES = 5;
const LOCKOUT_DURATION_MS = 5 * 60 * 1000;

export function checkAdminLockout(clientKey: string): { locked: boolean; retryAfterSec: number } {
  const entry = adminLockouts.get(clientKey);
  if (!entry || !entry.lockedUntil) {
    return { locked: false, retryAfterSec: 0 };
  }
  const now = Date.now();
  if (entry.lockedUntil <= now) {
    adminLockouts.delete(clientKey);
    return { locked: false, retryAfterSec: 0 };
  }
  return {
    locked: true,
    retryAfterSec: Math.ceil((entry.lockedUntil - now) / 1000),
  };
}

export function recordAdminFailure(clientKey: string): { locked: boolean; remainingAttempts: number } {
  const current = adminLockouts.get(clientKey) || { failures: 0, lockedUntil: null };
  current.failures += 1;
  if (current.failures >= MAX_ADMIN_FAILURES) {
    current.lockedUntil = Date.now() + LOCKOUT_DURATION_MS;
    adminLockouts.set(clientKey, current);
    return { locked: true, remainingAttempts: 0 };
  }
  adminLockouts.set(clientKey, current);
  return { locked: false, remainingAttempts: MAX_ADMIN_FAILURES - current.failures };
}

export function clearAdminFailures(clientKey: string): void {
  adminLockouts.delete(clientKey);
}

export function resetAllAdminLockoutsForTest(): void {
  adminLockouts.clear();
}
