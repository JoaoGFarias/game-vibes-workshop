// node extract.mjs <game folder> <cuts.txt>: lifts statements out of a function into a function of their own, which is put before it.
// A line of cuts.txt:   src/play.js:839-861 drawChips  // What it does, as a comment above the new function (may be left out)
// Lines are those of the file as it is now. What the statements need becomes parameters, what is needed after them is given back.
// It refuses whatever would not be the same program: a return, break or await that would leave the cut, or a variable that a callback in
// the cut remembers and that changes elsewhere.
import fs from 'node:fs';
import path from 'node:path';
import * as acorn from 'acorn';
import * as scope from 'eslint-scope';

const [dir, list] = process.argv.slice(2);
const cuts = fs
  .readFileSync(list, 'utf8')
  .split('\n')
  .filter(l => l.trim() && !l.startsWith('#'))
  .map(l => {
    const m = /^(\S+):(\d+)-(\d+)\s+([\w$]+)\s*(?:\/\/\s*(.*))?$/.exec(l.trim());
    if (!m) throw Error(`can't read: ${l}`);
    return { file: m[1], from: +m[2], to: +m[3], name: m[4], says: m[5] };
  });
const isFunction = n => /Function/.test(n.type);
const allNames = new Map(); // names in use, by file
const sources = fs
  .readdirSync(path.join(dir, 'src'), { recursive: true })
  .filter(f => f.endsWith('.js'))
  .map(f => `src/${f}`);
const read = text => {
  const comments = [];
  const tree = acorn.parse(text, { ecmaVersion: 'latest', sourceType: 'module', ranges: true, locations: true, onComment: comments });
  const scopes = scope.analyze(tree, { ecmaVersion: 2022, sourceType: 'module' });
  return { tree, comments, scopes };
};

for (const f of sources) {
  const { scopes } = read(fs.readFileSync(path.join(dir, f), 'utf8'));
  allNames.set(
    f,
    new Set([...scopes.scopes.flatMap(s => s.variables.map(v => v.name)), ...scopes.globalScope.through.map(r => r.identifier.name)]),
  );
}

const page = fs.readFileSync(path.join(dir, 'src/page.html'), 'utf8');
let bad = 0;
const fail = (cut, why) => {
  bad++;
  console.error(`${cut.file}:${cut.from}-${cut.to} ${cut.name}: ${why}`);
};

