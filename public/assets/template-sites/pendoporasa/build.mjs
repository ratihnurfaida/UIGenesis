import fs from 'fs';
import path from 'path';
import * as esbuild from 'esbuild';
import { compile } from '@tailwindcss/node';
import { Scanner } from '@tailwindcss/oxide';

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');
const distAssetsDir = path.join(distDir, 'assets');

export async function buildApp({ minify = true } = {}) {
  fs.mkdirSync(distAssetsDir, { recursive: true });

  // 1. Bundle TypeScript + React client with esbuild (no Vite)
  await esbuild.build({
    entryPoints: [path.join(rootDir, 'src', 'main.tsx')],
    bundle: true,
    format: 'esm',
    minify,
    sourcemap: !minify,
    target: ['es2020'],
    outfile: path.join(distAssetsDir, 'app.js'),
    jsx: 'automatic',
    plugins: [
      {
        name: 'skip-css-in-js-bundle',
        setup(build) {
          build.onLoad({ filter: /\.css$/ }, () => ({ contents: '', loader: 'js' }));
        },
      },
    ],
    define: {
      'process.env.NODE_ENV': JSON.stringify(minify ? 'production' : 'development'),
    },
  });

  // 2. Compile Tailwind v4 CSS via @tailwindcss/node + @tailwindcss/oxide
  const cssInputPath = path.join(rootDir, 'src', 'index.css');
  const cssInput = fs.readFileSync(cssInputPath, 'utf-8');
  const scanner = new Scanner({
    sources: [
      { base: rootDir, pattern: 'src/**/*.{ts,tsx}', negated: false },
      { base: rootDir, pattern: 'index.html', negated: false },
    ],
  });
  const candidates = scanner.scan();
  const compiler = await compile(cssInput, {
    base: path.dirname(cssInputPath),
    onDependency: () => {},
  });
  const compiledCss = compiler.build(candidates);
  fs.writeFileSync(path.join(distAssetsDir, 'app.css'), compiledCss, 'utf-8');

  // 3. Copy index.html and static assets into dist/
  fs.copyFileSync(path.join(rootDir, 'index.html'), path.join(distDir, 'index.html'));

  const srcImagesDir = path.join(rootDir, 'src', 'assets');
  const distSrcImagesDir = path.join(distDir, 'src', 'assets');
  if (fs.existsSync(srcImagesDir)) {
    fs.cpSync(srcImagesDir, distSrcImagesDir, { recursive: true, force: true });
  }

  const publicDir = path.join(rootDir, 'public');
  if (fs.existsSync(publicDir)) {
    fs.cpSync(publicDir, distDir, { recursive: true, force: true });
  }
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);

if (isDirectExecution) {
  buildApp({ minify: true })
    .then(() => {
      console.log('Build selesai tanpa Vite: dist/assets/app.js & dist/assets/app.css');
    })
    .catch((err) => {
      console.error('Build gagal:', err);
      process.exit(1);
    });
}
