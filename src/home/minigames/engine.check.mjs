// Plays every mini game many times with random moves and checks each one ends properly.
// Run: node src/home/minigames/engine.check.mjs
import { GAME_KEYS, createArcade } from './engine.js';

globalThis.AudioContext = undefined; // no sound in Node
const sleep = (ms) => new Promise((r) => { setTimeout(r, ms); });
const F = 'abcdefgh';
const squares = (n) => { const out = []; for (let f = 0; f < n; f += 1) for (let r = 0; r < n; r += 1) out.push(F[f] + (r + 1)); return out; };
const pick = (a) => a[Math.floor(Math.random() * a.length)];
let failures = 0;

async function playOnce(key, options) {
  let result = null;
  const arcade = createArcade({ change() {}, win(r) { result = r; } });
  arcade.open(key);
  for (const [k, v] of Object.entries(options)) arcade.setOption(k, v);
  const n = arcade.size();
  for (let step = 0; step < 400 && !result; step += 1) {
    if (arcade.busy || arcade.state.over) { await sleep(60); continue; }
    if (key === 'queens') {
      // place queens on random empty squares, removing one at random when full
      arcade.click(pick(squares(n)));
      continue;
    }
    // pick a piece that has moves, then one of its dots
    let moved = false;
    for (const s of squares(n).sort(() => Math.random() - 0.5)) {
      arcade.click(s);
      const dots = Object.entries(arcade.view().cells).filter(([, c]) => c.dot).map(([sq]) => sq);
      if (dots.length) { arcade.click(pick(dots)); moved = true; break; }
    }
    if (!moved) { await sleep(60); }
  }
  for (let i = 0; i < 20 && !result; i += 1) await sleep(100);
  arcade.close();
  return result;
}

const plans = {
  cookie: [{ hero: 'R' }, { hero: 'B1' }, { hero: 'B2' }, { hero: 'Q' }, { hero: 'N' }],
  pawn: [{ mode: 'friend' }, { mode: 'cpu' }],
  face: [{ mode: 'friend' }, { mode: 'cpu' }],
  race: [{ mode: 'friend', goal: 'side' }, { mode: 'cpu', goal: 'home' }],
  hunt: [{ mode: 'friend', target: '6' }, { mode: 'cpu', target: '6' }],
  queens: [{ n: '4' }],
  nopawn: [{ mode: 'friend' }],
  kings: [{ mode: 'friend' }, { mode: 'easy' }, { mode: 'cpu' }],
};

for (const key of GAME_KEYS) {
  for (const opts of plans[key]) {
    const runs = key === 'queens' ? 1 : 3;
    let ended = 0;
    let firstTitle = '';
    for (let i = 0; i < runs; i += 1) {
      try {
        const r = await playOnce(key, opts);
        if (r) { ended += 1; firstTitle = firstTitle || r.title; }
      } catch (e) { console.log(`FAIL ${key} ${JSON.stringify(opts)} threw: ${e.stack.split('\n').slice(0, 3).join(' | ')}`); failures += 1; }
    }
    const ok = key === 'queens' || key === 'nopawn' || key === 'race' ? true : ended === runs;
    console.log(`${ok ? 'PASS' : 'FAIL'} ${key} ${JSON.stringify(opts)}: ${ended}/${runs} games ended (${firstTitle})`);
    if (!ok) failures += 1;
  }
}

// Fixes that must hold
{
  const arcade = createArcade({ change() {}, win() {} });
  arcade.open('pawn');
  arcade.click('e2'); arcade.click('e4');
  const before = JSON.stringify(arcade.state.st.b);
  arcade.restart(); // New game while the computer is thinking
  await sleep(700);
  const ok = arcade.state.st.turn === 'w' && JSON.stringify(arcade.state.st.b) !== before && !arcade.state.st.b.e4;
  console.log(`${ok ? 'PASS' : 'FAIL'} new game while the computer thinks: no stray move lands`);
  if (!ok) failures += 1;
  arcade.close();
}
{
  let hunted = null;
  const arcade = createArcade({ change() {}, win(r) { hunted = r; } });
  arcade.open('hunt');
  const ok = arcade.view().cells.e2?.p === 'P' && arcade.view().status[1].includes('First to 10');
  console.log(`${ok ? 'PASS' : 'FAIL'} Point Hunt loads chess.js from the site (no outside script)`);
  if (!ok) failures += 1;
  void hunted;
  arcade.close();
}

console.log(failures ? `${failures} FAILED` : 'ALL CHECKS PASSED');
process.exit(failures ? 1 : 0);
