// The four Thinking Lab tests, built in the academy style: Reaction Time, Number Memory,
// Visual Memory and Sequence Memory. Each keeps its best score on this device.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Grid3x3, Hash, Heart, RotateCcw, Shapes, Star, Zap } from 'lucide-react';

/* ---------------------------------------------------------------- best scores */
const KEY = { reaction: 'ta-lab-reaction-best', number: 'ta-lab-number-best', visual: 'ta-lab-visual-best', sequence: 'ta-lab-sequence-best' };
export function readBest(test) {
  try { return Number(localStorage.getItem(KEY[test])) || 0; } catch { return 0; }
}
function useBest(test, lowerIsBetter = false) {
  const [best, setBest] = useState(() => readBest(test));
  const offer = useCallback((score) => {
    setBest((old) => {
      const better = !old || (lowerIsBetter ? score < old : score > old);
      if (!better) return old;
      try { localStorage.setItem(KEY[test], String(score)); } catch { /* private window */ }
      return score;
    });
  }, [lowerIsBetter, test]);
  return [best, offer];
}

const wait = (ms) => new Promise((done) => { setTimeout(done, ms); });
const pick = (n) => Math.floor(Math.random() * n);

function Intro({ icon: Icon, title, text, onStart, best, action = 'Start' }) {
  return (
    <div className="tl-screen">
      <span className="tl-icon"><Icon size={44} strokeWidth={2.4} /></span>
      <h2>{title}</h2>
      <p>{text}</p>
      <button type="button" className="rb-btn rb-btn-gold tl-go" onClick={onStart}>{action}</button>
      {best ? <small className="tl-best"><Star size={14} fill="currentColor" /> Your best: {best}</small> : null}
    </div>
  );
}

function Over({ title, score, note, onAgain }) {
  return (
    <div className="tl-screen">
      <span className="tl-kicker">{title}</span>
      <p className="tl-big">{score}</p>
      {note && <p className="tl-quiet">{note}</p>}
      <button type="button" className="rb-btn rb-btn-gold tl-go" onClick={onAgain} autoFocus><RotateCcw size={18} /> Try again</button>
    </div>
  );
}

/* ---------------------------------------------------------------- Reaction Time */
const ROUNDS = 5;
export function ReactionTime() {
  const [stage, setStage] = useState('start'); // start | wait | go | hit | early | done
  const [times, setTimes] = useState([]);
  const [best, offer] = useBest('reaction', true);
  const timer = useRef(null);
  const goAt = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const arm = () => {
    setStage('wait');
    timer.current = setTimeout(() => { goAt.current = performance.now(); setStage('go'); }, 1500 + Math.random() * 3000);
  };
  const press = () => {
    if (stage === 'start' || stage === 'early') { if (stage === 'start') setTimes([]); arm(); return; }
    if (stage === 'wait') { clearTimeout(timer.current); setStage('early'); return; }
    if (stage === 'go') {
      const ms = Math.round(performance.now() - goAt.current);
      const next = [...times, ms];
      setTimes(next);
      if (next.length === ROUNDS) { offer(Math.round(next.reduce((a, b) => a + b, 0) / ROUNDS)); setStage('done'); } else setStage('hit');
      return;
    }
    if (stage === 'hit') arm();
  };
  const onKey = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); press(); } };
  const average = times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : 0;

  if (stage === 'done') {
    return (
      <div className="tl-test">
        <Over title="Your average" score={`${average} ms`} note={`${times.join(' · ')} ms${best ? ` · Your best: ${best} ms` : ''}`} onAgain={() => { setTimes([]); setStage('start'); }} />
      </div>
    );
  }
  return (
    <button type="button" className={`tl-test tl-react is-${stage}`} onPointerDown={press} onKeyDown={onKey} aria-live="polite">
      <span className="tl-screen">
        {stage === 'start' && <>
          <span className="tl-icon"><Zap size={44} strokeWidth={2.4} /></span>
          <span className="tl-h">Reaction Time</span>
          <span className="tl-p">When the panel turns green, tap as fast as you can. Five tries, then you get your average.</span>
          <span className="tl-cue">Tap anywhere to start</span>
          {best ? <small className="tl-best"><Star size={14} fill="currentColor" /> Your best: {best} ms</small> : null}
        </>}
        {stage === 'wait' && <><span className="tl-dots">• • •</span><span className="tl-h">Wait for green…</span></>}
        {stage === 'go' && <span className="tl-h tl-huge">Tap!</span>}
        {stage === 'hit' && <>
          <span className="tl-icon is-plain"><Zap size={40} strokeWidth={2.4} /></span>
          <span className="tl-h tl-huge">{times[times.length - 1]} ms</span>
          <span className="tl-cue">Try {times.length + 1} of {ROUNDS} · tap to keep going</span>
        </>}
        {stage === 'early' && <><span className="tl-h">Too soon!</span><span className="tl-cue">Wait for green. Tap to try again.</span></>}
      </span>
    </button>
  );
}

