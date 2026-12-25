import 'dotenv/config';
import http from 'http';
import express from 'express';
import path from 'path';
import { createApp } from './server/app.ts';
import { getSigningSecret } from './server/auth.ts';
import { initPersistentStore } from './server/repositories/store.ts';

const PORT = Number(process.env.PORT || 3000);

async function startServer() {
  // Ensure a strong signing secret exists (uses env SESSION_SECRET if >=32 chars, or persisted CSPRNG key)
  getSigningSecret();

  // Hydrate repository store on boot (PostgreSQL persistent snapshot if configured, else hardened local JSON)
  await initPersistentStore();

  const app = createApp();
  const httpServer = http.createServer(app);
  // Align Node keep-alive timeouts above nginx/Cloud Run idle timeouts to prevent premature socket closes
  httpServer.keepAliveTimeout = 65000;
  httpServer.headersTimeout = 66000;

  if (process.env.NODE_ENV !== 'production') {
    if (process.env.DISABLE_HMR === undefined) {
      process.env.DISABLE_HMR = 'true';
    }
    const hmrEnabled = process.env.DISABLE_HMR !== 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrEnabled ? { server: httpServer } : false,
        ws: hmrEnabled ? { server: httpServer } : false,
        allowedHosts: true,
      },
      appType: 'spa',
    });
    if (!hmrEnabled) {
      app.get('/@vite/client', async (_req, res, next) => {
        try {
          const result = await vite.transformRequest('/@vite/client');
          if (!result) {
            next();
            return;
          }
          // Vite 8 still emits WebSocket auto-connect to port 24678 even when hmr/ws are false.
          // Keep transport.connect() so isConnected becomes true (avoiding SendBeforeConnectError),
          // while skipping the actual WebSocket connection and guarding send().
          const patched = result.code
            .replace('console.debug("[vite] connecting...");', '')
            .replace('setupForwardConsoleHandler(transport, forwardConsole);', '')
            .replace('await wsTransport.connect(handlers);', 'return;')
            .replace(
              'else throw new SendBeforeConnectError("send was called before connect");',
              'else return;'
            )
            .replace(
              'ws.send(JSON.stringify(data));',
              'if (ws && ws.readyState === ws.OPEN) ws.send(JSON.stringify(data));'
            );
          res.setHeader('Cache-Control', 'no-cache');
          res.type('text/javascript').send(patched);
        } catch (err) {
          next(err);
        }
      });
    }
    // Ensure any stale production Service Worker on the same origin is cleanly removed in dev mode
    app.get('/sw.js', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res
        .type('application/javascript')
        .send(
          `self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>{e.waitUntil((async()=>{try{const ks=await caches.keys();await Promise.all(ks.map(k=>caches.delete(k)));}catch{}try{await self.registration.unregister();}catch{}const cs=await self.clients.matchAll({type:'window'});for(const c of cs){c.navigate(c.url);}})());});`
        );
    });
    app.get('/registerSW.js', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res
        .type('application/javascript')
        .send(
          `if('serviceWorker' in navigator){navigator.serviceWorker.getRegistrations().then(rs=>Promise.all(rs.map(r=>r.unregister()))).catch(()=>{});}if('caches' in window){caches.keys().then(ks=>Promise.all(ks.map(k=>caches.delete(k)))).catch(()=>{});}`
        );
    });
    app.get('/manifest.webmanifest', (_req, res) => {
      res.type('application/manifest+json').json({
        id: '/',
        name: 'TensiCare — Pahami · Kendalikan · Hidup Lebih Sehat',
        short_name: 'TensiCare',
        description:
          'Platform edukasi hipertensi, katalog informasi obat antihipertensi, serta pemantau tensi dan alarm obat harian.',
        theme_color: '#203253',
        background_color: '#F5F6F3',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        icons: [
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      });
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => {
          const base = path.basename(filePath);
          if (base === 'sw.js' || base === 'registerSW.js') {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          } else if (base === 'index.html' || base === 'manifest.webmanifest') {
            res.setHeader('Cache-Control', 'no-cache');
          } else if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else {
            res.setHeader('Cache-Control', 'public, max-age=604800');
          }
        },
      })
    );
    app.get('*', (req, res) => {
      const reqPath = req.path || '';
      if (
        /^\/(?:assets|src\/assets|video|_aistudio|__)/.test(reqPath) ||
        /\.(?:js|mjs|cjs|css|map|png|jpg|jpeg|gif|webp|avif|svg|ico|woff2?|ttf|mp4|webm|pdf|xlsx|json|webmanifest)$/i.test(
          reqPath
        )
      ) {
        res.status(404).type('text/plain').send('Not Found');
        return;
      }
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`TENSI CARE server listening on http://localhost:${PORT}`);
  });
}

startServer();
