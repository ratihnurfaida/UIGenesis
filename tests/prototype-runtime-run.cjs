// Entry point for the existing isolated MySQL runner.
const { spawnSync } = require('node:child_process');
if (process.env.SECTION_TEST_SIMULATION !== '1' || !/^section-run-[a-f0-9]{32}$/.test(process.env.DRAFT_SECTION_STORAGE || ''))
  throw Error('Isolated runner required');
const env = { ...process.env, UIG_PROTOTYPE_RUNTIME_EXPORT: '1' };
for (const [exe, file] of [[process.execPath, 'tests/prototype-runtime-fixture.cjs'], ['php', 'tests/prototype-export-mysql.php'],
  [process.execPath, 'tests/prototype-runtime-check.cjs']]) {
  const result = spawnSync(exe, [file], { env, stdio: 'inherit', windowsHide: true });
  if (result.status !== 0) process.exit(result.status || 1);
}
