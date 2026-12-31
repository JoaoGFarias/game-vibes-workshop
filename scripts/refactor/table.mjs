// node table.mjs <file> <function> <TABLE>: turns a function that is one chain of if (e.type === 'a') … else if … (or a switch on it) into a table
// with one function for each type. Constants made before the chain are repeated in the entries that use them; statements that do something, after or
// before the chain, stay in the function.
import fs from 'node:fs';
import * as acorn from 'acorn';
const [file, name, table] = process.argv.slice(2);
const text = fs.readFileSync(file, 'utf8');
const comments = [];
const tree = acorn.parse(text, { ecmaVersion: 'latest', sourceType: 'module', onComment: comments });
const fn = tree.body.map(n => n.declaration ?? n).find(n => n.type === 'FunctionDeclaration' && n.id.name === name);
if (!fn) throw Error(`no function ${name}`);
if (new RegExp(`\\b${table}\\b`).test(text)) throw Error(`${table} is used already`);
const src = n => text.slice(n.start, n.end);
const body = fn.body.body;
const chainAt = body.findLastIndex(n => (n.type === 'IfStatement' && n.alternate) || n.type === 'SwitchStatement');
const chain = body[chainAt];
const pre = body.slice(0, chainAt);
const consts = pre.filter(n => n.type === 'VariableDeclaration' && n.kind === 'const');
let on = null;
const typesOf = test => {
  if (test.type === 'LogicalExpression' && test.operator === '||') return [...typesOf(test.left), ...typesOf(test.right)];
  if (test.type !== 'BinaryExpression' || test.operator !== '===' || test.right.type !== 'Literal')
    throw Error(`not a plain test: ${src(test)}`);
  on ??= src(test.left);
  if (src(test.left) !== on) throw Error(`${src(test.left)} is not ${on}`);
  return [test.right.value];
};

const entries = [];
let rest = null;
if (chain.type === 'IfStatement')
  for (let n = chain; n; n = n.alternate) {
    if (n.type !== 'IfStatement') {
      rest = n;
      break;
    }
    entries.push({
      types: typesOf(n.test),
      body: n.consequent.type === 'BlockStatement' ? text.slice(n.consequent.start + 1, n.consequent.end - 1) : src(n.consequent),
    });
  }
else {
  on = src(chain.discriminant);
  let types = [];
  for (const c of chain.cases) {
    if (!c.test) {
      rest = c;
      if (types.length) throw Error('cases fall into default');
      continue;
    }
    types.push(c.test.value);
    if (!c.consequent.length) continue;
    const list = c.consequent.length === 1 && c.consequent[0].type === 'BlockStatement' ? c.consequent[0].body : c.consequent;
    const last = list.at(-1);
    const ends = last.type === 'BreakStatement' || last.type === 'ReturnStatement';
    if (!ends && c !== chain.cases.at(-1)) throw Error(`case ${types} falls through`);
    entries.push({ types, body: text.slice(list[0].start, last.type === 'BreakStatement' ? last.start : last.end) });
    types = [];
  }
}

if (rest) throw Error(`the chain has an else: ${text.slice(rest.start, rest.start + 80)}`);
const after = body.slice(chainAt + 1);
// A return in an entry used to leave the whole function.
if (after.length && entries.some(e => /\breturn\b/.test(e.body))) throw Error('an entry returns, and something follows the chain');
if (entries.some(e => /^\s*(break|continue)\b/m.test(e.body))) console.error('look at the breaks');
const params = text.slice(fn.params[0].start, fn.params.at(-1).end);
const args = fn.params.map(p => src(p.type === 'AssignmentPattern' ? p.left : p)).join(', ');
const namesOf = n =>
  n.declarations.flatMap(d => {
    const out = [];
    const walk = p =>
      p.type === 'Identifier'
        ? out.push(p.name)
        : p.type === 'ObjectPattern'
          ? p.properties.forEach(q => walk(q.value ?? q.argument))
          : p.type === 'ArrayPattern'
            ? p.elements.forEach(q => q && walk(q))
            : walk(p.left ?? p.argument);
    walk(d.id);
    return out;
  });
const uses = (body, names) => names.some(x => new RegExp(`(?<![\\w$']|(?<!\\.\\.)\\.)${x.replace(/\$/g, '\\$')}(?![\\w$'])`).test(body));
const key = t => (/^[a-z_$][\w$]*$/i.test(t) ? t : JSON.stringify(t));
const made = entries.map(({ types, body }) => {
  let full = body;
  for (const c of [...consts].reverse()) if (uses(full, namesOf(c))) full = `${src(c)}\n${full}`;
  const more = types
    .slice(1)
    .map(
      t =>
        `${key(t)}(${params}) { ${table}.${/^[a-z_$][\w$]*$/i.test(types[0]) ? `${types[0]}` : `[${JSON.stringify(types[0])}]`}(${args}); },`,
    );
  const wants = uses(full, args.split(', ')) ? params : '';
  return [`${key(types[0])}(${wants}) {\n${full}\n},`, ...more].join('\n');
});

const kept = [...pre, ...after];
const stay = body.filter(
  (n, i) =>
    i !== chainAt &&
    (!consts.includes(n) ||
      uses(
        kept
          .filter(k => k !== n)
          .map(src)
          .join('\n'),
        namesOf(n),
      )),
);
const call = `${table}[${on}]?.(${args});`;
const inside = [...stay.filter(n => n.start < chain.start).map(src), call, ...stay.filter(n => n.start > chain.start).map(src)].join('\n');
const top = `const ${table} = {\n${made.join('\n')}\n};\n\n`;
let at = fn.start;
if (text.slice(at - 7, at) === 'export ') at -= 7;
for (const c of comments.filter(c => c.end <= at).sort((a, b) => b.start - a.start))
  if (/^\s*$/.test(text.slice(c.end, at)) && !/-{3,}/.test(c.value)) at = c.start;
  else break;
const lost = comments.filter(c => c.start > fn.start && c.end < fn.end && !(top + inside).includes(c.value));
fs.writeFileSync(file, `${text.slice(0, at)}${top}${text.slice(at, fn.body.start + 1)}\n${inside}\n${text.slice(fn.body.end - 1)}`);
console.log(
  `${entries.length} entries in ${table}; ${name} keeps ${stay.length} statements${lost.length ? `; comments lost: ${lost.map(c => c.value.trim()).join(' | ')}` : ''}`,
);
