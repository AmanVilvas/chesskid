// Thinking Lab: short brain tests in the academy style. The first is Number Memory,
// which follows the classic number-memory test: see a number, it hides, type it back;
// each level adds one digit, and one wrong answer ends the run.
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Hash, RotateCcw, Star } from 'lucide-react';
import { HOME_COURSE, NAV, SitePage } from './site';
import './thinking-lab.css';

const BEST_KEY = 'ta-lab-number-best';
const showTime = (digits) => 1000 + digits * 700;

function makeNumber(digits) {
  let n = String(Math.floor(Math.random() * 9) + 1);
  for (let i = 1; i < digits; i += 1) n += Math.floor(Math.random() * 10);
  return n;
}
function readBest() {
  try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch { return 0; }
}
function saveBest(level) {
  try { localStorage.setItem(BEST_KEY, String(level)); } catch { /* private window */ }
}

/** Shows the answer digit by digit, striking through the ones that do not match. */
function Marked({ answer, target }) {
  if (!answer) return <span className="tl-empty">(nothing)</span>;
  return answer.split('').map((d, i) => <span key={i} className={d === target[i] ? '' : 'tl-miss'}>{d}</span>);
}

export function NumberMemory() {
  const [stage, setStage] = useState('start'); // start | show | ask | result
  const [level, setLevel] = useState(1);
  const [target, setTarget] = useState('');
  const [answer, setAnswer] = useState('');
  const [best, setBest] = useState(readBest);
  const timer = useRef(null);
  const input = useRef(null);
  const next = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (stage === 'ask') input.current?.focus();
    if (stage === 'result') next.current?.focus();
  }, [stage]);

  const play = (lvl) => {
    clearTimeout(timer.current);
    setLevel(lvl);
    setTarget(makeNumber(lvl));
    setAnswer('');
    setStage('show');
    timer.current = setTimeout(() => setStage('ask'), showTime(lvl));
  };

  const submit = (e) => {
    e.preventDefault();
    if (!answer) return;
    if (answer === target && level > best) { setBest(level); saveBest(level); }
    setStage('result');
  };

  const right = answer === target;

  return (
    <div className="tl-test" aria-live="polite">
      {stage === 'start' && (
        <div className="tl-screen">
          <span className="tl-icon"><Hash size={44} strokeWidth={2.4} /></span>
          <h2>Number Memory</h2>
          <p>Most adults can hold about 7 digits in mind at once. How far can you go?</p>
          <button type="button" className="rb-btn rb-btn-gold tl-go" onClick={() => play(1)}>Start</button>
          {best > 0 && <small className="tl-best"><Star size={14} fill="currentColor" /> Your best: level {best}</small>}
        </div>
      )}

      {stage === 'show' && (
        <div className="tl-screen">
          <div className="tl-number" key={target}>{target}</div>
          <div className="tl-bar"><span style={{ animationDuration: `${showTime(target.length)}ms` }} /></div>
        </div>
      )}

      {stage === 'ask' && (
        <form className="tl-screen" onSubmit={submit}>
          <h2>What was the number?</h2>
          <p className="tl-quiet">Press Enter to submit</p>
          <input
            ref={input}
            className="tl-input"
            value={answer}
            onChange={(e) => setAnswer(e.target.value.replace(/\D/g, ''))}
            inputMode="numeric"
            autoComplete="off"
            aria-label="Type the number"
          />
          <button type="submit" className="rb-btn rb-btn-gold tl-go" disabled={!answer}>Submit</button>
        </form>
      )}

      {stage === 'result' && (
        <div className="tl-screen">
          <dl className="tl-compare">
            <div><dt>Number</dt><dd>{target}</dd></div>
            <div><dt>Your answer</dt><dd><Marked answer={answer} target={target} /></dd></div>
          </dl>
          <p className="tl-level">Level {level}</p>
          {right ? (
            <button ref={next} type="button" className="rb-btn rb-btn-gold tl-go" onClick={() => play(level + 1)}>Next</button>
          ) : (
            <>
              <p className="tl-quiet">You remembered {level - 1} {level - 1 === 1 ? 'digit' : 'digits'}. {best > 0 && `Your best is level ${best}.`}</p>
              <button ref={next} type="button" className="rb-btn rb-btn-gold tl-go" onClick={() => play(1)}><RotateCcw size={18} /> Try again</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

const ABOUT = [
  ['How it works', 'A number appears for a few seconds, then hides. Type it back. Each right answer adds one digit, and one wrong answer ends the run.'],
  ['What it measures', 'Working memory: how much you can hold in mind at once. Chess players use it all the time, keeping track of pieces and planning moves ahead.'],
  ['Play it together', 'Read the number aloud with your child, or let them try short levels first. Grown-ups usually reach 7 or 8.'],
];

export default function ThinkingLabPage() {
  return (
    <SitePage title="Thinking Lab" className="rb-page" plain={{ links: NAV.filter(([to]) => to !== '/thinking-lab') }}>
      <section className="tl-hero rb-cocoa">
        <div className="rb-wrap rb-centre">
          <span className="rb-eyebrow">Thinking Lab</span>
          <NumberMemory />
        </div>
      </section>

      <section className="rb-band rb-paper">
        <div className="rb-wrap">
          <ul className="rb-three">
            {ABOUT.map(([title, text]) => <li key={title} className="rb-card tl-card"><h3>{title}</h3><p>{text}</p></li>)}
          </ul>
        </div>
      </section>

      <section className="rb-band rb-cream">
        <div className="rb-wrap rb-narrow rb-centre">
          <h2>Chess builds this kind of <em>thinking.</em></h2>
          <p className="rb-sub">Our lessons for ages 4 to 6 train memory, focus and patience through play.</p>
          <div className="rb-actions" style={{ justifyContent: 'center' }}>
            <Link className="rb-btn rb-btn-clay" to={`${HOME_COURSE}#lessons`}>Watch the cartoon lessons</Link>
            <Link className="rb-btn rb-btn-line" to="/programs">See live classes</Link>
          </div>
        </div>
      </section>
    </SitePage>
  );
}
