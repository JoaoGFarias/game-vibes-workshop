// node rename.mjs <game folder> <names.txt>: gives variables, functions and parameters better names, and proves that nothing else changed.
// A line of names.txt:   src/rules.js:120 b betAt     the variable b declared on line 120 of that file (or in the function that starts there)
//                        * tk taken                   a name at the top of a file, which all parts, the page, the hooks and the tests share
// Proof: in the trees before and after, every name is replaced by the number of the variable it stands for. They must be equal.
import fs from 'node:fs';
import path from 'node:path';
import * as acorn from 'acorn';
import * as scope from 'eslint-scope';

const [dir, list] = process.argv.slice(2);
const inside = f => path.join(dir, f);
const find = (d, ok) =>
  fs.existsSync(inside(d))
    ? fs
        .readdirSync(inside(d), { recursive: true })
        .filter(ok)
        .map(f => path.join(d, f))
    : [];
const js = f => /\.m?js$/.test(f);
const files = [
  ...find('src', js),
  ...find('test', js),
  ...find('testlib', js),
  ...find('scripts', f => js(f) && !f.includes('node_modules')),
  'src/page.html',
];
const WORDS =
  /^(break|case|catch|class|const|continue|debugger|default|delete|do|else|export|extends|finally|for|function|if|import|in|instanceof|new|return|super|switch|this|throw|try|typeof|var|void|while|with|yield|let|static|await|enum|null|true|false|arguments|eval)$/;

// A page keeps its text around the script; the script alone is read.
function cut(file) {
  const all = fs.readFileSync(inside(file), 'utf8');
  if (!file.endsWith('.html')) return { before: '', text: all, after: '' };
  const m = /<script type="module">/.exec(all);
  const from = m.index + m[0].length;
  const to = all.indexOf('</script>', from);
  return { before: all.slice(0, from), text: all.slice(from, to), after: all.slice(to) };
}

function read(text) {
  const comments = [];
  const tree = acorn.parse(text, { ecmaVersion: 'latest', sourceType: 'module', ranges: true, locations: true, onComment: comments });
  const scopes = scope.analyze(tree, { ecmaVersion: 2022, sourceType: 'module' });
  const vars = scopes.scopes.flatMap(s => s.variables.filter(v => v.identifiers.length));
  return { tree, comments, scopes, vars, top: scopes.scopes.find(s => s.type === 'module') };
}

// The tree with variables as numbers. Names from outside keep their name, changed as `outer` says.
function shape(text, outer) {
  const { tree, scopes } = read(text);
  const is = new Map();
  let n = 0;
  for (const s of scopes.scopes) {
    for (const v of s.variables) {
      if (!v.identifiers.length) continue;
      const mark = s.type === 'module' ? `top:${outer(v.name)}` : `#${n++}`;
      for (const id of v.identifiers) is.set(id, mark);
      for (const r of v.references) is.set(r.identifier, mark);
    }
  }
  for (const r of scopes.globalScope.through) if (!is.has(r.identifier)) is.set(r.identifier, `out:${outer(r.identifier.name)}`);
  const plain = node => {
    if (Array.isArray(node)) return node.map(plain);
    if (node instanceof RegExp || typeof node === 'bigint') return String(node);
    if (!node || typeof node !== 'object') return node;
    if (node.type === 'Identifier') return is.get(node) ?? `name:${node.name}`;
    if (node.type === 'ImportSpecifier') return { import: outer(node.imported.name), as: is.get(node.local) };
    if (node.type === 'ExportSpecifier') return { export: outer(node.exported.name), of: is.get(node.local) };
    return Object.fromEntries(
      Object.entries(node)
        .filter(([k]) => !['start', 'end', 'range', 'loc', 'raw', 'shorthand'].includes(k))
        .map(([k, v]) => [k, plain(v)]),
    );
  };
  return JSON.stringify(plain(tree));
}

const wanted = fs
  .readFileSync(list, 'utf8')
  .split('\n')
  .map(l => l.replace(/\s+\/\/.*/, '').trim())
  .filter(Boolean)
  .map(l => l.split(/\s+/));
const parts = new Map(files.map(f => [f, { ...cut(f), ...{} }]));
for (const p of parts.values()) p.info = read(p.text);
const isPart = f => f.startsWith('src/') || f === 'testlib/hooks.js';
let bad = 0;
const fail = text => {
  bad++;
  console.error(text);
};

const edits = new Map(files.map(f => [f, []]));
const outerNames = new Map();
const news = new Map();

function plan(file, v, now, was) {
  const { info } = parts.get(file);
  const parentOf = new Map();
  if (!info.parents) {
    const walk = (node, up) => {
      if (Array.isArray(node)) return node.forEach(x => walk(x, up));
      if (!node || typeof node !== 'object' || node instanceof RegExp) return;
      if (node.type) parentOf.set(node, up);
      for (const k in node) if (!['loc', 'range'].includes(k)) walk(node[k], node.type ? node : up);
    };
    walk(info.tree, null);
    info.parents = parentOf;
  }
  const ids = new Set([...v.identifiers, ...v.references.map(r => r.identifier)]);
  for (const id of ids) {
    const up = info.parents.get(id);
    let text = now;
    const property =
      up?.type === 'Property' && up.shorthand
        ? up
        : up?.type === 'AssignmentPattern' && up.left === id && info.parents.get(up)?.type === 'Property' && info.parents.get(up).shorthand
          ? info.parents.get(up)
          : null;
    if (property) text = `${was}: ${now}`;
    if (up?.type === 'ImportSpecifier' && up.imported.name === was && up.local.start === up.imported.start)
      text = outerNames.has(was) ? now : `${was} as ${now}`;
    edits.get(file).push({ at: id.start, end: id.end, text });
  }
}

