// node short.mjs <game folder> [span]: names of one or two letters that are used over many lines, with the line that makes them.
import fs from 'node:fs';
import path from 'node:path';
import * as acorn from 'acorn';
import * as scope from 'eslint-scope';
const [dir, span = 14] = process.argv.slice(2);
let all = 0;
for (const f of fs
  .readdirSync(path.join(dir, 'src'), { recursive: true })
  .filter(f => f.endsWith('.js') && !f.startsWith('shared') && !/(^|\/)words/.test(f))) {
  const text = fs.readFileSync(path.join(dir, 'src', f), 'utf8');
  const lines = text.split('\n');
  const tree = acorn.parse(text, { ecmaVersion: 'latest', sourceType: 'module', ranges: true, locations: true });
  const s = scope.analyze(tree, { ecmaVersion: 2022, sourceType: 'module' });
  for (const v of s.scopes.flatMap(s => s.variables)) {
    if (
      !v.identifiers.length ||
      v.name.length > 2 ||
      /^(x|y|z|i|j|k|dt|dx|dy|dz|px|py|pz|nx|ny|nz|cx|cy|cz|vx|vy|vz|x0|x1|y0|y1|z0|z1|id|me|ms|_|up|at|to)$/.test(v.name)
    )
      continue;
    const at = [...v.identifiers, ...v.references.map(r => r.identifier)].map(i => i.loc.start.line);
    const from = Math.min(...at);
    const end = Math.max(...at);
    if (end - from < span && v.scope.type !== 'module') continue;
    all++;
    console.log(
      `src/${f}:${from} ${v.name} [${at.length - v.identifiers.length} uses, ${end - from} lines] ${lines[from - 1].trim().slice(0, 95)}`,
    );
  }
}

console.log(all, 'names');
