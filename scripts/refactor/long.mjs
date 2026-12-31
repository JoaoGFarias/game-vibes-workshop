// node long.mjs <game folder> [lines]: functions that are longer than so many lines, their nesting, and how many decisions they hold.
import fs from 'node:fs';
import path from 'node:path';
import * as acorn from 'acorn';
const [dir, most = 70] = process.argv.slice(2);
const DECIDES = /^(IfStatement|ConditionalExpression|LogicalExpression|ForStatement|ForOfStatement|WhileStatement|SwitchCase)$/;
const isFunction = n => /Function/.test(n.type);
const rows = [];
for (const f of fs.readdirSync(path.join(dir, 'src'), { recursive: true }).filter(f => f.endsWith('.js') && !/words|shared/.test(f))) {
  const text = fs.readFileSync(path.join(dir, 'src', f), 'utf8');
  const walk = (node, name, owner) => {
    if (Array.isArray(node)) return node.forEach(x => walk(x, name, owner));
    if (!node || typeof node !== 'object' || node instanceof RegExp) return;
    let mine = owner;
    if (node.type && isFunction(node)) {
      const lines = node.loc.end.line - node.loc.start.line + 1;
      mine = { file: f, line: node.loc.start.line, name: node.id?.name ?? name ?? '=>', lines, inner: 0, decides: 0 };
      if (owner) owner.inner += lines;
      rows.push(mine);
    } else if (mine && DECIDES.test(node.type)) mine.decides++;
    const called = node.type === 'VariableDeclarator' ? node.id.name : node.type === 'Property' ? (node.key.name ?? node.key.value) : null;
    for (const k in node) if (!['loc', 'range'].includes(k)) walk(node[k], called ?? (node.type && isFunction(node) ? null : name), mine);
  };
  walk(acorn.parse(text, { ecmaVersion: 'latest', sourceType: 'module', locations: true }).body, null, null);
}

for (const r of rows.filter(r => r.lines - r.inner >= most || r.decides >= 25).sort((a, b) => b.decides - a.decides))
  console.log(`${r.file}:${r.line} ${r.name}: ${r.lines - r.inner} own lines, ${r.decides} decisions`);