/* ---------------------------------------------------------------- Number Memory */
const showFor = (digits) => 1000 + digits * 700;
function makeNumber(digits) {
  let n = String(pick(9) + 1);
  for (let i = 1; i < digits; i += 1) n += pick(10);
  return n;
}
function Marked({ answer, target }) {
  if (!answer) return <span className="tl-empty">(nothing)</span>;
  return answer.split('').map((d, i) => <span key={i} className={d === target[i] ? '' : 'tl-miss'}>{d}</span>);
}
export function NumberMemory() {
  const [stage, setStage] = useState('start'); // start | show | ask | result
  const [level, setLevel] = useState(1);
  const [target, setTarget] = useState('');
  const [answer, setAnswer] = useState('');
  const [best, offer] = useBest('number');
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
    setLevel(lvl); setTarget(makeNumber(lvl)); setAnswer(''); setStage('show');
    timer.current = setTimeout(() => setStage('ask'), showFor(lvl));
  };
  const submit = (e) => {
    e.preventDefault();
    if (!answer) return;
    if (answer === target) offer(level);
    setStage('result');
  };
  const right = answer === target;

  return (
    <div className="tl-test" aria-live="polite">
      {stage === 'start' && <Intro icon={Hash} title="Number Memory" text="Most adults can hold about 7 digits in mind at once. How far can you go?" onStart={() => play(1)} best={best ? `level ${best}` : 0} />}
      {stage === 'show' && (
        <div className="tl-screen">
          <div className="tl-number" key={target}>{target}</div>
          <div className="tl-bar"><span style={{ animationDuration: `${showFor(target.length)}ms` }} /></div>
        </div>
      )}
      {stage === 'ask' && (
        <form className="tl-screen" onSubmit={submit}>
          <h2>What was the number?</h2>
          <p className="tl-quiet">Press Enter to submit</p>
          <input ref={input} className="tl-input" value={answer} onChange={(e) => setAnswer(e.target.value.replace(/\D/g, ''))} inputMode="numeric" autoComplete="off" aria-label="Type the number" />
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
              <p className="tl-quiet">You remembered {level - 1} {level - 1 === 1 ? 'digit' : 'digits'}.{best > 0 && ` Your best is level ${best}.`}</p>
              <button ref={next} type="button" className="rb-btn rb-btn-gold tl-go" onClick={() => play(1)}><RotateCcw size={18} /> Try again</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- Visual Memory */
const gridFor = (level) => (level <= 2 ? 3 : level <= 5 ? 4 : level <= 9 ? 5 : level <= 14 ? 6 : 7);
function makePattern(level) {
  const n = gridFor(level);
  const cells = new Set();
  while (cells.size < Math.min(level + 2, n * n - 1)) cells.add(pick(n * n));
  return { n, cells };
}
export function VisualMemory() {
  const [stage, setStage] = useState('start'); // start | show | pick | over
  const [level, setLevel] = useState(1);
  const [lives, setLives] = useState(3);
  const [board, setBoard] = useState(() => makePattern(1));
  const [found, setFound] = useState(() => new Set());
  const [missed, setMissed] = useState(() => new Set());
  const [best, offer] = useBest('visual');
  const run = useRef(0);
  useEffect(() => () => { run.current += 1; }, []);

  const begin = async (lvl, livesLeft) => {
    const id = ++run.current;
    setLevel(lvl); setLives(livesLeft); setBoard(makePattern(lvl)); setFound(new Set()); setMissed(new Set()); setStage('show');
    await wait(1400);
    if (run.current === id) setStage('pick');
  };

  const tap = async (i) => {
    if (stage !== 'pick' || found.has(i) || missed.has(i)) return;
    if (board.cells.has(i)) {
      const next = new Set(found).add(i);
      setFound(next);
      if (next.size === board.cells.size) {
        offer(level); setStage('show-done');
        const id = run.current; await wait(700); if (run.current === id) begin(level + 1, lives);
      }
      return;
    }
    const miss = new Set(missed).add(i);
    setMissed(miss);
    if (miss.size >= 3) {
      const left = lives - 1;
      setLives(left); setStage('show-done');
      const id = run.current; await wait(900);
      if (run.current !== id) return;
      if (left <= 0) setStage('over'); else begin(level, left);
    }
  };

  if (stage === 'start') return <div className="tl-test"><Intro icon={Grid3x3} title="Visual Memory" text="Some squares light up for a moment. Remember them, then tap the same squares. Three wrong taps cost a life." onStart={() => begin(1, 3)} best={best ? `level ${best}` : 0} /></div>;
  if (stage === 'over') return <div className="tl-test"><Over title="You reached" score={`Level ${level}`} note={best ? `Your best: level ${best}` : ''} onAgain={() => begin(1, 3)} /></div>;

  return (
    <div className="tl-test" aria-live="polite">
      <div className="tl-screen">
        <div className="tl-status">
          <span>Level <b>{level}</b></span>
          <span className="tl-lives" aria-label={`${lives} lives left`}>{[0, 1, 2].map((k) => <Heart key={k} size={18} fill={k < lives ? 'currentColor' : 'none'} />)}</span>
        </div>
        <div className="tl-grid" style={{ '--n': board.n }}>
          {Array.from({ length: board.n * board.n }, (_, i) => {
            const lit = (stage === 'show' && board.cells.has(i)) || found.has(i);
            return <button key={i} type="button" aria-label={`Square ${i + 1}`} className={`tl-cell ${lit ? 'is-lit' : ''} ${missed.has(i) ? 'is-miss' : ''}`} onClick={() => tap(i)} disabled={stage !== 'pick'} />;
          })}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- Sequence Memory */
export function SequenceMemory() {
  const [stage, setStage] = useState('start'); // start | watch | copy | over
  const [seq, setSeq] = useState([]);
  const [step, setStep] = useState(0);
  const [lit, setLit] = useState(-1);
  const [flash, setFlash] = useState(-1);
  const [best, offer] = useBest('sequence');
  const run = useRef(0);
  useEffect(() => () => { run.current += 1; }, []);

  const playback = async (next) => {
    const id = ++run.current;
    setSeq(next); setStep(0); setStage('watch');
    await wait(700);
    for (const cell of next) {
      if (run.current !== id) return;
      setLit(cell); await wait(480);
      setLit(-1); await wait(220);
    }
    if (run.current === id) setStage('copy');
  };
  const start = () => playback([pick(9)]);

  const tap = async (i) => {
    if (stage !== 'copy') return;
    setFlash(i); setTimeout(() => setFlash((f) => (f === i ? -1 : f)), 200);
    if (seq[step] !== i) { setStage('over'); return; }
    if (step + 1 < seq.length) { setStep(step + 1); return; }
    offer(seq.length);
    setStage('watch');
    const id = run.current; await wait(500);
    if (run.current === id) playback([...seq, pick(9)]);
  };

  if (stage === 'start') return <div className="tl-test"><Intro icon={Shapes} title="Sequence Memory" text="Squares light up one after another. Tap them back in the same order. Each round adds one more." onStart={start} best={best ? `level ${best}` : 0} /></div>;
  if (stage === 'over') return <div className="tl-test"><Over title="You reached" score={`Level ${seq.length}`} note={best ? `Your best: level ${best}` : ''} onAgain={start} /></div>;

  return (
    <div className="tl-test" aria-live="polite">
      <div className="tl-screen">
        <div className="tl-status">
          <span>Level <b>{seq.length}</b></span>
          <span className="tl-quiet">{stage === 'watch' ? 'Watch…' : 'Your turn'}</span>
        </div>
        <div className="tl-grid is-seq" style={{ '--n': 3 }}>
          {Array.from({ length: 9 }, (_, i) => (
            <button key={i} type="button" aria-label={`Square ${i + 1}`} className={`tl-cell ${lit === i || flash === i ? 'is-lit' : ''}`} onClick={() => tap(i)} disabled={stage !== 'copy'} />
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- list */
export const TESTS = [
  { id: 'reaction', name: 'Reaction Time', icon: Zap, short: 'How fast can you tap when the panel turns green?', unit: 'ms', Test: ReactionTime,
    about: [['How it works', 'Wait for the panel to turn green, then tap. Five tries, and you get your average. Tap too early and that try starts again.'], ['What it measures', 'Speed of noticing and responding. Most adults land between 200 and 300 ms.'], ['Play it together', 'Take turns with your child. Little ones love beating a grown-up’s time.']] },
  { id: 'number', name: 'Number Memory', icon: Hash, short: 'Remember the longest number you can.', unit: 'level', Test: NumberMemory,
    about: [['How it works', 'A number shows for a few seconds, then hides. Type it back. Each right answer adds one digit; one wrong answer ends the run.'], ['What it measures', 'Working memory: how much you can hold in mind at once, the same skill a chess player uses to plan ahead.'], ['Play it together', 'Read the number aloud with your child, or let them try the short levels first. Grown-ups usually reach 7 or 8.']] },
  { id: 'visual', name: 'Visual Memory', icon: Grid3x3, short: 'Remember a pattern of squares.', unit: 'level', Test: VisualMemory,
    about: [['How it works', 'Squares light up for a moment, then go dark. Tap the ones that lit up. The grid and the pattern grow as you go.'], ['What it measures', 'Picture memory: holding a whole board in your head, just like remembering where the pieces stand.'], ['Play it together', 'Ask your child to point while you tap. Three wrong taps cost a life, and you have three.']] },
  { id: 'sequence', name: 'Sequence Memory', icon: Shapes, short: 'Repeat a growing pattern of squares.', unit: 'level', Test: SequenceMemory,
    about: [['How it works', 'Squares light up one after another. Tap them in the same order. Every round adds one more square.'], ['What it measures', 'Remembering order: the same skill as following a plan of moves, one after the next.'], ['Play it together', 'Say the squares aloud together (“top, middle, corner”) to make the pattern stick.']] },
];
