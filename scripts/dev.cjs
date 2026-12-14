const { spawn } = require('node:child_process');
const { existsSync, readdirSync } = require('node:fs');
const { join, resolve } = require('node:path');

const tailwindCli = resolve('node_modules/@tailwindcss/cli/dist/index.mjs');
if (!existsSync(tailwindCli)) {
  console.error('Tailwind CLI belum terpasang. Jalankan npm install terlebih dahulu.');
  process.exit(1);
}

console.log('Menjalankan Tailwind watcher dan Laravel server. Tekan Ctrl+C untuk berhenti.');
const laragonPhpDirectory = 'C:\\laragon\\bin\\php';
const laragonPhp = existsSync(laragonPhpDirectory)
  ? readdirSync(laragonPhpDirectory)
      .map(name => ({ name, version: name.match(/^php-(\d+)\.(\d+)\.(\d+)/) }))
      .filter(item => item.version)
      .filter(({ version }) => Number(version[1]) > 8 || (Number(version[1]) === 8 && (Number(version[2]) > 4 || (Number(version[2]) === 4 && Number(version[3]) >= 1))))
      .sort((a, b) => {
        for (let i = 1; i <= 3; i++) {
          const difference = Number(b.version[i]) - Number(a.version[i]);
          if (difference) return difference;
        }
        return 0;
      })
      .map(({ name }) => join(laragonPhpDirectory, name, 'php.exe'))
      .find(existsSync)
  : null;
const children = [
  spawn(process.execPath, [tailwindCli, '-i', './resources/css/app.css', '-o', './public/assets/css/tailwind.css', '--watch'], { stdio: 'inherit' }),
  spawn(laragonPhp || 'php', ['artisan', 'serve'], { stdio: 'inherit' })
];

let stopping = false;
function stopAll(exitCode = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (child.exitCode === null && !child.killed) child.kill();
  }
  process.exitCode = exitCode;
}

for (const child of children) {
  child.on('error', error => {
    console.error(`Gagal menjalankan proses: ${error.message}`);
    stopAll(1);
  });
  child.on('exit', (code, signal) => {
    if (!stopping) {
      if (signal) console.log(`Proses berhenti (${signal}).`);
      stopAll(code ?? 1);
    }
  });
}

process.on('SIGINT', () => stopAll(0));
process.on('SIGTERM', () => stopAll(0));
