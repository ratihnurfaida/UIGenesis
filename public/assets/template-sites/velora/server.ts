import express from 'express';
import fs from 'fs';
import path from 'path';
import { buildApp } from './build.ts';

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT || 3000);
  const rootDir = process.cwd();
  const distDir = path.resolve(rootDir, 'dist');

  await buildApp();

  app.use('/assets', express.static(path.resolve(distDir, 'assets')));
  app.use('/src/assets', express.static(path.resolve(rootDir, 'src/assets')));
  app.use(express.static(path.resolve(rootDir, 'public')));

  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/assets/') || req.path.startsWith('/src/assets/')) {
      return next();
    }
    const indexPath = path.resolve(distDir, 'index.html');
    if (fs.existsSync(indexPath)) {
      res.sendFile(indexPath);
    } else {
      res.status(404).send('Application not built.');
    }
  });

  app.listen(port, '0.0.0.0', () => {
    console.log(`Velora Express server running at http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Express server:', err);
  process.exit(1);
});
