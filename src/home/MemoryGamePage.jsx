// Number Memory: a short brain game for children, open to everyone.
// A number shows for a few seconds, then hides; the child types it back with big buttons.
// Each right answer adds one digit. Our own build of the idea from the numGame project.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Delete, RotateCcw, Star } from 'lucide-react';
import { HOME_COURSE, NAV, SitePage } from './site';
import './memory-game.css';

const BEST_KEY = 'ta-memory-best';
const showTime = (digits) => 2000 + digits * 600;

function makeNumber(digits) {
  let n = String(Math.floor(Math.random() * 9) + 1);
  for (let i = 1; i < digits; i += 1) n += Math.floor(Math.random() * 10);
  return n;
}

function readBest() {
  try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch { return 0; }
}
function saveBest(level) {
  try { localStorage.setItem(BEST_KEY, String(level)); } catch { /* private mode */ }
}

const CHEERS = ['Super memory!', 'Well done!', 'Brilliant!', 'You got it!', 'Amazing!'];

export function NumberMemory() {
  const [state, setState] = useState('ready'); // ready | showing | answer | right | wrong
  const [level, setLevel] = useState(1);
  const [target, setTarget] = useState('');
  const [answer, setAnswer] = useState('');
  const [best, setBest] = useState(readBest);
  const timer = useRef(null);

  const start = useCallback((lvl) => {
    clearTimeout(timer.current);
    setTarget(makeNumber(lvl));
    setAnswer('');
    setState('showing');
    timer.current = setTimeout(() => setState('answer'), showTime(lvl));
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  const check = useCallback(() => {
    if (state !== 'answer' || !answer) return;
    if (answer === target) {
      if (level > best) { setBest(level); saveBest(level); }
      setState('right');
      timer.current = setTimeout(() => { setLevel(level + 1); start(level + 1); }, 1300);
    } else {
      setState('wrong');
    }
  }, [answer, best, level, start, state, target]);

  const press = useCallback((key) => {
    if (state !== 'answer') return;
    if (key === 'back') setAnswer((a) => a.slice(0, -1));
    else setAnswer((a) => (a.length < target.length ? a + key : a));
  }, [state, target.length]);

  // A keyboard works too, for older children and parents on a laptop.
  useEffect(() => {
    const onKey = (e) => {
      if (/^\d$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') press('back');
      else if (e.key === 'Enter') check();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [check, press]);

  const restart = () => { setLevel(1); start(1); };

  return (
    <div className="mg-card" aria-live="polite">
      <div className="mg-top">
        <span className="mg-level">Level {level}</span>
        <span className="mg-best"><Star size={15} fill="currentColor" /> Best: {best || '–'}</span>
      </div>

      {state === 'ready' && (
        <div className="mg-stage">
          <div className="mg-demo" aria-hidden="true">7 · 3 · 9</div>
          <h2>Can you remember the number?</h2>
          <p>A number will show for a few seconds, then hide. Tap the same number back. Every right answer adds one more digit.</p>
          <button type="button" className="rb-btn rb-btn-clay mg-go" onClick={() => start(level)}>Let’s play</button>
        </div>
      )}

      {state === 'showing' && (
        <div className="mg-stage">
          <span className="mg-hint">Look carefully…</span>
          <div className="mg-number" key={target}>{target}</div>
          <div className="mg-bar"><span style={{ animationDuration: `${showTime(target.length)}ms` }} /></div>
        </div>
      )}

      {(state === 'answer' || state === 'right') && (
        <div className="mg-stage">
          <span className="mg-hint">{state === 'right' ? CHEERS[level % CHEERS.length] : 'What was the number?'}</span>
          <div className={`mg-slots ${state === 'right' ? 'is-right' : ''}`} aria-label={`Your answer: ${answer || 'empty'}`}>
            {Array.from({ length: target.length }, (_, i) => <span key={i} className={answer[i] ? 'is-filled' : ''}>{answer[i] || ''}</span>)}
          </div>
          <div className="mg-pad">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
              <button key={d} type="button" onClick={() => press(d)} disabled={state !== 'answer'}>{d}</button>
            ))}
            <button type="button" className="is-soft" onClick={() => press('back')} disabled={state !== 'answer' || !answer} aria-label="Delete"><Delete size={24} /></button>
            <button type="button" onClick={() => press('0')} disabled={state !== 'answer'}>0</button>
            <button type="button" className="is-check" onClick={check} disabled={state !== 'answer' || answer.length !== target.length}>Check</button>
          </div>
        </div>
      )}

      {state === 'wrong' && (
        <div className="mg-stage">
          <h2>So close!</h2>
          <div className="mg-compare">
            <div><small>The number was</small><b className="is-right">{target}</b></div>
            <div><small>You tapped</small><b>{answer}</b></div>
          </div>
          <p>You reached level {level}. Want to try this level again?</p>
          <div className="mg-again">
            <button type="button" className="rb-btn rb-btn-clay" onClick={() => start(level)}>Try level {level} again</button>
            {level > 1 && <button type="button" className="rb-btn rb-btn-line" onClick={restart}><RotateCcw size={17} /> Start from level 1</button>}
          </div>
        </div>
      )}
    </div>
  );
}

export default function MemoryGamePage() {
  return (
    <SitePage title="Number Memory game" className="rb-page" plain={{ links: NAV }}>
      <section className="rb-band rb-cream mg-band">
        <div className="rb-wrap rb-centre">
          <span className="rb-eyebrow">Brain game · Open to everyone</span>
          <h1>Number <em>Memory</em></h1>
          <p className="rb-lead">A quick game that trains focus and memory, the same skills chess builds. Play together with your child.</p>
          <NumberMemory />
        </div>
      </section>

      <section className="rb-band">
        <div className="rb-wrap rb-narrow rb-centre">
          <h2>Why memory games help</h2>
          <p className="rb-sub">Holding a number in mind is working memory: the same skill a child uses to remember where the pieces are and plan a move ahead. A few minutes a day makes a difference.</p>
          <div className="rb-actions" style={{ justifyContent: 'center' }}>
            <Link className="rb-btn rb-btn-clay" to={`${HOME_COURSE}#lessons`}>Watch the cartoon lessons</Link>
            <Link className="rb-btn rb-btn-line" to="/programs">See live classes</Link>
          </div>
        </div>
      </section>
    </SitePage>
  );
}
