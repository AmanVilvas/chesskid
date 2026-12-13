// Mini Games: eight little chess games with the academy's characters.
// /mini-games shows the shelf; /mini-games/:game opens one game.
import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Brain, ChevronRight, HelpCircle, Mountain, Play, RotateCcw, Sparkles, Star, Undo2 } from 'lucide-react';
import { CourseChessPiece } from '../components/CourseChessPiece';
import { Character } from '../kids/Characters';
import { GAME_KEYS, createArcade } from './minigames/engine';
import { HOME_COURSE, MINI_GAMES, SitePage, THINKING_LAB } from './site';
import './thinking-lab.css';
import './mini-games.css';
import './watch.css';
import './play.css';

const FILES = 'abcdefgh';
const PIECE_NAMES = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' };
const pieceLabel = (p) => `${p === p.toUpperCase() ? 'white' : 'black'} ${PIECE_NAMES[p.toLowerCase()]}`;

/** Colour of each crew member, used for the game buttons. */
const CREW_COLOUR = { rook: '#FF7A59', knight: '#3FA7F5', pawn: '#FFB020', bishop: '#FF5C8A', queen: '#B46CF0', king: '#35C27A' };

/** One row of big round character buttons: one tap switches game. */
function GamePicker({ games, current }) {
  return (
    <nav className="tp-picker" aria-label="Choose a game">
      <ul>
        {GAME_KEYS.map((key) => {
          const g = games[key];
          return (
            <li key={key}>
              <Link to={`${MINI_GAMES}/${key}`} className={key === current ? 'is-on' : ''} aria-current={key === current ? 'page' : undefined} style={{ '--c': CREW_COLOUR[g.character] }}>
                <span className="tp-picker-art"><Character id={g.character} size={58} /></span>
                <b>{g.name}</b>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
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
          <button ref={again} type="button" className="tw-btn tw-btn-play" onClick={onAgain}><RotateCcw size={22} /> Play again</button>
          {nextTo && <Link className="tw-btn tw-btn-next" to={nextTo} onClick={onClose}>Next game <ChevronRight size={24} /></Link>}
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
  const colour = CREW_COLOUR[game.character];
  return (
    <>
      <section className="tp-stage" style={{ '--c': colour }}>
        <div className="tp-wrap">
          <GamePicker games={arcade.GAMES} current={gameKey} />
          <div className="tp-layout">
            <div className="tp-board">
              <Board arcade={arcade} />
            </div>
            <div className="tp-side">
              <div className="tp-head">
                <span className="tp-head-art"><Character id={game.character} size={80} mood="happy" /></span>
                <div><small>{game.tag}</small><h1>{game.name}</h1></div>
              </div>
              <div className="tp-status" aria-live="polite"><b>{status[0]}</b>{status[1] && <span>{status[1]}</span>}</div>
              <div className="tp-buttons">
                <button type="button" className="tw-btn tw-btn-play" onClick={() => { close(); arcade.restart(); }}><Sparkles size={22} /> New game</button>
                <button type="button" className="tw-btn tp-btn-undo" onClick={() => arcade.undo()} disabled={arcade.busy}><Undo2 size={22} /> Undo</button>
              </div>
              {(game.options || []).map((opt) => (
                <div key={opt.key} className="tp-opt">
                  <p>{opt.label}</p>
                  <div className="tp-pills">
                    {opt.items.map(([value, label]) => (
                      <button key={value} type="button" className="tp-pill" aria-pressed={arcade.state[opt.key] === value} onClick={() => { close(); arcade.setOption(opt.key, value); }}>{label}</button>
                    ))}
                  </div>
                </div>
              ))}
              <details className="tp-how" open>
                <summary><HelpCircle size={22} /> How to play</summary>
                <ol>{game.how.map((line, i) => <li key={line}><b>{i + 1}</b>{line}</li>)}</ol>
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
    <SitePage title={param && game ? `${game.name} · Play` : 'Play · Chess games'} className="rb-page tp-page" plain={{}}>
      <GameView key={key} arcade={arcade} gameKey={key} />
      <section className="tp-more">
        <div className="tp-wrap tp-more-row">
          <Link className="tp-more-card tp-more-watch" to={HOME_COURSE}><Play size={34} fill="currentColor" /><span><b>Learn the moves</b>Watch a 2-minute cartoon</span></Link>
          <Link className="tp-more-card tp-more-mountain" to="/play"><Mountain size={36} /><span><b>Crown Mountain</b>A chess adventure, day by day</span></Link>
          <Link className="tp-more-card tp-more-lab" to={THINKING_LAB}><Brain size={36} /><span><b>Thinking Lab</b>Quick brain games</span></Link>
        </div>
      </section>
    </SitePage>
  );
}