const out = new Map();
for (const file of new Set(cuts.map(c => c.file))) {
  const text = fs.readFileSync(path.join(dir, file), 'utf8');
  const { tree, comments, scopes } = read(text);
  const edits = [];
  for (const cut of cuts.filter(c => c.file === file)) {
    for (const [f, names] of allNames) if (names.has(cut.name)) fail(cut, `the name is used already in ${f}`);
    if (new RegExp(`\\b(const|let|function) ${cut.name.replace(/\$/g, '\\$')}\\b`).test(page))
      fail(cut, 'the name is used already in the page');
    if (cuts.filter(c => c.name === cut.name).length > 1) fail(cut, 'the name is given twice');
    // The list of statements that has these lines, as deep as it takes.
    let found = null;
    let chain = [];
    const walk = (node, up) => {
      if (Array.isArray(node)) {
        const mine = node.filter(
          n => n?.type && n.loc.start.line >= cut.from && n.loc.end.line <= cut.to && /Statement$|Declaration$/.test(n.type),
        );
        const part = node.some(n => n?.type && !mine.includes(n) && n.loc.start.line <= cut.to && n.loc.end.line >= cut.from);
        if (mine.length && !part && !found) {
          found = { all: node, mine };
          chain = up;
          return;
        }
        return node.forEach(n => walk(n, up));
      }
      if (!node || typeof node !== 'object' || node instanceof RegExp) return;
      for (const k in node) if (!['loc', 'range'].includes(k)) walk(node[k], node.type ? [...up, node] : up);
    };
    walk(tree, []);
    if (!found) {
      fail(cut, 'those lines are not whole statements of one list');
      continue;
    }
    const owner = chain.findLast(isFunction);
    if (!owner) {
      fail(cut, 'not inside a function');
      continue;
    }
    // The statement that makes the owner, before which the new function goes; it must stand in a list of statements.
    const ups = chain.slice(0, chain.indexOf(owner) + 1);
    const at = ups.findLastIndex((n, i) => i > 0 && (ups[i - 1].type === 'Program' || ups[i - 1].type === 'BlockStatement'));
    const home = ups[at];
    const inHome = n => n.start >= home.start && n.end <= home.end;
    const first = found.mine[0];
    const last = found.mine.at(-1);
    // Comments above the first statement and behind the last one belong to the cut, when they are within its lines.
    const inLines = comments.filter(c => c.loc.start.line >= cut.from && c.loc.end.line <= cut.to);
    const start = Math.min(first.start, ...inLines.filter(c => c.end <= first.start).map(c => c.start));
    const end = Math.max(last.end, ...inLines.filter(c => c.start >= last.end).map(c => c.end));
    const lineStart = n =>
      text
        .split('\n')
        .slice(0, n - 1)
        .join('\n').length + (n > 1 ? 1 : 0);
    if (text.slice(lineStart(cut.from), start).trim() || text.slice(end, lineStart(cut.to + 1)).trim()) {
      fail(cut, 'the lines hold more than whole statements');
      continue;
    }
    const inCut = n => n.start >= start && n.end <= end;
    const isTail = found.all.at(-1) === last && chain.at(-1) === owner.body && ups.at(-1) === owner;
    // Ways out of the cut.
    let leaves = null;
    let waits = false;
    const ways = (node, loops, switches) => {
      if (Array.isArray(node)) return node.forEach(n => ways(n, loops, switches));
      if (!node || typeof node !== 'object' || node instanceof RegExp) return;
      if (node.type && isFunction(node))
        return void (node.type === 'ArrowFunctionExpression' && uses(node, 'ThisExpression') && (leaves = 'this'));
      if (node.type === 'ReturnStatement') leaves ??= 'return';
      if (node.type === 'AwaitExpression' || node.type === 'YieldExpression') waits = true;
      if (node.type === 'ThisExpression') leaves = 'this';
      if (node.type === 'BreakStatement' && !loops && !switches) leaves = 'break';
      if (node.type === 'ContinueStatement' && !loops) leaves = 'continue';
      if (node.label) leaves = 'a label';
      const loop = /^(For|While|DoWhile)/.test(node.type ?? '') ? 1 : 0;
      for (const k in node)
        if (!['loc', 'range'].includes(k)) ways(node[k], loops + loop, switches + (node.type === 'SwitchStatement' ? 1 : 0));
    };
    const uses = (node, type) => {
      if (Array.isArray(node)) return node.some(n => uses(n, type));
      if (!node || typeof node !== 'object' || node instanceof RegExp) return false;
      return node.type === type || Object.keys(node).some(k => !['loc', 'range'].includes(k) && uses(node[k], type));
    };
    ways(found.mine, 0, 0);
    if (waits) {
      fail(cut, 'it waits (await or yield)');
      continue;
    }
    if (leaves && !(leaves === 'return' && isTail)) {
      fail(cut, `a ${leaves} would leave the cut`);
      continue;
    }
    // What goes in and what comes out.
    const vars = scopes.scopes
      .flatMap(s => s.variables)
      .filter(v => v.identifiers.length && v.scope.block.start >= home.start && v.scope.block.end <= home.end);
    const params = [];
    const back = [];
    const set = [];
    let wrong = false;
    for (const v of vars) {
      const inside = v.references.filter(r => inCut(r.identifier));
      const outside = v.references.filter(r => !inCut(r.identifier));
      const madeIn = v.identifiers.some(inCut);
      if (madeIn) {
        const later = outside.filter(r => r.identifier.start > end);
        const visible = found.mine.some(n => v.defs.some(d => d.parent === n || d.node === n));
        if (outside.length && visible) back.push({ v, changes: outside.some(r => r.isWrite()) });
        if (outside.length > later.length) {
          fail(cut, `${v.name} is used before it is made`);
          wrong = true;
        }
        if (later.length && inside.some(r => r.from.variableScope !== v.scope.variableScope) && outside.some(r => r.isWrite())) {
          fail(cut, `a callback remembers ${v.name}, which changes later`);
          wrong = true;
        }
        continue;
      }
      if (!inside.length) continue;
      const own = v.defs.some(d => d.type === 'FunctionName' && d.node === home);
      if (own) continue;
      const writes = v.references.filter(r => r.isWrite() && !r.init);
      const remembered = inside.some(r => r.from.variableScope.block !== owner);
      if (writes.length && remembered) {
        fail(cut, `a callback remembers ${v.name}, which changes`);
        wrong = true;
      }
      // A callback made outside the cut may see it change, too.
      if (inside.some(r => r.isWrite()) && outside.some(r => r.from.variableScope !== v.scope.variableScope)) {
        fail(cut, `${v.name} changes in the cut, and a callback elsewhere uses it`);
        wrong = true;
      }
      if (v.defs.some(d => d.type === 'FunctionName') || v.references.some(r => r.init && r.identifier.start > start)) {
        /* made later: only called by then */
      }
      if (
        inside.some(r => r.isWrite()) &&
        (outside.some(r => r.isRead()) ||
          chain.some(n => /^(For|While|DoWhile)/.test(n.type) && n.start > owner.start && n.start > v.identifiers[0].start))
      )
        set.push(v);
      params.push({ v, first: Math.min(...inside.map(r => r.identifier.start)) });
    }
    if (wrong) continue;
    if (set.length + (back.length ? 1 : 0) > 1) {
      fail(
        cut,
        `it changes ${set.map(v => v.name).join(', ')} and makes ${back.map(b => b.v.name).join(', ') || 'nothing'}: too much to give back`,
      );
      continue;
    }
    if (leaves && (set.length || back.length)) {
      fail(cut, 'it returns and gives something back');
      continue;
    }
    const names = params.sort((a, b) => a.first - b.first).map(p => p.v.name);
    const made = back.map(b => b.v.name);
    const call = `${cut.name}(${names.join(', ')})`;
    const given = made.length === 1 ? made[0] : `{ ${made.join(', ')} }`;
    const gives = set.length ? `\nreturn ${set[0].name};` : made.length ? `\nreturn ${given};` : '';
    // Without a comment of its own, the function takes the one that stood above the statements.
    const lead = cut.says ? '' : /^(\s*\/\/ (?!Stryker).*\n)*/.exec(text.slice(start, end))[0];
    const says = cut.says ? `// ${cut.says}\n` : lead;
    // The owner's value counts where a tail returns.
    const line = set.length
      ? `${set[0].name} = ${call};`
      : made.length
        ? `${back.some(b => b.changes) ? 'let' : 'const'} ${given} = ${call};`
        : leaves &&
            uses(
              found.mine.filter(n => n),
              'ReturnStatement',
            ) &&
            /return [^;]/.test(text.slice(start, end))
          ? `return ${call};`
          : `${call};`;
    // Comments above the owner stay with it.
    let top = home.start;
    for (const c of comments.filter(c => c.end <= top).sort((a, b) => b.start - a.start)) {
      if (/^\s*$/.test(text.slice(c.end, top)) && !/\n\s*\n/.test(text.slice(c.end, top)) && !/^ ?-{3,}/.test(c.value)) top = c.start;
      else break;
    }
    edits.push({
      at: top,
      end: top,
      text: `${says}function ${cut.name}(${names.join(', ')}) {\n${text.slice(start + lead.length, end)}${gives}\n}\n\n`,
    });
    edits.push({ at: start, end, text: line });
    console.log(`${cut.file}:${cut.from} ${line}`);
    if (names.length > 5) console.log(`   ${names.length} parameters: is this a good place to cut?`);
  }
  // Stryker's marks have to stay in pairs.
  let next = text;
  for (const e of edits.map((e, i) => ({ ...e, i })).sort((a, b) => b.at - a.at || b.end - a.end || b.i - a.i))
    next = next.slice(0, e.at) + e.text + next.slice(e.end);
  for (const cut of cuts.filter(c => c.file === file)) {
    const marks = text
      .split('\n')
      .slice(cut.from - 1, cut.to)
      .filter(l => /Stryker (disable|restore)/.test(l));
    if (marks.filter(l => /disable(?! next)/.test(l)).length !== marks.filter(l => /restore/.test(l)).length)
      fail(cut, 'it would tear a pair of Stryker marks apart');
  }
  out.set(file, next);
}

if (bad) {
  console.error(`${bad} cuts don't work; nothing was changed`);
  process.exit(1);
}

for (const [file, text] of out) {
  const free = info => new Set(info.scopes.globalScope.through.map(r => r.identifier.name));
  const before = free(read(fs.readFileSync(path.join(dir, file), 'utf8')));
  const lost = [...free(read(text))].filter(name => !before.has(name));
  if (lost.length) {
    console.error(`${file}: ${lost.join(', ')} would be unknown; nothing was changed there`);
    process.exit(1);
  }
  fs.writeFileSync(path.join(dir, file), text);
}

console.log(`${cuts.length} functions lifted out`);
