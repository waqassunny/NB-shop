/// <reference types="node" />
import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { fileURLToPath } from 'url';
import { createAdminRouter, createCatalogRouter } from './server/adminRoutes.ts';
import { createChatRouter } from './server/chatRoutes.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = process.env.NODE_ENV === 'production' ? Number(process.env.PORT) || 3000 : 3000;

/**
 * Standard browser security headers.
 * Omits X-Frame-Options intentionally so embedded preview environments continue working cleanly.
 */
function securityHeadersMiddleware(req: Request, res: Response, next: NextFunction) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('X-DNS-Prefetch-Control', 'on');
  if (
    process.env.NODE_ENV === 'production' ||
    String(req.headers['x-forwarded-proto'] || '').includes('https')
  ) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
}

const COMPRESSIBLE_EXT_MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

/** Lightweight gzip compression for JSON API responses without extra dependencies. */
function gzipJsonMiddleware(req: Request, res: Response, next: NextFunction) {
  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  if (!acceptEncoding.includes('gzip')) {
    next();
    return;
  }

  const origJson = res.json.bind(res);
  res.json = (body: unknown) => {
    if (res.headersSent || res.writableEnded) {
      return res;
    }
    let jsonStr: string | undefined;
    try {
      jsonStr = JSON.stringify(body);
    } catch {
      return origJson(body);
    }
    if (typeof jsonStr !== 'string') {
      return origJson(body);
    }
    const payload = Buffer.from(jsonStr, 'utf8');
    if (payload.length < 1024) {
      return origJson(body);
    }
    zlib.gzip(payload, (err, compressed) => {
      if (res.writableEnded) return;
      if (err) {
        if (!res.headersSent) {
          origJson(body);
        }
        return;
      }
      if (!res.headersSent) {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Content-Encoding', 'gzip');
        res.setHeader('Vary', 'Accept-Encoding');
        res.setHeader('Content-Length', String(compressed.length));
      }
      res.end(compressed);
    });
    return res;
  };
  next();
}

function setStaticAssetCache(res: Response, filePath: string) {
  if (filePath.endsWith('.html')) {
    res.setHeader('Cache-Control', 'no-cache');
    return;
  }
  if (/\.(webp|png|jpe?g|svg|woff2?|ico)$/i.test(filePath)) {
    res.setHeader('Cache-Control', 'public, max-age=604800, stale-while-revalidate=86400');
    return;
  }
  if (/\.(js|css)$/i.test(filePath)) {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  }
  if (/\.(xml|txt)$/i.test(filePath)) {
    res.setHeader('Cache-Control', 'public, max-age=86400');
  }
}

/** Gzip middleware for static text assets (HTML, JS, CSS, SVG, XML, TXT) in production. */
function createStaticGzipMiddleware(distDir: string) {
  const resolvedBase = path.resolve(distDir);
  return (req: Request, res: Response, next: NextFunction) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      next();
      return;
    }
    const acceptEncoding = String(req.headers['accept-encoding'] || '');
    if (!acceptEncoding.includes('gzip')) {
      next();
      return;
    }
    const cleanPath = req.path === '/' ? '/index.html' : req.path;
    const ext = path.extname(cleanPath).toLowerCase();
    const mime = COMPRESSIBLE_EXT_MIME[ext];
    if (!mime) {
      next();
      return;
    }

    const relativeTarget = cleanPath.replace(/^\/+/, '');
    const filePath = path.resolve(resolvedBase, relativeTarget);
    if (!filePath.startsWith(resolvedBase + path.sep)) {
      next();
      return;
    }

    fs.stat(filePath, (statErr, stats) => {
      if (statErr || !stats.isFile() || stats.size < 512) {
        next();
        return;
      }
      fs.readFile(filePath, (readErr, raw) => {
        if (readErr || res.headersSent || res.writableEnded) {
          if (!res.headersSent) next();
          return;
        }
        zlib.gzip(raw, (err, compressed) => {
          if (err || res.headersSent || res.writableEnded) {
            if (!res.headersSent) next();
            return;
          }
          setStaticAssetCache(res, filePath);
          res.setHeader('Content-Type', mime);
          res.setHeader('Content-Encoding', 'gzip');
          res.setHeader('Vary', 'Accept-Encoding');
          res.setHeader('Content-Length', String(compressed.length));
          if (req.method === 'HEAD') {
            res.status(200).end();
            return;
          }
          res.status(200).end(compressed);
        });
      });
    });
  };
}

async function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(securityHeadersMiddleware);
  app.use(gzipJsonMiddleware);

  const smallJsonParser = express.json({ limit: '64kb' });
  app.use((req, res, next) => {
    if (
      req.path === '/api/admin/catalog/upload-image' ||
      req.path === '/api/admin/catalog/bulk-import'
    ) {
      next();
      return;
    }
    smallJsonParser(req, res, next);
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'naimal-book-shop' });
  });

  app.use('/api/admin', createAdminRouter());
  app.use('/api/catalog', createCatalogRouter());
  app.use('/api/chat', createChatRouter());

  // Fast caching for static image assets in dev mode as well
  app.use((req, res, next) => {
    if (/\.(webp|png|jpe?g|svg|ico)$/i.test(req.path)) {
      res.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=86400');
    }
    next();
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(createStaticGzipMiddleware(distDir));
    app.use(
      express.static(distDir, {
        maxAge: '7d',
        setHeaders: setStaticAssetCache,
      })
    );
    app.get('*', (req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      fs.readFile(indexHtml, (readErr, raw) => {
        if (readErr) {
          res.status(404).send('Build output not found. Run npm run build first.');
          return;
        }
        res.setHeader('Cache-Control', 'no-cache');
        const acceptEncoding = String(req.headers['accept-encoding'] || '');
        if (acceptEncoding.includes('gzip')) {
          zlib.gzip(raw, (err, compressed) => {
            if (err || res.headersSent || res.writableEnded) {
              if (!res.headersSent) res.sendFile(indexHtml);
              return;
            }
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.setHeader('Content-Encoding', 'gzip');
            res.setHeader('Vary', 'Accept-Encoding');
            res.setHeader('Content-Length', String(compressed.length));
            res.end(compressed);
          });
          return;
        }
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.end(raw);
      });
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Naimal Book Shop server running on http://0.0.0.0:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
