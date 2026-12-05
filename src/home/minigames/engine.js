// Mini Games: eight small chess games for ages 4 to 6, with the academy's characters.
// Pure game logic. The page (MiniGamesPage.jsx) draws the board from `arcade.view()`.
//
// createArcade(host) returns one arcade. host.change() is called whenever the picture changes,
// host.win({ title, text, stars }) when a game ends.
import { Chess } from 'chess.js';

const F = 'abcdefgh';
const S = (f, r) => F[f] + (r + 1);
const P = (s) => [F.indexOf(s[0]), parseInt(s.slice(1), 10) - 1];
const side = (p) => (p ? (p === p.toUpperCase() ? 'w' : 'b') : null);
const other = (s) => (s === 'w' ? 'b' : 'w');
const D = { R: [[1, 0], [-1, 0], [0, 1], [0, -1]], B: [[1, 1], [1, -1], [-1, 1], [-1, -1]] };
D.Q = D.R.concat(D.B);
D.K = D.Q;
const NJ = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
const on = (x, y) => x >= 0 && x < 8 && y >= 0 && y < 8;
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const rnd = (n) => Math.floor(Math.random() * n);
const pick = (a) => a[rnd(a.length)];
const SQS = [];
for (let f = 0; f < 8; f += 1) for (let r = 0; r < 8; r += 1) SQS.push(S(f, r));

/** Squares a piece on `s` can move to. Board `b` maps squares to 'R', 'p' and so on. */
function targets(b, s, o = {}) {
  const p = b[s];
  if (!p) return [];
  const t = p.toUpperCase();
  const me = side(p);
  const [f, r] = P(s);
  const out = [];
  if ('RBQ'.includes(t)) {
    for (const [dx, dy] of D[t]) {
      let x = f + dx;
      let y = r + dy;
      while (on(x, y)) {
        const q = b[S(x, y)];
        if (q) { if (side(q) !== me && !o.noCap) out.push(S(x, y)); break; }
        out.push(S(x, y));
        x += dx; y += dy;
      }
    }
  } else if (t === 'N' || t === 'K') {
    for (const [dx, dy] of (t === 'N' ? NJ : D.K)) {
      const x = f + dx;
      const y = r + dy;
      if (!on(x, y)) continue;
      const q = b[S(x, y)];
      if (q && (side(q) === me || o.noCap)) continue;
      out.push(S(x, y));
    }
  } else if (t === 'P') {
    const d = me === 'w' ? 1 : -1;
    const st = me === 'w' ? 1 : 6;
    if (on(f, r + d) && !b[S(f, r + d)]) {
      out.push(S(f, r + d));
      if (r === st && !b[S(f, r + 2 * d)]) out.push(S(f, r + 2 * d));
    }
    if (!o.noCap) {
      for (const dx of [-1, 1]) {
        if (!on(f + dx, r + d)) continue;
        const q = b[S(f + dx, r + d)];
        if (q && side(q) !== me) out.push(S(f + dx, r + d));
      }
    }
  }
  return out;
}
const allMoves = (b, me, o) => { const m = []; for (const s in b) if (side(b[s]) === me) for (const t of targets(b, s, o)) m.push([s, t]); return m; };
const play = (b, [s, t]) => { const n = { ...b }; n[t] = n[s]; delete n[s]; return n; };
const count = (b, me) => Object.values(b).filter((p) => side(p) === me).length;

function negamax(st, g, depth, a, bt) {
  const r = g.result(st);
  if (r !== null) return r * (1000 + depth);
  if (depth === 0) return g.evalf(st);
  let best = -1e9;
  for (const m of g.legal(st)) {
    const v = -negamax(g.apply(st, m), g, depth - 1, -bt, -a);
    if (v > best) best = v;
    if (best > a) a = best;
    if (a >= bt) break;
  }
  return best;
}
function bestMove(st, g, depth) {
  let best = -1e9;
  let cands = [];
  for (const m of g.legal(st)) {
    const v = -negamax(g.apply(st, m), g, depth - 1, -1e9, 1e9);
    if (v > best + 1e-9) { best = v; cands = [m]; } else if (Math.abs(v - best) < 1e-9) cands.push(m);
  }
  return pick(cands);
}

