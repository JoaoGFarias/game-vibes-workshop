// node unknown.mjs <game folder> [git revision]: names that the built page uses and nobody declares, such as document and Math. With a revision,
// only those that the page did not use then. `event` and `name` are the ones to fear: the browser has its own, so nothing complains.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import * as acorn from 'acorn';
import * as scope from 'eslint-scope';
const [dir, revision] = process.argv.slice(2);
const free = html => {
  const names = new Set();
  const code = [...html.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]).join('\n;\n');
  const tree = acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'module', ranges: true });
  for (const r of scope.analyze(tree, { ecmaVersion: 2022, sourceType: 'module' }).globalScope.through) names.add(r.identifier.name);
  return names;
};
const now = free(fs.readFileSync(path.join(dir, 'index.html'), 'utf8'));
const show = file => execFileSync('git', ['-C', dir, 'show', `${revision}:${file}`], { maxBuffer: 1e9 }).toString();
const before = revision ? free(show('index.html')) : new Set();
const found = [...now].filter(n => !before.has(n)).sort();
console.log(`${path.basename(path.resolve(dir))}: ${found.join(' ') || 'nothing new'}`);
process.exitCode = revision && found.length ? 1 : 0;
