import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw) as Record<string, unknown>);
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function localApiDevPlugin(): Plugin {
  return {
    name: 'raildesk-local-api-dev',
    configureServer(server) {
      const env = loadEnv('development', process.cwd(), '');
      for (const [k, v] of Object.entries(env)) {
        if (process.env[k] === undefined) {
          process.env[k] = v;
        }
      }

      server.middlewares.use(async (req, res, next) => {
        const urlPath = (req.url || '').split('?')[0];
        if (!urlPath.startsWith('/api/')) {
          next();
          return;
        }

        const routeName = urlPath.replace(/^\/api\//, '').replace(/[^a-zA-Z0-9_-]/g, '');
        const handlerFile = path.resolve(process.cwd(), 'api', `${routeName}.js`);
        if (!fs.existsSync(handlerFile)) {
          res.statusCode = 404;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Endpoint not found.' }));
          return;
        }

        try {
          const parsedBody =
            req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH'
              ? await readJsonBody(req)
              : {};

          const mod = await server.ssrLoadModule(handlerFile);
          const handler = mod.default as (
            r: IncomingMessage & { body?: unknown },
            s: ServerResponse & {
              status: (code: number) => typeof s;
              json: (data: unknown) => void;
            }
          ) => Promise<void>;

          const reqWithBody = Object.assign(req, { body: parsedBody });
          const resHelpers = Object.assign(res, {
            status(code: number) {
              res.statusCode = code;
              return resHelpers;
            },
            json(data: unknown) {
              if (!res.headersSent) {
                res.setHeader('Content-Type', 'application/json; charset=utf-8');
              }
              res.end(JSON.stringify(data));
            },
          });

          await handler(reqWithBody, resHelpers);
        } catch (err) {
          if (!res.headersSent) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(
              JSON.stringify({
                error:
                  err instanceof Error
                    ? err.message
                    : 'Unable to complete the request right now.',
              })
            );
          }
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localApiDevPlugin()],
  optimizeDeps: {
    exclude: ['pdfjs-dist'],
  },
});
