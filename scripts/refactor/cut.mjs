// node cut.mjs <src file> <plan>: turns "name | first words of the first line | first words of the last line | comment" into line numbers for extract.mjs.
// The search goes on from the last cut, so a plan reads from top to bottom. "words +2" means two lines further. A line "@ words" moves on to the line with those words.
import fs from 'node:fs';
const [file, plan] = process.argv.slice(2);
const lines = fs.readFileSync(file, 'utf8').split('\n');
let at = 0;
const seek = (words, from) => {
  const i = lines.findIndex((l, n) => n >= from && l.trim().startsWith(words));
  if (i < 0) throw Error(`not found after line ${from + 1}: ${words}`);
  return i;
};

for (const row of fs.readFileSync(plan, 'utf8').split('\n').filter(Boolean)) {
  if (row.startsWith('@ ')) {
    at = seek(row.slice(2), at);
    continue;
  }
  const [name, first, last, says] = row.split(' | ').map(s => s.trim());
  const from = seek(first, at);
  let to =
    last === '}' || last === '});'
      ? lines.findIndex((l, n) => n > from && /^\s*[})\]]+;?$/.test(l) && l.search(/\S/) === lines[from].search(/\S/))
      : last
        ? seek(last.replace(/ \+\d+$/, ''), from) + Number(/ \+(\d+)$/.exec(last)?.[1] ?? 0)
        : from;
  console.log(`${file}:${from + 1}-${to + 1} ${name}${says ? ` // ${says}` : ''}`);
  at = to + 1;
}
