import { compile } from '@tailwindcss/node';
import { Scanner } from '@tailwindcss/oxide';
import esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';

export async function buildApp(): Promise<void> {
  const rootDir = process.cwd();
  const distDir = path.resolve(rootDir, 'dist');
  const distAssetsDir = path.resolve(distDir, 'assets');

  fs.mkdirSync(distAssetsDir, { recursive: true });

  // 1. Bundle React + TypeScript application with esbuild (no Vite; CSS compiled separately)
  await esbuild.build({
    entryPoints: [path.resolve(rootDir, 'src/main.tsx')],
    bundle: true,
    minify: process.env.NODE_ENV === 'production',
    sourcemap: process.env.NODE_ENV !== 'production',
    format: 'esm',
    target: ['es2020'],
    outfile: path.resolve(distAssetsDir, 'app.js'),
    jsx: 'automatic',
    define: {
      'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV || 'development'),
    },
    plugins: [
      {
        name: 'ignore-css-imports',
        setup(build) {
          build.onResolve({ filter: /\.css$/ }, (args) => ({
            path: args.path,
            namespace: 'ignore-css',
          }));
          build.onLoad({ filter: /.*/, namespace: 'ignore-css' }, () => ({
            contents: '',
            loader: 'js',
          }));
        },
      },
    ],
  });

  // 2. Compile Tailwind CSS v4 with @tailwindcss/node + @tailwindcss/oxide
  const cssInputPath = path.resolve(rootDir, 'src/index.css');
  const rawCss = fs.readFileSync(cssInputPath, 'utf-8');
  const compiler = await compile(rawCss, {
    base: path.resolve(rootDir, 'src'),
    onDependency: () => {},
  });

  const scanner = new Scanner({
    sources: [
      { base: path.resolve(rootDir, 'src'), pattern: '**/*.{ts,tsx,html}', negated: false },
      { base: rootDir, pattern: 'index.html', negated: false },
    ],
  });
  const candidates = scanner.scan();
  const compiledCss = compiler.build(candidates);
  fs.writeFileSync(path.resolve(distAssetsDir, 'styles.css'), compiledCss, 'utf-8');

  // 3. Copy static media folders into dist/
  const srcImages = path.resolve(rootDir, 'src/assets');
  if (fs.existsSync(srcImages)) {
    fs.cpSync(srcImages, path.resolve(distDir, 'src/assets'), { recursive: true, force: true });
  }

  const publicDir = path.resolve(rootDir, 'public');
  if (fs.existsSync(publicDir)) {
    fs.cpSync(publicDir, distDir, { recursive: true, force: true });
  }

  // 4. Write dist/index.html referencing compiled app.js & styles.css
  const htmlTemplate = fs.readFileSync(path.resolve(rootDir, 'index.html'), 'utf-8');
  const builtHtml = htmlTemplate
    .replace(
      '</head>',
      '    <link rel="stylesheet" href="/assets/styles.css" />\n  </head>',
    )
    .replace(
      '<script type="module" src="/src/main.tsx"></script>',
      '<script type="module" src="/assets/app.js"></script>',
    );

  fs.writeFileSync(path.resolve(distDir, 'index.html'), builtHtml, 'utf-8');
}

const isDirectExecution =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  path.resolve(process.argv[1]).endsWith('build.ts');

if (isDirectExecution) {
  buildApp()
    .then(() => {
      console.log('Build completed successfully without Vite.');
    })
    .catch((err) => {
      console.error('Build failed:', err);
      process.exit(1);
    });
}