let audio = null;
export function beep(f = 660, d = 0.09) {
  try {
    audio = audio || new AudioContext();
    const o = audio.createOscillator();
    const g = audio.createGain();
    o.frequency.value = f;
    g.gain.value = 0.06;
    o.connect(g); g.connect(audio.destination);
    o.start();
    g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + d);
    o.stop(audio.currentTime + d);
  } catch { /* no sound available */ }
}

export const HEROES = { R: 'Rocco', B1: 'Bea (light)', B2: 'Bea (dark)', Q: 'Queenie', N: 'Kit' };

export function createArcade(host) {
  let G = {};
  let cur = null;
  let busy = false;
  let gen = 0; // bumps on every new game, so a late computer move never lands in the wrong game
  const timers = new Set();
  const later = (fn, ms) => { const g = gen; const id = setTimeout(() => { timers.delete(id); if (g === gen) fn(); }, ms); timers.add(id); };
  const draw = () => host.change();
  const win = (title, text, stars) => {
    host.win({ title, text, stars });
    beep(523, 0.12); setTimeout(() => beep(659, 0.12), 130); setTimeout(() => beep(784, 0.2), 260);
  };
  const finish = (fn) => { G.over = true; draw(); later(fn, 250); };
  function aiLater(fn) { busy = true; draw(); later(() => { busy = false; fn(); draw(); }, 450); }
  const whose = (t, mode) => (mode === 'friend' ? (t === 'w' ? 'White’s turn' : 'Black’s turn') : (t === 'w' ? 'Your turn' : 'The computer is thinking…'));

  /* ---------- generic two-sided game on a plain board ---------- */
  function twoSide(cfg) {
    function after() {
      const r = cfg.result(G.st);
      if (r !== null) { finish(() => cfg.end(G.st, r)); return; }
      if (G.mode === 'cpu' && G.st.turn === 'b') {
        aiLater(() => {
          const m = cfg.ai(G.st);
          if (!m) return;
          G.hist.push(G.st); G.st = cfg.apply(G.st, m); G.last = m; beep(500);
          const r2 = cfg.result(G.st);
          if (r2 !== null) finish(() => cfg.end(G.st, r2));
        });
      }
    }
    return {
      init() { G.mode = G.mode || 'cpu'; G.st = cfg.start(); G.hist = []; G.sel = null; G.last = null; },
      view() {
        const st = G.st;
        const cells = {};
        for (const s in st.b) cells[s] = { p: st.b[s] };
        if (G.last) for (const s of G.last) (cells[s] = cells[s] || {}).last = 1;
        if (G.sel) { cells[G.sel].sel = 1; for (const t of cfg.legal(st).filter((m) => m[0] === G.sel)) (cells[t[1]] = cells[t[1]] || {}).dot = 1; }
        return { cells, status: cfg.status(st) };
      },
      click(s) {
        if (busy || G.over) return;
        const st = G.st;
        if (G.mode === 'cpu' && st.turn !== 'w') return;
        const ms = cfg.legal(st);
        if (G.sel) {
          const m = ms.find((x) => x[0] === G.sel && x[1] === s);
          if (m) { G.hist.push(st); G.st = cfg.apply(st, m); G.last = m; G.sel = null; beep(st.b[s] ? 330 : 660); after(); return; }
        }
        G.sel = ms.some((m) => m[0] === s) ? s : null;
      },
      undoMove() {
        if (!G.hist.length || busy) return;
        G.st = G.hist.pop();
        if (G.mode === 'cpu' && G.st.turn !== 'w' && G.hist.length) G.st = G.hist.pop();
        G.over = false; G.last = null; G.sel = null;
      },
    };
  }
  const modeOpt = { label: 'Play against', key: 'mode', items: [['cpu', 'The computer'], ['friend', 'A friend']] };
  const youWon = (w) => G.mode === 'friend' || w === 'w';
  const winnerTitle = (w, good) => (G.mode === 'friend' ? (w === 'w' ? 'White wins!' : 'Black wins!') : (w === 'w' ? good : 'The computer won'));

  /* =============== 1. Cookie Feast =============== */
  function bfs(hero, h, cookies) {
    const idx = {};
    cookies.forEach((c, i) => { idx[c] = i; });
    const full = (1 << cookies.length) - 1;
    const seen = new Set([`${h}|0`]);
    let q = [[h, 0]];
    let d = 0;
    while (q.length) {
      const nq = [];
      for (const [pos, m] of q) {
        if (m === full) return d;
        const b = { [pos]: hero };
        cookies.forEach((c, i) => { if (!(m & (1 << i))) b[c] = 'p'; });
        for (const t of targets(b, pos)) {
          const m2 = t in idx ? m | (1 << idx[t]) : m;
          const k = `${t}|${m2}`;
          if (!seen.has(k)) { seen.add(k); nq.push([t, m2]); }
        }
      }
      q = nq; d += 1;
      if (d > 14) return null;
    }
    return null;
  }
  const light = (s) => (P(s)[0] + P(s)[1]) % 2 === 1;
  const cookie = {
    name: 'Cookie Feast', tag: '1 player', icon: 'R', character: 'rook',
    blurb: 'Eat every frozen cookie with Rocco, Bea, Queenie or Kit.',
    how: ['Your piece is very hungry!', 'The black pieces are frozen cookies. They cannot move or catch you.', 'Eat every cookie by landing on it.', 'Try to finish in as few moves as you can.'],
    options: [{ label: 'Who is hungry?', key: 'hero', items: Object.entries(HEROES) }],
    init() {
      G.hero = G.hero || 'R';
      const t = { R: 'R', B1: 'B', B2: 'B', Q: 'Q', N: 'N' }[G.hero];
      const n = t === 'N' ? 4 : 5;
      let fallback = null;
      for (let tries = 1; tries <= 600; tries += 1) {
        let h;
        do { h = S(rnd(8), rnd(8)); } while ((G.hero === 'B1' && !light(h)) || (G.hero === 'B2' && light(h)));
        const cs = new Set();
        while (cs.size < n) {
          const s = S(rnd(8), rnd(8));
          if (s === h || (t === 'B' && light(s) !== light(h))) continue;
          cs.add(s);
        }
        const arr = [...cs];
        const best = bfs(t, h, arr);
        if (!best) continue;
        if (!fallback || best < fallback.best) fallback = { h, arr, best };
        if (best <= n + 3) break;
      }
      const { h, arr, best } = fallback;
      G.b = { [h]: t };
      arr.forEach((c) => { G.b[c] = pick(['p', 'n', 'b', 'r', 'q']); });
      G.best = best; G.moves = 0; G.hist = []; G.last = null;
    },
    hero() { return Object.keys(G.b).find((k) => side(G.b[k]) === 'w'); },
    view() {
      const cells = {};
      for (const s in G.b) cells[s] = { p: G.b[s] };
      const h = this.hero();
      if (G.last) for (const s of G.last) (cells[s] = cells[s] || {}).last = 1;
      if (!G.over) { cells[h].sel = 1; for (const t of targets(G.b, h)) (cells[t] = cells[t] || {}).dot = 1; }
      const left = count(G.b, 'b');
      return { cells, status: [`${left} cookie${left === 1 ? '' : 's'} left`, `Moves: ${G.moves} · Best possible: ${G.best}`] };
    },
    click(s) {
      if (G.over) return;
      const h = this.hero();
      if (!targets(G.b, h).includes(s)) return;
      G.hist.push({ b: G.b, moves: G.moves });
      const ate = !!G.b[s];
      G.b = play(G.b, [h, s]); G.moves += 1; G.last = [h, s];
      beep(ate ? 880 : 520);
      if (!count(G.b, 'b')) {
        const stars = G.moves <= G.best ? 3 : G.moves <= G.best + 2 ? 2 : 1;
        finish(() => win('All eaten!', `${HEROES[G.hero].replace(/ \(.*\)/, '')} ate every cookie in ${G.moves} moves.`, stars));
      }
    },
    undoMove() { const h = G.hist.pop(); if (h) { G.b = h.b; G.moves = h.moves; G.over = false; G.last = null; } },
  };

  /* =============== 2. Pip's Big March =============== */
  const pawnCfg = {
    start: () => ({ b: { c2: 'P', d2: 'P', e2: 'P', f2: 'P', c7: 'p', d7: 'p', e7: 'p', f7: 'p' }, turn: 'w', winner: null }),
    legal: (st) => allMoves(st.b, st.turn),
    apply: (st, m) => {
      const b = play(st.b, m);
      const r = P(m[1])[1];
      let w = null;
      if ((b[m[1]] === 'P' && r === 7) || (b[m[1]] === 'p' && r === 0) || !count(b, other(st.turn))) w = st.turn;
      return { b, turn: other(st.turn), winner: w };
    },
    result: (st) => (st.winner ? (st.winner === st.turn ? 1 : -1) : (allMoves(st.b, st.turn).length ? null : 0)),
    evalf: (st) => { let v = 0; for (const s in st.b) { const p = st.b[s]; const r = P(s)[1]; const adv = p === 'P' ? r : 7 - r; v += (side(p) === st.turn ? 1 : -1) * (10 + adv * adv * 0.6); } return v; },
    ai: (st) => bestMove(st, pawnCfg, 4),
    status: (st) => [whose(st.turn, G.mode), 'First pawn to reach the far side wins.'],
    end: (st) => {
      if (!st.winner) { win('Everyone is stuck!', 'No pawn can move, so it is a draw. Good game!', null); return; }
      const ok = youWon(st.winner);
      win(winnerTitle(st.winner, 'Pip made it!'), ok ? 'A pawn reached the other side. Well marched!' : 'Try a pawn chain: pawns that hold hands protect each other.', ok ? 3 : null);
    },
  };
  const pawn = Object.assign(twoSide(pawnCfg), {
    name: 'Pip’s Big March', tag: 'Play a friend or the computer', icon: 'P', character: 'pawn',
    blurb: 'Pip’s team races to the other side.',
    how: ['You are White. Pip’s team starts on the second row.', 'Pawns march forward and catch on the slant.', 'On its first move a pawn may jump two squares.', 'Get one pawn to the far side, or catch every black pawn, to win.'],
    options: [modeOpt],
  });

  /* =============== 3. Rocco & Bea Showdown =============== */
  const faceCfg = {
    start: () => ({ b: { e1: 'R', e2: 'R', e3: 'B', e4: 'B', e8: 'r', e7: 'r', e6: 'b', e5: 'b' }, turn: 'w', first: { w: true, b: true }, winner: null }),
    legal: (st) => allMoves(st.b, st.turn, { noCap: st.first[st.turn] }),
    apply: (st, m) => { const b = play(st.b, m); return { b, turn: other(st.turn), first: { ...st.first, [st.turn]: false }, winner: count(b, other(st.turn)) ? null : st.turn }; },
    result: (st) => (st.winner ? (st.winner === st.turn ? 1 : -1) : (faceCfg.legal(st).length ? null : 0)),
    evalf: (st) => { let v = 0; for (const s in st.b) { const p = st.b[s]; v += (side(p) === st.turn ? 1 : -1) * (p.toLowerCase() === 'r' ? 5 : 3); } return v; },
    ai: (st) => bestMove(st, faceCfg, 3),
    status: (st) => [whose(st.turn, G.mode), st.first[st.turn] ? 'First move: no catching yet!' : 'Catch every black piece to win.'],
    end: (st) => {
      if (!st.winner) { win('It’s a draw', 'Nobody can move. Good game!', null); return; }
      const ok = youWon(st.winner);
      win(winnerTitle(st.winner, 'You caught them all!'), ok ? 'Rocco and Bea worked together. Brilliant!' : 'Watch for pieces that are aiming at yours.', ok ? 3 : null);
    },
  };
  const face = Object.assign(twoSide(faceCfg), {
    name: 'Rocco & Bea Showdown', tag: 'Play a friend or the computer', icon: 'B', character: 'bishop',
    blurb: 'Two Roccos and two Beas each, all on one line.',
    how: ['Each side has two Roccos and two Beas, all on one line.', 'Rocco goes straight. Bea goes on a slant.', 'Nobody can catch a piece on their very first move.', 'Catch every piece on the other side to win.'],
    options: [modeOpt],
  });

  /* =============== 4. Kit's Great Race =============== */
  function kdist(goal) {
    const d = {};
    const q = [];
    for (const s of SQS) if (goal(s)) { d[s] = 0; q.push(s); }
    while (q.length) {
      const s = q.shift();
      const [f, r] = P(s);
      for (const [dx, dy] of NJ) { const x = f + dx; const y = r + dy; if (on(x, y) && !(S(x, y) in d)) { d[S(x, y)] = d[s] + 1; q.push(S(x, y)); } }
    }
    return d;
  }
  const raceCfg = {
    goals: () => (G.goal === 'side' ? [(s) => s[1] === '8', (s) => s[1] === '1'] : [(s) => s === 'b8', (s) => s === 'b1']),
    start: () => { const [gw, gb] = raceCfg.goals(); raceCfg.dw = kdist(gw); raceCfg.db = kdist(gb); return { b: { b1: 'N', b8: 'n' }, turn: 'w', winner: null }; },
    legal: (st) => allMoves(st.b, st.turn),
    apply: (st, m) => {
      const b = play(st.b, m);
      const [gw, gb] = raceCfg.goals();
      let w = null;
      if (count(b, other(st.turn)) === 0) w = st.turn;
      else if ((st.turn === 'w' && gw(m[1])) || (st.turn === 'b' && gb(m[1]))) w = st.turn;
      return { b, turn: other(st.turn), winner: w };
    },
    result: (st) => (st.winner ? (st.winner === st.turn ? 1 : -1) : null),
    evalf: (st) => { let w; let bk; for (const s in st.b) { if (st.b[s] === 'N') w = s; else bk = s; } return (st.turn === 'w' ? 1 : -1) * (raceCfg.db[bk] - raceCfg.dw[w]); },
    ai: (st) => bestMove(st, raceCfg, 4),
    status: (st) => [whose(st.turn, G.mode), G.goal === 'side' ? 'Reach the far side first!' : 'Reach the other knight’s home square first!'],
    end: (st) => {
      const ok = youWon(st.winner);
      win(G.mode === 'friend' ? (st.winner === 'w' ? 'White wins the race!' : 'Black wins the race!') : (ok ? 'Kit wins the race!' : 'The computer won'), ok ? 'One, two, turn! What a jumper.' : 'Careful not to land where the other knight can catch you.', ok ? 3 : null);
    },
  };
  const raceBase = twoSide(raceCfg);
  const race = Object.assign(raceBase, {
    name: 'Kit’s Great Race', tag: 'Play a friend or the computer', icon: 'N', character: 'knight',
    blurb: 'Jump in an L to the finish line.',
    how: ['Kit starts on b1. The black knight starts on b8.', 'Jump in an L: one, two, turn!', 'Race to the finish line.', 'You also win if you land on the other knight.'],
    options: [modeOpt, { label: 'Finish line', key: 'goal', items: [['side', 'Far side (easier)'], ['home', 'Home square']] }],
  });
  const raceInit = raceBase.init;
  race.init = () => { G.goal = G.goal || 'side'; raceInit(); };

  /* =============== 5 & 7. Point Hunt and No-Pawn Battle (real chess rules) =============== */
  const pieceAt = (c, s) => c.get(s) || null;
  function evalChess(c, me) { let v = 0; for (const s of SQS) { const q = pieceAt(c, s); if (q && q.type !== 'k') v += (q.color === me ? 1 : -1) * VAL[q.type]; } return v; }
  function aiChess(cfg) {
    const c = G.c;
    const me = c.turn();
    let best = -1e9;
    let cand = [];
    for (const m of c.moves({ verbose: true })) {
      c.move({ from: m.from, to: m.to, promotion: 'q' });
      const pts1 = { ...G.pts };
      if (m.captured) pts1[me] += VAL[m.captured];
      let v;
      const r = cfg.result(pts1);
      if (r && r.w === me) v = 1e5;
      else if (r && r.draw) v = -50;
      else {
        let worst = 1e9;
        for (const m2 of c.moves({ verbose: true })) {
          c.move({ from: m2.from, to: m2.to, promotion: 'q' });
          const pts2 = { ...pts1 };
          if (m2.captured) pts2[other(me)] += VAL[m2.captured];
          const r2 = cfg.result(pts2);
          const s = r2 && r2.w && r2.w !== me ? -1e5 : evalChess(c, me);
          c.undo();
          if (s < worst) worst = s;
          if (worst <= best) break;
        }
        v = worst === 1e9 ? evalChess(c, me) : worst;
      }
      c.undo();
      if (v > best) { best = v; cand = [m]; } else if (v === best) cand.push(m);
    }
    return pick(cand);
  }
  function chessGame(cfg) {
    function doMove(m) {
      G.ph.push({ ...G.pts });
      const r = G.c.move({ from: m.from, to: m.to, promotion: 'q' });
      if (r.captured) G.pts[r.color] += VAL[r.captured];
      G.last = [m.from, m.to];
      beep(r.captured ? 330 : 660);
    }
    function afterC() {
      const r = cfg.result();
      if (r) { finish(() => endMsg(r, cfg.good, cfg.tip)); return; }
      if (G.mode === 'cpu' && G.c.turn() === 'b') {
        aiLater(() => {
          const m = aiChess(cfg);
          if (!m) return;
          doMove(m);
          const r2 = cfg.result();
          if (r2) finish(() => endMsg(r2, cfg.good, cfg.tip));
        });
      }
    }
    return {
      ...cfg,
      init() { G.mode = G.mode || 'cpu'; G.target = G.target || '10'; G.c = new Chess(cfg.fen); G.pts = { w: 0, b: 0 }; G.ph = []; G.sel = null; G.last = null; },
      view() {
        const cells = {};
        for (const s of SQS) { const q = pieceAt(G.c, s); if (q) cells[s] = { p: q.color === 'w' ? q.type.toUpperCase() : q.type }; }
        if (G.last) for (const s of G.last) (cells[s] = cells[s] || {}).last = 1;
        if (G.sel) { cells[G.sel].sel = 1; for (const m of G.c.moves({ square: G.sel, verbose: true })) (cells[m.to] = cells[m.to] || {}).dot = 1; }
        return { cells, status: [whose(G.c.turn(), G.mode) + (G.c.isCheck() ? ' · Check!' : ''), cfg.sub()] };
      },
      click(s) {
        if (busy || G.over) return;
        const t = G.c.turn();
        if (G.mode === 'cpu' && t !== 'w') return;
        if (G.sel) {
          const m = G.c.moves({ square: G.sel, verbose: true }).find((x) => x.to === s);
          if (m) { doMove(m); G.sel = null; afterC(); return; }
        }
        const q = pieceAt(G.c, s);
        G.sel = q && q.color === t && G.c.moves({ square: s }).length ? s : null;
      },
      undoMove() {
        if (busy || !G.ph.length) return;
        const n = G.mode === 'cpu' && G.c.turn() === 'w' && G.ph.length > 1 ? 2 : 1;
        for (let i = 0; i < n; i += 1) { G.c.undo(); G.pts = G.ph.pop(); }
        G.over = false; G.last = null; G.sel = null;
      },
    };
  }
  function endMsg(r, good, tip) {
    if (r.draw) { win('It’s a draw', 'Nobody could win this time. Good game!', null); return; }
    const ok = youWon(r.w);
    win(winnerTitle(r.w, good), ok ? 'Great thinking!' : tip, ok ? 3 : null);
  }
  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const hunt = chessGame({
    name: 'Point Hunt', tag: 'Play a friend or the computer', icon: 'Q', character: 'queen', fen: START,
    blurb: 'Real chess: catch pieces and score points.',
    how: ['Play real chess, but count points for every piece you catch.', 'Pip = 1, Kit = 3, Bea = 3, Rocco = 5, Queenie = 9.', 'The first player to reach the target wins.', 'Checkmate also wins straight away.'],
    options: [modeOpt, { label: 'Target', key: 'target', items: [['6', '6 points'], ['10', '10 points'], ['20', '20 points']] }],
    sub: () => `Points: ${G.mode === 'friend' ? 'White' : 'You'} ${G.pts.w} · ${G.mode === 'friend' ? 'Black' : 'Computer'} ${G.pts.b} · First to ${G.target}`,
    // `pts` lets the computer test the score after moves it is only trying out.
    result: (pts = G.pts) => {
      const c = G.c;
      const T = +G.target;
      if (pts.w >= T) return { w: 'w' };
      if (pts.b >= T) return { w: 'b' };
      if (c.isCheckmate()) return { w: other(c.turn()) };
      if (c.isGameOver()) return { draw: 1 };
      return null;
    },
    good: 'You reached the target!', tip: 'Look for pieces nobody is guarding.',
  });
  const nopawn = chessGame({
    name: 'No-Pawn Battle', tag: 'Play a friend or the computer', icon: 'K', character: 'king', fen: 'rnbqkbnr/8/8/8/8/8/8/RNBQKBNR w - - 0 1',
    blurb: 'Chess with no pawns. Catch them all!',
    how: ['Chess with no pawns, so pieces meet fast!', 'Catch every piece except the king to win.', 'Checkmate also wins.', 'Before you move, ask: who can catch my piece?'],
    options: [modeOpt],
    sub: () => 'Catch every piece except the king.',
    result: () => {
      const c = G.c;
      if (c.isCheckmate()) return { w: other(c.turn()) };
      for (const col of ['w', 'b']) {
        let n = 0;
        for (const s of SQS) { const q = pieceAt(c, s); if (q && q.color === col && q.type !== 'k') n += 1; }
        if (!n) return { w: other(col) };
      }
      if (c.isGameOver()) return { draw: 1 };
      return null;
    },
    good: 'Victory!', tip: 'Keep your pieces guarded next time.',
  });

  /* =============== 6. Queenie's Safe Spots =============== */
  const hits = (a, b) => { const [f1, r1] = P(a); const [f2, r2] = P(b); return f1 === f2 || r1 === r2 || Math.abs(f1 - f2) === Math.abs(r1 - r2); };
  const queens = {
    name: 'Queenie’s Safe Spots', tag: '1 player puzzle', icon: 'Q', character: 'queen',
    blurb: 'Place queens where none can catch another.',
    how: ['Tap a square to place Queenie. Tap again to take her away.', 'Queens must not attack each other: not on the same row, column or slant.', 'Red squares show where a queen is attacking.', 'Fill the board with the right number of safe queens!'],
    options: [{ label: 'Board size', key: 'n', items: [['4', '4 × 4 (easy)'], ['5', '5 × 5'], ['6', '6 × 6'], ['8', '8 × 8 (expert)']] }, { label: 'Help', key: 'help', items: [['on', 'Show attacks'], ['off', 'Hide attacks']] }],
    size: 4,
    init() { G.n = G.n || '4'; G.help = G.help || 'on'; this.size = +G.n; G.q = []; G.hist = []; },
    view() {
      const n = this.size;
      const cells = {};
      for (let f = 0; f < n; f += 1) for (let r = 0; r < n; r += 1) { const s = S(f, r); cells[s] = {}; if (G.help === 'on' && !G.q.includes(s) && G.q.some((q) => hits(q, s))) cells[s].shade = 1; }
      for (const q of G.q) { cells[q].p = 'Q'; if (G.q.some((o) => o !== q && hits(o, q))) cells[q].bad = 1; }
      const bad = G.q.filter((q) => cells[q].bad).length;
      return { cells, status: [`${G.q.length} of ${n} queens placed${bad ? ' · Some queens can catch each other!' : ''}`, `Place ${n} queens so none can catch another.`] };
    },
    click(s) {
      if (G.over) return;
      if (!G.q.includes(s) && G.q.length >= this.size) return;
      G.hist.push([...G.q]);
      G.q = G.q.includes(s) ? G.q.filter((x) => x !== s) : [...G.q, s];
      beep(600);
      if (G.q.length === this.size && !G.q.some((a) => G.q.some((b) => a !== b && hits(a, b)))) {
        const n = this.size;
        finish(() => win('Everyone is safe!', `You placed ${n} queens and none can catch another.`, n >= 6 ? 3 : n === 5 ? 2 : 1));
      }
    },
    undoMove() { if (G.hist.length) { G.q = G.hist.pop(); G.over = false; } },
  };

  /* =============== 8. King Kip's Walk =============== */
  const adj = (a, b) => { const [x1, y1] = P(a); const [x2, y2] = P(b); return Math.max(Math.abs(x1 - x2), Math.abs(y1 - y2)) <= 1; };
  const kmoves = (k, o) => targets({ [k]: 'K' }, k).filter((t) => !adj(t, o));
  const memo = new Map();
  function kwin(w, b, wt, left) {
    if (w[1] === '8') return true;
    const key = w + b + wt + left;
    if (memo.has(key)) return memo.get(key);
    let r;
    if (wt) r = left > 0 && kmoves(w, b).some((n) => kwin(n, b, false, left - 1));
    else { const ms = kmoves(b, w); r = !ms.length ? kwin(w, b, true, left) : ms.every((n) => kwin(w, n, true, left)); }
    memo.set(key, r);
    return r;
  }
  const kings = {
    name: 'King Kip’s Walk', tag: 'Play a friend or the computer', icon: 'K', character: 'king',
    blurb: 'Walk King Kip to the far row. Kings never touch!',
    how: ['King Kip starts on e1 and must reach the far row.', 'Kings may never stand next to each other.', 'You have 10 moves. If Black keeps you out, Black wins.', 'Secret tip: count the squares between the kings!'],
    options: [{ label: 'Play against', key: 'mode', items: [['easy', 'Computer (easy)'], ['cpu', 'Computer (tricky)'], ['friend', 'A friend']] }],
    init() { G.mode = G.mode || 'easy'; G.w = 'e1'; G.b = 'e8'; G.turn = 'w'; G.left = 10; G.hist = []; G.last = null; },
    view() {
      const cells = { [G.w]: { p: 'K' }, [G.b]: { p: 'k' } };
      if (G.last) for (const s of G.last) (cells[s] = cells[s] || {}).last = 1;
      if (!G.over && (G.mode === 'friend' || G.turn === 'w')) {
        const me = G.turn === 'w' ? G.w : G.b;
        const op = G.turn === 'w' ? G.b : G.w;
        cells[me].sel = 1;
        for (const t of kmoves(me, op)) (cells[t] = cells[t] || {}).dot = 1;
      }
      return { cells, status: [whose(G.turn, G.mode === 'friend' ? 'friend' : 'cpu'), `King Kip has ${G.left} move${G.left === 1 ? '' : 's'} left to reach row 8.`] };
    },
    click(s) {
      if (busy || G.over) return;
      if (G.mode !== 'friend' && G.turn !== 'w') return;
      const me = G.turn === 'w' ? G.w : G.b;
      const op = G.turn === 'w' ? G.b : G.w;
      if (!kmoves(me, op).includes(s)) return;
      G.hist.push({ w: G.w, b: G.b, turn: G.turn, left: G.left });
      this.step(s);
      if (!G.over && G.mode !== 'friend' && G.turn === 'b') {
        aiLater(() => {
          const ms = kmoves(G.b, G.w);
          let m = pick(ms);
          if (G.mode === 'cpu') { const hold = ms.filter((n) => !kwin(G.w, n, true, G.left)); if (hold.length) m = pick(hold); }
          this.step(m);
        });
      }
    },
    // `s` is undefined when the side to move has no square: then the turn passes.
    step(s) {
      if (s) beep(620);
      if (G.turn === 'w') {
        if (s) { G.last = [G.w, s]; G.w = s; }
        G.left -= 1; G.turn = 'b';
        if (G.w[1] === '8') { const left = G.left; finish(() => win('King Kip made it!', `You reached the far row with ${left} move${left === 1 ? '' : 's'} to spare.`, left >= 3 ? 3 : left >= 1 ? 2 : 1)); return; }
        if (G.mode === 'friend' && !kmoves(G.b, G.w).length) this.step(undefined);
      } else {
        if (s) { G.last = [G.b, s]; G.b = s; }
        G.turn = 'w';
        if (G.left === 0) { finish(() => win(G.mode === 'friend' ? 'Black wins!' : 'Blocked!', 'Black kept King Kip out. Tip: start with e2 and keep facing the other king.', null)); return; }
        if (!kmoves(G.w, G.b).length) this.step(undefined);
      }
    },
    undoMove() { if (busy) return; const h = G.hist.pop(); if (!h) return; Object.assign(G, h); G.over = false; G.last = null; },
  };

  const GAMES = { cookie, pawn, face, race, hunt, queens, nopawn, kings };

  return {
    GAMES,
    get busy() { return busy; },
    get state() { return G; },
    open(key) {
      gen += 1; busy = false; timers.forEach(clearTimeout); timers.clear();
      cur = GAMES[key]; G = {}; cur.init();
    },
    restart() { gen += 1; busy = false; timers.forEach(clearTimeout); timers.clear(); G.over = false; cur.init(); draw(); },
    setOption(key, value) { G[key] = value; this.restart(); },
    size: () => cur.size || 8,
    view: () => cur.view(),
    click(s) { cur.click(s); draw(); },
    undo() { cur.undoMove(); draw(); },
    close() { gen += 1; timers.forEach(clearTimeout); timers.clear(); },
  };
}

export const GAME_KEYS = ['cookie', 'pawn', 'face', 'race', 'hunt', 'queens', 'nopawn', 'kings'];
