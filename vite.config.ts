import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function pvpApiDevPlugin(): Plugin {
  return {
    name: 'pvp-api-dev-middleware',
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), '');
      for (const [k, v] of Object.entries(env)) {
        if (process.env[k] === undefined) {
          process.env[k] = v;
        }
      }

      server.middlewares.use(async (req, res, next) => {
        const rawUrl = req.url || '';
        const pathname = rawUrl.split('?')[0];
        let modPath: string | null = null;
        if (pathname === '/api/pvp/room') modPath = '/api/pvp/room.ts';
        else if (pathname === '/api/pvp/queue') modPath = '/api/pvp/queue.ts';
        else if (pathname === '/api/pvp/stream') modPath = '/api/pvp/stream.ts';
        else if (pathname === '/api/coop/room') modPath = '/api/coop/room.ts';
        else if (pathname === '/api/coop/stream') modPath = '/api/coop/stream.ts';
        if (!modPath) {
          next();
          return;
        }

        try {
          const mod = await server.ssrLoadModule(modPath);
          const method = (req.method || 'GET').toUpperCase();
          const handler = mod[method] as ((r: Request) => Promise<Response>) | undefined;
          if (!handler) {
            res.statusCode = 405;
            res.end(JSON.stringify({ ok: false, error: 'METHOD_NOT_ALLOWED' }));
            return;
          }

          const abortController = new AbortController();
          res.on('close', () => {
            if (!res.writableEnded) abortController.abort();
          });

          const host = req.headers.host || 'localhost:5173';
          const fullUrl = `http://${host}${rawUrl}`;
          const headers = new Headers();
          for (const [k, v] of Object.entries(req.headers)) {
            if (typeof v === 'string') headers.set(k, v);
            else if (Array.isArray(v)) headers.set(k, v.join(', '));
          }

          let bodyBuf: Buffer | undefined;
          if (method !== 'GET' && method !== 'HEAD') {
            const chunks: Buffer[] = [];
            for await (const chunk of req) {
              chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
            }
            bodyBuf = Buffer.concat(chunks);
          }

          const webReq = new Request(fullUrl, {
            method,
            headers,
            body: bodyBuf && bodyBuf.length > 0 ? new Uint8Array(bodyBuf) : undefined,
            signal: abortController.signal,
          });

          const webRes = await handler(webReq);
          res.statusCode = webRes.status;
          webRes.headers.forEach((value, key) => {
            res.setHeader(key, value);
          });

          const isSse = (webRes.headers.get('content-type') || '').includes('text/event-stream');
          if (isSse) {
            res.flushHeaders();
          }

          if (webRes.body) {
            const reader = webRes.body.getReader();
            while (true) {
              const { done, value } = await reader.read();
              if (done || res.writableEnded || res.destroyed) break;
              res.write(Buffer.from(value));
            }
          }
          if (!res.writableEnded) res.end();
        } catch (err) {
          console.error('[pvpApiDevPlugin]', err);
          if (!res.headersSent) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
          }
          if (!res.writableEnded) {
            res.end(JSON.stringify({ ok: false, error: 'DEV_API_ERROR' }));
          }
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), pvpApiDevPlugin()],
});
