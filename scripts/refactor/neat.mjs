// node neat.mjs <game folder> <names…>: tidies the parameters of functions that were lifted out and are called once, with arguments of the same names.
// The caller's own parameters come first, in its order. What the caller only took out of an object (const { me, city } = world) is taken out inside instead.
import fs from 'node:fs';
import path from 'node:path';
import * as acorn from 'acorn';
const [dir, ...names] = process.argv.slice(2);
const files = fs
  .readdirSync(path.join(dir, 'src'), { recursive: true })
  .filter(f => f.endsWith('.js'))
  .map(f => path.join(dir, 'src', f));
const all = files.map(f => fs.readFileSync(f, 'utf8')).join('\n');
let done = 0;
for (const file of files)
  for (const name of names) {
    const text = fs.readFileSync(file, 'utf8');
    if (!text.includes(`function ${name}(`)) continue;
    const tree = acorn.parse(text, { ecmaVersion: 'latest', sourceType: 'module' });
    let fn = null;
    const calls = [];
    const walk = (node, owners) => {
      if (Array.isArray(node)) return node.forEach(n => walk(n, owners));
      if (!node || typeof node !== 'object' || node instanceof RegExp) return;
      if (node.type === 'FunctionDeclaration' && node.id.name === name) fn = node;
      if (node.type === 'CallExpression' && node.callee.name === name) calls.push({ node, owners });
      const up = /Function/.test(node.type ?? '') ? [...owners, node] : owners;
      for (const k in node) walk(node[k], up);
    };
    walk(tree, []);
    if (!fn || calls.length !== 1) continue;
    const [{ node: call, owners }] = calls;
    const params = fn.params.map(p => p.name);
    if (params.join() !== call.arguments.map(a => a.name).join() || params.includes(undefined)) continue;
    const owner = owners.at(-1);
    const first = owners.flatMap(o => o.params.map(p => (p.type === 'AssignmentPattern' ? p.left : p).name)).filter(Boolean);
    const taken = new Map(); // object -> parts of it
    const wanted = [...params];
    for (const o of owners)
      for (const n of o.body.body ?? []) {
        if (n.type !== 'VariableDeclaration' || n.kind !== 'const' || n.start > call.start) continue;
        for (const d of n.declarations) {
          if (d.id.type !== 'ObjectPattern' || d.init?.type !== 'Identifier') continue;
          const x = d.init.name;
          const local = first.includes(x);
          if (!local && !new RegExp(`^(const|let) ${x}\\b`, 'm').test(all)) continue;
          for (const p of d.id.properties) {
            if (p.type !== 'Property' || !p.shorthand || p.value.type !== 'Identifier' || !params.includes(p.key.name)) continue;
            if (new RegExp(`\\.${p.key.name}\\s*(=[^=]|\\+=|-=|\\+\\+|--)`).test(all)) continue; // it is replaced somewhere: the same only while nobody does
            // A page's object may be another one by the time a callback runs; only then does it matter, and the cut took the value too.
            taken.set(x, [...(taken.get(x) ?? []), p.key.name]);
            wanted.splice(wanted.indexOf(p.key.name), 1);
            if (local && !wanted.includes(x)) wanted.push(x);
          }
        }
      }
    const order = [...first.filter(n => wanted.includes(n)), ...wanted.filter(n => !first.includes(n))];
    const list = [...new Set(order)];
    if (list.join() === params.join()) continue;
    const inside = [...taken].map(([x, parts]) => `\n  const { ${parts.join(', ')} } = ${x};`).join('');
    const edits = [
      { at: fn.params[0].start, end: fn.params.at(-1).end, text: list.join(', ') },
      { at: fn.body.start + 1, end: fn.body.start + 1, text: inside },
      { at: call.arguments[0].start, end: call.arguments.at(-1).end, text: list.join(', ') },
    ].sort((a, b) => b.at - a.at);
    let next = text;
    for (const e of edits) next = next.slice(0, e.at) + e.text + next.slice(e.end);
    // Something the caller took out only for this call is no longer needed there.
    const src = acorn.parse(next, { ecmaVersion: 'latest', sourceType: 'module' });
    fs.writeFileSync(file, next);
    void src;
    done++;
    console.log(`${name}(${params.join(', ')}) -> (${list.join(', ')})${inside.replace(/\n */g, ' ')}`);
  }
console.log(`${done} neater`);
