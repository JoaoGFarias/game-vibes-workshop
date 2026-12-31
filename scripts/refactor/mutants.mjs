// node mutants.mjs <game folder>: how many changes the mutation run would try, and how many are left out on purpose, per file and kind.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
const { Instrumenter } = await import(
  path.join(os.homedir(), '.cache/game-vibes-dev/stryker/node_modules/@stryker-mutator/instrumenter/dist/src/index.js')
);
const quiet = () => {};
const logger = {
  trace: quiet,
  debug: quiet,
  info: quiet,
  warn: console.warn,
  error: console.error,
  fatal: console.error,
  isTraceEnabled: quiet,
  isDebugEnabled: quiet,
  isInfoEnabled: quiet,
};

const dir = path.resolve(process.argv[2]);
const { mutation } = JSON.parse(fs.readFileSync(path.join(dir, 'package.json')));
for (const file of Object.keys(mutation)) {
  const n = {};
  const { mutants } = await new Instrumenter(logger).instrument(
    [{ name: path.join(dir, file), content: fs.readFileSync(path.join(dir, file), 'utf8'), mutate: true }],
    { plugins: null, excludedMutations: [], ignorers: [], noHeader: true },
  );
  for (const m of mutants) {
    const k = `${m.mutatorName} ${m.status === 'Ignored' ? 'left out' : 'tried'}`;
    n[k] = (n[k] ?? 0) + 1;
  }
  for (const k of Object.keys(n).sort()) console.log(file, k, n[k]);
}
