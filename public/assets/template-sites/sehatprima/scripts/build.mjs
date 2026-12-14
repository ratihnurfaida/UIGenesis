import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const publicAssetsDir = path.join(rootDir, 'public', 'assets');
const distDir = path.join(rootDir, 'dist');

fs.mkdirSync(publicAssetsDir, { recursive: true });
fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

// 1. Compile Tailwind CSS v4 without Vite
const tailwindBin = path.join(
  rootDir,
  'node_modules',
  '.bin',
  process.platform === 'win32' ? 'tailwindcss.cmd' : 'tailwindcss',
);

execFileSync(
  tailwindBin,
  ['-i', path.join(rootDir, 'src', 'index.css'), '-o', path.join(publicAssetsDir, 'styles.css'), '--minify'],
  { cwd: rootDir, stdio: 'inherit' },
);

// 2. Bundle client TypeScript with esbuild
await esbuild.build({
  entryPoints: [path.join(rootDir, 'src', 'client.ts')],
  bundle: true,
  minify: true,
  sourcemap: false,
  format: 'iife',
  target: ['es2022'],
  outfile: path.join(publicAssetsDir, 'client.js'),
});

// 3. Copy index.html, public/, and src/assets/ into dist/
fs.copyFileSync(path.join(rootDir, 'index.html'), path.join(distDir, 'index.html'));
fs.cpSync(path.join(rootDir, 'public'), path.join(distDir, 'public'), {
  recursive: true,
  force: true,
});

const srcAssetsDir = path.join(rootDir, 'src', 'assets');
if (fs.existsSync(srcAssetsDir)) {
  fs.cpSync(srcAssetsDir, path.join(distDir, 'src', 'assets'), {
    recursive: true,
    force: true,
  });
}

// 4. Bundle Express server with esbuild
await esbuild.build({
  entryPoints: [path.join(rootDir, 'server.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  packages: 'external',
  target: ['node20'],
  outfile: path.join(distDir, 'server.js'),
});

console.log('Build completed successfully (Express + esbuild + Tailwind CLI, no Vite).');