const seenNames = info => new Set([...info.vars.map(v => v.name), ...info.scopes.globalScope.through.map(r => r.identifier.name)]);

for (const [where, was, now] of wanted) {
  if (!now || !/^[A-Za-z_$][\w$]*$/.test(now) || WORDS.test(now)) {
    fail(`${where} ${was}: "${now}" is no name`);
    continue;
  }
  if (where !== '*') continue;
  const homes = files.filter(f => isPart(f) && parts.get(f).info.top.set.has(was));
  if (homes.length !== 1) {
    fail(`* ${was}: at the top of ${homes.length} files`);
    continue;
  }
  const taken = files.filter(f => (isPart(f) || parts.get(f).info.top.set.has(was)) && seenNames(parts.get(f).info).has(now));
  if (taken.length) {
    fail(`* ${was}: ${now} is used already in ${taken.join(', ')}`);
    continue;
  }
  outerNames.set(was, now);
}

const importsIt = (file, was) =>
  parts.get(file).info.tree.body.some(n => n.type === 'ImportDeclaration' && n.specifiers.some(s => s.imported?.name === was));
for (const [was, now] of outerNames) {
  for (const f of files) {
    const { info } = parts.get(f);
    const own = info.top.set.get(was);
    if (own && (isPart(f) || importsIt(f, was))) plan(f, own, now, was);
    else if (isPart(f)) {
      const refs = info.scopes.globalScope.through.filter(r => r.identifier.name === was);
      if (refs.length) plan(f, { identifiers: [], references: refs }, now, was);
    }
  }
}

// src/rules.js:10-400 b board     every b made in those lines, except those that have a line of their own in the list
const single = new Set(wanted.map(([where, was]) => `${where} ${was}`));
const each = wanted.flatMap(([where, was, now]) => {
  const m = /^(.+):(\d+)-(\d+)$/.exec(where);
  if (!m) return [[where, was, now]];
  const p = parts.get(m[1]);
  const lines = p
    ? [...new Set(p.info.vars.filter(v => v.name === was && v.scope !== p.info.top).map(v => v.identifiers[0].loc.start.line))].filter(
        l => l >= m[2] && l <= m[3],
      )
    : [];
  if (!lines.length) fail(`${where} ${was}: none there`);
  return lines.filter(l => !single.has(`${m[1]}:${l} ${was}`)).map(l => [`${m[1]}:${l}`, was, now]);
});

for (const [where, was, now] of each) {
  if (where === '*' || !now || was === now) continue;
  const [file, line] = where.split(':');
  const p = parts.get(file);
  if (!p) {
    fail(`${where}: no such file`);
    continue;
  }
  const offset = p.before ? p.before.split('\n').length - 1 : 0;
  const found = p.info.vars.filter(
    v =>
      v.name === was &&
      v.scope !== p.info.top &&
      (v.identifiers.some(i => i.loc.start.line + offset === Number(line)) || v.scope.block.loc.start.line + offset === Number(line)),
  );
  if (found.length !== 1) {
    fail(`${where} ${was}: ${found.length} variables of that name there`);
    continue;
  }
  const [v] = found;
  // The new name must mean nothing yet wherever the variable is known.
  const within = s => [s, ...s.childScopes.flatMap(within)];
  const scopes = within(v.scope);
  const clash =
    scopes.some(s => s.set.has(now) || s.references.some(r => r.identifier.name === now)) || (news.get(v.scope) ?? []).includes(now);
  const shared = [...outerNames].find(([, to]) => to === now)?.[0]; // a name of all parts may be used again where the shared one isn't meant
  const meant =
    shared && scopes.some(s => s.references.some(r => r.identifier.name === shared && (!r.resolved || r.resolved.scope === p.info.top)));
  if (clash || meant) {
    fail(`${where} ${was}: ${now} is used already there`);
    continue;
  }
  for (const s of scopes) news.set(s, [...(news.get(s) ?? []), now]);
  plan(file, v, now, was);
}

if (bad) {
  console.error(`${bad} names don't work; nothing was changed`);
  process.exit(1);
}

const outer = name => outerNames.get(name) ?? name;
const done = [];
for (const [file, list] of edits) {
  if (!list.length) continue;
  const p = parts.get(file);
  let { text } = p;
  for (const e of list.sort((a, b) => b.at - a.at)) text = text.slice(0, e.at) + e.text + text.slice(e.end);
  // A test's own variable that happens to have such a name is not the shared one: outer() may only touch names that were planned.
  const before = shape(p.text, isPart(file) ? outer : name => (importsIt(file, name) ? outer(name) : name));
  if (before !== shape(text, name => name)) {
    console.error(`${file}: the proof fails; nothing was changed`);
    process.exit(1);
  }
  done.push([file, p.before + text + p.after]);
}

for (const [file, text] of done) fs.writeFileSync(inside(file), text);
console.log(
  `${wanted.length} names, ${[...edits.values()].reduce((n, l) => n + l.length, 0)} places, ${done.length} files; the program is the same`,
);
const changedNames = new Map(files.map(f => [f, wanted.filter(([w]) => w === '*' || w.startsWith(`${f}:`)).map(([, was]) => was)]));
for (const f of files) {
  if (!edits.get(f).length) continue;
  for (const c of parts.get(f).info.comments) {
    const old = changedNames
      .get(f)
      .find(was =>
        (was.length > 2 ? new RegExp(`(^|[^\\w'])${was}([^\\w']|$)`) : new RegExp(`(^|[^\\w'])${was}(\\.\\w|:|\\)|\\[| is )`)).test(
          c.value,
        ),
      );
    if (old) console.log(`comment ${f}:${c.loc.start.line} names ${old}: ${c.value.trim().slice(0, 110)}`);
  }
}
