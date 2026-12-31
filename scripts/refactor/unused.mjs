// node unused.mjs <game folder>: variables inside functions that nobody reads.
import fs from 'node:fs';
import path from 'node:path';
import * as acorn from 'acorn';
import * as scope from 'eslint-scope';
const dir = process.argv[2];
for (const f of fs.readdirSync(path.join(dir, 'src'), { recursive: true }).filter(f => f.endsWith('.js') && !f.startsWith('shared'))) {
  const tree = acorn.parse(fs.readFileSync(path.join(dir, 'src', f), 'utf8'), {
    ecmaVersion: 'latest',
    sourceType: 'module',
    ranges: true,
    locations: true,
  });
  for (const s of scope.analyze(tree, { ecmaVersion: 2022, sourceType: 'module' }).scopes)
    if (s.type !== 'module')
      for (const v of s.variables)
        if (v.defs.length && !['Parameter', 'CatchClause', 'FunctionName'].includes(v.defs[0].type) && !v.references.some(r => r.isRead()))
          console.log(`${f}:${v.identifiers[0].loc.start.line} ${v.name}`);
}
