import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import * as esbuild from 'esbuild';

const rootDir = process.cwd();
const outDir = path.join(rootDir, 'dist', 'public');
const assetsOutDir = path.join(outDir, 'assets');

export async function buildClientAssets(isProd = false) {
  fs.mkdirSync(assetsOutDir, { recursive: true });

  // 1. Bundle client TypeScript/React with esbuild (zero Vite)
  await esbuild.build({
    entryPoints: [path.join(rootDir, 'src', 'main.tsx')],
    bundle: true,
    minify: isProd,
    sourcemap: !isProd,
    format: 'esm',
    target: ['es2022'],
    jsx: 'automatic',
    outfile: path.join(assetsOutDir, 'app.js'),
    define: {
      'process.env.NODE_ENV': JSON.stringify(isProd ? 'production' : 'development'),
    },
  });

  // 2. Compile Tailwind CSS v4 with @tailwindcss/cli (zero Vite)
  const tailwindBin = path.join(rootDir, 'node_modules', '.bin', 'tailwindcss');
  const cssArgs = [
    '-i',
    path.join(rootDir, 'src', 'index.css'),
    '-o',
    path.join(assetsOutDir, 'styles.css'),
  ];
  if (isProd) {
    cssArgs.push('--minify');
  }
  execFileSync(tailwindBin, cssArgs, { stdio: 'inherit' });

  // 3. Copy index.html and generated src/assets into dist/public
  fs.copyFileSync(path.join(rootDir, 'index.html'), path.join(outDir, 'index.html'));

  const srcAssets = path.join(rootDir, 'src', 'assets');
  const destAssets = path.join(outDir, 'src', 'assets');
  if (fs.existsSync(srcAssets)) {
    fs.cpSync(srcAssets, destAssets, { recursive: true, force: true });
  }
}

const isCliEntry = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);
if (isCliEntry) {
  const isProd = process.argv.includes('--prod');
  buildClientAssets(isProd)
    .then(() => {
      console.log('Build completed without Vite.');
    })
    .catch((err) => {
      console.error('Build failed:', err);
      process.exit(1);
    });
}
