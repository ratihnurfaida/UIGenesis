import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function compileTailwindCss(
  outputPath: string = path.resolve(__dirname, 'public/styles.css')
): Promise<{ candidatesCount: number; bytes: number }> {
  // Dynamic import keeps TypeScript clean regardless of internal package type defs
  const { compile, optimize } = (await import('@tailwindcss/node')) as {
    compile: (
      css: string,
      opts: { base: string; onDependency: (path: string) => void }
    ) => Promise<{ build: (candidates: string[]) => string }>;
    optimize: (
      css: string,
      opts: { minify?: boolean }
    ) => { code: string };
  };
  const { Scanner } = (await import('@tailwindcss/oxide')) as {
    Scanner: new (opts: {
      sources: Array<{ base: string; pattern: string; negated: boolean }>;
    }) => { scan: () => string[] };
  };

  const inputPath = path.resolve(__dirname, 'src/index.css');
  const inputCss = fs.readFileSync(inputPath, 'utf8');

  const compiler = await compile(inputCss, {
    base: path.resolve(__dirname, 'src'),
    onDependency() {},
  });

  const scanner = new Scanner({
    sources: [
      {
        base: path.resolve(__dirname, 'public'),
        pattern: '**/*.{html,js}',
        negated: false,
      },
    ],
  });

  const candidates = scanner.scan();
  const rawCss = compiler.build(candidates);
  const { code } = optimize(rawCss, { minify: true });

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, code, 'utf8');

  return { candidatesCount: candidates.length, bytes: Buffer.byteLength(code, 'utf8') };
}

function copyDirRecursive(src: string, dest: string) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

async function runBuild() {
  const publicDir = path.resolve(__dirname, 'public');
  const distDir = path.resolve(__dirname, 'dist');
  const srcAssetsDir = path.resolve(__dirname, 'src/assets');

  console.log('[build] Compiling Tailwind CSS from public HTML/JS...');
  const { candidatesCount, bytes } = await compileTailwindCss(
    path.join(publicDir, 'styles.css')
  );
  console.log(`[build] Generated public/styles.css (${candidatesCount} classes, ${bytes} bytes)`);

  fs.rmSync(distDir, { recursive: true, force: true });
  copyDirRecursive(publicDir, distDir);
  copyDirRecursive(srcAssetsDir, path.join(distDir, 'src/assets'));
  console.log('[build] Copied static public/ and src/assets/ to dist/');

  await esbuild.build({
    entryPoints: [path.resolve(__dirname, 'server.ts')],
    outfile: path.resolve(__dirname, 'server.js'),
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node20',
    external: ['express', 'dotenv', '@tailwindcss/node', '@tailwindcss/oxide', 'esbuild'],
  });
  console.log('[build] Bundled server.js for production');
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectExecution) {
  runBuild().catch((err) => {
    console.error('[build] Failed:', err);
    process.exit(1);
  });
}
