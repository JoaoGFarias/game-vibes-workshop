async () => {
  const wait = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 100 && !window.T; i++) await wait(100);
  const out = {};
  const errs = [];
  const $ = id => document.getElementById(id);
  const key = (k, c = k) => {
    for (const type of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(type, { key: k, code: c, bubbles: true }));
  };
  const until = async f => {
    for (let i = 0; i < 200 && !f(); i++) await wait(30);
    return !!f();
  };
  addEventListener('error', e => errs.push(e.message));
  key(' ', 'Space');
  out.started = await until(() => T.state === 'playing');
  while (T.g.score < 3) T.g.at.x !== T.g.gem.x ? T.go(Math.sign(T.g.gem.x - T.g.at.x), 0) : T.go(0, Math.sign(T.g.gem.y - T.g.at.y));
  out.scored = await until(() => $('score').textContent === '3');
  key('Escape', 'Escape');
  out.paused = await until(() => T.state === 'paused');
  key('Escape', 'Escape');
  out.resumed = await until(() => T.state === 'playing');
  T.tick(120 * 31);
  out.momentSeen = T.state === 'ending' && !$('over').classList.contains('show');
  out.ended = await until(() => T.state === 'won');
  out.told = /3/.test($('over-detail').textContent);
  key(' ', 'Space');
  out.again = await until(() => T.state === 'playing' && T.g.score === 0);
  T.tick(120 * 31);
  await wait(700); // the key that ended the round doesn't count at once
  key(' ', 'Space');
  out.skipped = T.state === 'ending' && (await until(() => T.state === 'won'));
  return JSON.stringify({ ok: !errs.length && Object.values(out).every(Boolean), out, errs });
}
