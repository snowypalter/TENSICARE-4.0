import express from 'express';
import helmet from 'helmet';
import zlib from 'zlib';
import { createAuthRouter } from './routes/auth.ts';
import { createPatientRouter } from './routes/patient.ts';
import { createChatRouter } from './routes/chat.ts';
import { createAdminRouter } from './routes/admin.ts';
import { createPortalRouter } from './routes/portal.ts';

function gzipMiddleware(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  const reqPath = (req.path || req.url || '').toLowerCase();
  if (
    req.method === 'HEAD' ||
    !acceptEncoding.includes('gzip') ||
    req.headers.range ||
    /\.(?:mp4|webm|jpg|jpeg|png|gif|webp|avif|ico|woff2?|ttf|pdf|zip|xlsx)$/i.test(reqPath) ||
    reqPath.includes('/export/') ||
    reqPath.includes('/download') ||
    reqPath.includes('/stream')
  ) {
    next();
    return;
  }

  const origWrite = res.write.bind(res);
  const origEnd = res.end.bind(res);
  const chunks: Buffer[] = [];
  let bypassed = false;

  const isCompressible = (): boolean => {
    if (res.getHeader('content-encoding')) return false;
    const ct = String(res.getHeader('content-type') || '');
    return /text\/|application\/(?:json|javascript|xml|manifest\+json)|image\/svg\+xml/i.test(ct);
  };

  res.write = ((chunk: unknown, encoding?: unknown, cb?: unknown) => {
    if (bypassed || (!res.headersSent && !isCompressible() && chunks.length === 0 && res.getHeader('content-type'))) {
      bypassed = true;
      return (origWrite as (...args: unknown[]) => boolean)(chunk, encoding, cb);
    }
    if (chunk !== undefined && chunk !== null) {
      chunks.push(
        Buffer.isBuffer(chunk)
          ? chunk
          : Buffer.from(String(chunk), typeof encoding === 'string' ? (encoding as BufferEncoding) : 'utf-8')
      );
    }
    if (typeof encoding === 'function') encoding();
    if (typeof cb === 'function') cb();
    return true;
  }) as typeof res.write;

  res.end = ((chunk?: unknown, encoding?: unknown, cb?: unknown) => {
    if (bypassed || res.headersSent) {
      return (origEnd as (...args: unknown[]) => express.Response)(chunk, encoding, cb);
    }
    if (chunk !== undefined && chunk !== null && typeof chunk !== 'function') {
      chunks.push(
        Buffer.isBuffer(chunk)
          ? chunk
          : Buffer.from(String(chunk), typeof encoding === 'string' ? (encoding as BufferEncoding) : 'utf-8')
      );
    }
    const raw = Buffer.concat(chunks);
    const doneCb =
      typeof chunk === 'function' ? chunk : typeof encoding === 'function' ? encoding : typeof cb === 'function' ? cb : undefined;

    if (res.statusCode === 204 || res.statusCode === 304 || !isCompressible() || raw.length < 1024) {
      if (raw.length > 0 && res.statusCode !== 204 && res.statusCode !== 304 && !res.getHeader('content-length')) {
        res.setHeader('Content-Length', raw.length);
      }
      return (origEnd as (...args: unknown[]) => express.Response)(raw, doneCb);
    }

    try {
      const compressed = zlib.gzipSync(raw, { level: zlib.constants.Z_BEST_SPEED });
      res.setHeader('Content-Encoding', 'gzip');
      res.setHeader('Vary', 'Accept-Encoding');
      res.setHeader('Content-Length', compressed.length);
      return (origEnd as (...args: unknown[]) => express.Response)(compressed, doneCb);
    } catch {
      return (origEnd as (...args: unknown[]) => express.Response)(raw, doneCb);
    }
  }) as typeof res.end;

  next();
}

export function createApp() {
  const app = express();

  // Trust immediate reverse-proxy hop (Cloud Run / AI Studio) for accurate req.ip and rate limiting
  app.set('trust proxy', 1);

  // Compress text, JS, CSS, JSON, and SVG payloads for faster page loads
  app.use(gzipMiddleware);

  // Security headers compatible with iframe embedding in AI Studio / Cloud Run
  app.use(
    helmet({
      contentSecurityPolicy: false,
      frameguard: false,
      crossOriginEmbedderPolicy: false,
      crossOriginOpenerPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use('/api/admin/books/upload', express.json({ limit: '25mb' }));
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timezone: 'Asia/Jakarta' });
  });

  app.use('/api/auth', createAuthRouter());
  app.use('/api', createPatientRouter());
  app.use('/api/chat', createChatRouter());
  app.use('/api/admin', createAdminRouter());
  app.use('/api/portal', createPortalRouter());

  // JSON 404 handler for unknown API routes
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Endpoint API tidak ditemukan.' });
  });

  // Safe Express error handler so malformed payloads or runtime errors never drop sockets
  app.use(
    (
      err: unknown,
      req: express.Request,
      res: express.Response,
      next: express.NextFunction
    ) => {
      if (res.headersSent) {
        next(err);
        return;
      }
      if (req.path.startsWith('/api')) {
        res.status(500).json({ error: 'Terjadi gangguan sementara pada server.' });
        return;
      }
      res.status(500).type('text/plain').send('Internal Server Error');
    }
  );

  return app;
}
