import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { compileTailwindCss } from './build';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  if (!isProduction) {
    try {
      const { candidatesCount, bytes } = await compileTailwindCss(
        path.resolve(__dirname, 'public/styles.css')
      );
      console.log(`[server] Tailwind CSS ready (${candidatesCount} classes, ${bytes} bytes)`);
    } catch (err) {
      console.error('[server] Warning: CSS compilation error:', err);
    }
  }

  const app = express();
  app.disable('x-powered-by');

  const distDir = path.resolve(__dirname, 'dist');
  const publicDir = path.resolve(__dirname, 'public');
  const staticRoot =
    isProduction && fs.existsSync(path.join(distDir, 'index.html')) ? distDir : publicDir;

  const assetsDir =
    isProduction && fs.existsSync(path.join(distDir, 'src/assets'))
      ? path.join(distDir, 'src/assets')
      : path.resolve(__dirname, 'src/assets');

  app.use(
    '/src/assets',
    express.static(assetsDir, {
      maxAge: isProduction ? '7d' : 0,
    })
  );

  app.use(
    express.static(staticRoot, {
      maxAge: isProduction ? '1h' : 0,
      extensions: ['html'],
    })
  );

  // SPA hash-router fallback
  app.get('*', (_req, res) => {
    res.sendFile(path.join(staticRoot, 'index.html'));
  });

  app.listen(PORT, HOST, () => {
    console.log(`[server] Hollr static app running without Vite at http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[server] Fatal startup error:', err);
  process.exit(1);
});
