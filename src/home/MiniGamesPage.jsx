// Mini Games: eight little chess games with the academy's characters.
// /mini-games shows the shelf; /mini-games/:game opens one game.
import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { ArrowLeft, RotateCcw, Star } from 'lucide-react';
import { CourseChessPiece } from '../components/CourseChessPiece';
import { Character } from '../kids/Characters';
import { GAME_KEYS, createArcade } from './minigames/engine';
import { HOME_COURSE, MINI_GAMES, SitePage, THINKING_LAB } from './site';
import './thinking-lab.css';
import './mini-games.css';

const FILES = 'abcdefgh';
const PIECE_NAMES = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' };
const pieceLabel = (p) => `${p === p.toUpperCase() ? 'white' : 'black'} ${PIECE_NAMES[p.toLowerCase()]}`;

function Shelf({ games, current }) {
  return (
    <ul className="mg-shelf">
      {GAME_KEYS.map((key) => {
        const g = games[key];
        return (
          <li key={key}>
            <Link to={`${MINI_GAMES}/${key}`} className={key === current ? 'is-on' : ''} aria-current={key === current ? 'page' : undefined}>
              <span className="mg-shelf-art"><Character id={g.character} size={54} /></span>
              <span className="mg-shelf-text"><b>{g.name}</b><span>{g.blurb}</span><small>{g.tag}</small></span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function Board({ arcade }) {
  const n = arcade.size();
  const { cells } = arcade.view();
  const squares = [];
  for (let r = n - 1; r >= 0; r -= 1) {
    for (let f = 0; f < n; f += 1) {
      const s = FILES[f] + (r + 1);
      const c = cells[s] || {};
      const cls = ['mg-sq', (f + r) % 2 ? 'is-light' : 'is-dark'];
      if (c.sel) cls.push('is-sel');
      if (c.last) cls.push('is-last');
      if (c.shade) cls.push('is-shade');
      if (c.bad) cls.push('is-bad');
      squares.push(
        <button key={s} type="button" className={cls.join(' ')} onClick={() => arcade.click(s)} aria-label={`${s}${c.p ? `, ${pieceLabel(c.p)}` : ''}${c.dot ? ', you can move here' : ''}`}>
          {c.p && <CourseChessPiece type={c.p.toLowerCase()} color={c.p === c.p.toUpperCase() ? 'w' : 'b'} className="mg-piece" />}
          {c.dot && <i className={c.p ? 'mg-cap' : 'mg-dot'} />}
          {f === 0 && <span className="mg-rank">{r + 1}</span>}
          {r === 0 && <span className="mg-file">{FILES[f]}</span>}
        </button>,
      );
    }
  }
  return <div className="mg-board" style={{ '--n': n }} role="group" aria-label="Game board">{squares}</div>;
}

function WinDialog({ result, onAgain, onClose, nextTo }) {
  const again = useRef(null);
  useEffect(() => {
    again.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="mg-win" role="dialog" aria-modal="true" aria-labelledby="mg-win-title" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="mg-win-card">
        {result.stars != null && (
          <div className="mg-stars" aria-label={`${result.stars} of 3 stars`}>
            {[1, 2, 3].map((i) => <Star key={i} size={40} strokeWidth={2} className={i <= result.stars ? 'is-on' : ''} fill="currentColor" />)}
          </div>
        )}
        <h2 id="mg-win-title">{result.title}</h2>
        <p>{result.text}</p>
        <div className="mg-win-actions">
          <button ref={again} type="button" className="rb-btn rb-btn-clay" onClick={onAgain}>Play again</button>
          {nextTo && <Link className="rb-btn rb-btn-line" to={nextTo} onClick={onClose}>Next game</Link>}
        </div>
      </div>
    </div>
  );
}

function GameView({ arcade, gameKey }) {
  const game = arcade.GAMES[gameKey];
  const [result, setResult] = useState(null);
  arcade.onWin = setResult;
  const { status } = arcade.view();
  const close = () => setResult(null);
  return (
    <>
      <section className="rb-band rb-paper mg-play">
        <div className="rb-wrap">
          <a className="mg-back" href="#more-games"><ArrowLeft size={17} style={{ transform: 'rotate(-90deg)' }} /> All games</a>
          <div className="mg-head">
            <Character id={game.character} size={64} />
            <div><p className="mg-tag">{game.tag}</p><h1>{game.name}</h1></div>
          </div>
          <div className="mg-layout">
            <Board arcade={arcade} />
            <div className="mg-side">
              <div className="mg-status" aria-live="polite"><b>{status[0]}</b><span>{status[1]}</span></div>
              {(game.options || []).map((opt) => (
                <div key={opt.key} className="mg-opt">
                  <p>{opt.label}</p>
                  <div className="mg-pills">
                    {opt.items.map(([value, label]) => (
                      <button key={value} type="button" className="mg-pill" aria-pressed={arcade.state[opt.key] === value} onClick={() => { close(); arcade.setOption(opt.key, value); }}>{label}</button>
                    ))}
                  </div>
                </div>
              ))}
              <div className="mg-pills">
                <button type="button" className="rb-btn rb-btn-clay" onClick={() => { close(); arcade.restart(); }}>New game</button>
                <button type="button" className="rb-btn rb-btn-line" onClick={() => arcade.undo()} disabled={arcade.busy}><RotateCcw size={16} /> Undo</button>
              </div>
              <details className="mg-how" open>
                <summary>How to play</summary>
                <ol>{game.how.map((line) => <li key={line}>{line}</li>)}</ol>
              </details>
            </div>
          </div>
        </div>
      </section>
      {result && <WinDialog result={result} nextTo={`${MINI_GAMES}/${GAME_KEYS[(GAME_KEYS.indexOf(gameKey) + 1) % GAME_KEYS.length]}`} onClose={close} onAgain={() => { close(); arcade.restart(); }} />}
    </>
  );
}

export default function MiniGamesPage() {
  // Like a kids' chess site's Play page, /mini-games opens straight onto a board: the first game is
  // already set up, and the shelf below lets a child switch.
  const { game: param } = useParams();
  const key = param || GAME_KEYS[0];
  const [, setTick] = useState(0);
  const ref = useRef(null);
  if (!ref.current) {
    const arcade = createArcade({ change: () => setTick((t) => t + 1), win: (r) => arcade.onWin?.(r) });
    ref.current = { arcade, opened: null };
  }
  const { arcade } = ref.current;
  const valid = GAME_KEYS.includes(key);
  if (valid && ref.current.opened !== key) { arcade.open(key); ref.current.opened = key; }
  useEffect(() => () => arcade.close(), [arcade]);
  useEffect(() => { if (valid) window.scrollTo(0, 0); }, [key, valid]);

  if (param && !valid) return <Navigate to={MINI_GAMES} replace />;
  const game = valid ? arcade.GAMES[key] : null;

  return (
    <SitePage title={param && game ? `${game.name} · Mini Games` : 'Play · Mini Games'} className="rb-page" plain={{}}>
      {game ? <GameView key={key} arcade={arcade} gameKey={key} /> : (
        <section className="tl-hero rb-cocoa mg-hero">
          <div className="rb-wrap rb-centre">
            <p className="tl-title">Mini games</p>
            <h1>Little chess games, big <em>thinking.</em></h1>
            <p className="mg-lede">Eight board games to play with Pip, Rocco, Bea, Kit, Queenie and King Kip. Pick a game to start. Play alone, with a friend, or against the computer.</p>
          </div>
        </section>
      )}

      <section className={`rb-band ${game ? 'rb-cream' : 'rb-paper'}`} id="more-games">
        <div className="rb-wrap">
          <h2>{param ? 'More mini games' : 'Pick another game'}</h2>
          <Shelf games={arcade.GAMES} current={key} />
        </div>
      </section>

      <section className="rb-band">
        <div className="rb-wrap rb-narrow rb-centre">
          <h2>Every game comes from a <em>lesson.</em></h2>
          <p className="rb-sub">Our cartoon lessons teach each piece first, then these games make it stick.</p>
          <div className="rb-actions" style={{ justifyContent: 'center' }}>
            <Link className="rb-btn rb-btn-clay" to={`${HOME_COURSE}#lessons`}>Watch the cartoon lessons</Link>
            <Link className="rb-btn rb-btn-line" to={THINKING_LAB}>Try the Thinking Lab</Link>
          </div>
        </div>
      </section>
    </SitePage>
  );
}
