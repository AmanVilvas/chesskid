// The course preview: the first six lessons laid out as in the course itself, each with its
// video, a mini-game and a printable worksheet. Open to everyone.
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Check, Clapperboard, Gamepad2, Lock, Printer, ScrollText } from 'lucide-react';
import { Character } from '../kids/Characters';
import { kidsWorlds } from '../kids/kidsWorlds';
import { PuzzlePlay } from '../kids/PuzzlePlay';
import { WorksheetSheet } from '../kids/Worksheet';
import '../kids/kids.css';
import { unitVideo, youtubeThumb } from '../courses/lessonVideos';
import { PuzzleSheet } from './PuzzleSheet';
import { BUNDLE, CHECKOUT_MODE, DEMO_UNITS, PARENT_VIDEOS, PARTS, UNITS, checkoutPath, inr } from './data';
import { BEGINNER_CHESS, Reveal, SitePage, VideoFacade, wa } from './site';
import './homecourse.css';
import './preview.css';

const STEPS = [
  { id: 'video', label: 'Video', icon: Clapperboard },
  { id: 'game', label: 'Mini-game', icon: Gamepad2 },
  { id: 'sheet', label: 'Worksheet', icon: ScrollText },
];
const PROGRESS_KEY = 'ta-demo-progress';
const worldOf = (unit) => kidsWorlds.find((w) => w.id === unit);
const unitTitle = (unit) => UNITS[unit - 1].title;

function useProgress() {
  const [done, setDone] = useState(() => {
    try { const saved = JSON.parse(localStorage.getItem(PROGRESS_KEY) || '[]'); return Array.isArray(saved) ? saved : []; } catch { return []; }
  });
  useEffect(() => { try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(done)); } catch { /* progress just stays on screen */ } }, [done]);
  const mark = (key) => setDone((list) => (list.includes(key) ? list : [...list, key]));
  return [done, mark];
}

function VideoStep({ unit, onGame }) {
  const [parent, setParent] = useState(false);
  const video = unitVideo(unit);
  const guide = PARENT_VIDEOS[unit];
  return (
    <div className="dm-video">
      {guide && (
        <div className="pv-mode" role="tablist" aria-label="Choose a video">
          <button type="button" role="tab" aria-selected={!parent} className={parent ? '' : 'is-on'} onClick={() => setParent(false)}>For your child</button>
          <button type="button" role="tab" aria-selected={parent} className={parent ? 'is-on' : ''} onClick={() => setParent(true)}>Parent guide</button>
        </div>
      )}
      {parent && guide ? (
        <div className="pv-lesson"><VideoFacade key="guide" id={guide.id} start={guide.start} title={`${guide.caption}, parent guide`} caption={`Play: ${guide.caption}`} /></div>
      ) : video ? (
        <div className="pv-lesson"><VideoFacade key={video.id} id={video.id} title={`${unitTitle(unit)} animated lesson`} poster={youtubeThumb(video.id)} /></div>
      ) : (
        <div className="dm-soon">
          <Character id={worldOf(unit).crew} mood="happy" size={120} />
          <b>The {unitTitle(unit).replace(/^The /, '')} video is on its way.</b>
          <p>The mini-game and the worksheet are ready now.</p>
          <button type="button" className="ah-btn ah-btn-dark ah-btn-sm" onClick={onGame}>Play the mini-game <ArrowRight size={15} /></button>
        </div>
      )}
    </div>
  );
}

function GameStep({ world, onSolved }) {
  const [index, setIndex] = useState(0);
  const count = Math.min(4, world.practice.puzzles.length);
  return (
    <div className="pv-play">
      <div className="pv-play-nav" aria-label="Choose a puzzle">
        {Array.from({ length: count }, (_, i) => <button key={i} type="button" className={i === index ? 'is-on' : ''} aria-label={`Puzzle ${i + 1}`} aria-current={i === index} onClick={() => setIndex(i)}>{i + 1}</button>)}
      </div>
      <PuzzlePlay key={`${world.id}-${index}`} world={world} index={index} sound={false} voice={false} onSolved={onSolved}
        onContinue={() => setIndex((i) => (i + 1) % count)} continueLabel="Next puzzle">
        {({ body, footer, feedback }) => (
          <div className={`kids-root pv-embed ${feedback ? `is-${feedback.tone}` : ''}`} style={{ '--c': world.color, '--d': world.deep }}>
            {body}
            <div className="pv-embed-bar">{footer}</div>
          </div>
        )}
      </PuzzlePlay>
    </div>
  );
}

function SheetStep({ world }) {
  const [kind, setKind] = useState('worksheet');
  return (
    <div className="pv-printable">
      <div className="dm-sheet-bar">
        <div className="pv-mode" role="tablist" aria-label="Choose a printable">
          <button type="button" role="tab" aria-selected={kind === 'worksheet'} className={kind === 'worksheet' ? 'is-on' : ''} onClick={() => setKind('worksheet')}>Worksheet</button>
          <button type="button" role="tab" aria-selected={kind === 'puzzles'} className={kind === 'puzzles' ? 'is-on' : ''} onClick={() => setKind('puzzles')}>Puzzle sheet</button>
        </div>
        <button type="button" className="ah-btn ah-btn-dark ah-btn-sm" onClick={() => window.print()}><Printer size={16} /> Print this {kind === 'worksheet' ? 'worksheet' : 'puzzle sheet'}</button>
      </div>
      <div className="kids-root pv-sheet">{kind === 'worksheet' ? <WorksheetSheet world={world} /> : <PuzzleSheet world={world} />}</div>
    </div>
  );
}

export default function PreviewPage() {
  const [params, setParams] = useSearchParams();
  const [done, mark] = useProgress();
  const panelRef = useRef(null);
  const listRef = useRef(null);
  const asked = Number(params.get('lesson'));
  const unit = DEMO_UNITS.includes(asked) ? asked : DEMO_UNITS[0];
  const step = STEPS.some((s) => s.id === params.get('step')) ? params.get('step') : 'video';
  const world = worldOf(unit);
  const stepIndex = STEPS.findIndex((s) => s.id === step);
  const total = DEMO_UNITS.length * STEPS.length;
  const lastStep = stepIndex === STEPS.length - 1;
  const lastLesson = unit === DEMO_UNITS[DEMO_UNITS.length - 1];
  const finished = done.length >= total;

  // On a phone the lessons scroll sideways: keep the open one in view.
  useEffect(() => {
    const list = listRef.current;
    const item = list?.querySelector('.is-on')?.parentElement;
    if (item) list.scrollTo({ left: item.offsetLeft - (list.clientWidth - item.offsetWidth) / 2, behavior: 'smooth' });
  }, [unit]);

  const go = (nextUnit, nextStep, scroll = true) => {
    setParams({ lesson: String(nextUnit), step: nextStep }, { replace: true, preventScrollReset: true });
    if (scroll) requestAnimationFrame(() => { const box = panelRef.current?.getBoundingClientRect(); if (box && (box.top < 0 || box.top > window.innerHeight * 0.5)) panelRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  };
  const advance = () => {
    mark(`${unit}-${step}`);
    if (!lastStep) go(unit, STEPS[stepIndex + 1].id);
    else if (!lastLesson) go(DEMO_UNITS[DEMO_UNITS.indexOf(unit) + 1], 'video');
  };
  const nextLabel = !lastStep ? `Done, on to the ${STEPS[stepIndex + 1].label.toLowerCase()}` : !lastLesson ? 'Done, next lesson' : 'Mark as done';

  const locked = UNITS.filter((u) => !DEMO_UNITS.includes(u.n));
  const buy = (part, label, className) => (CHECKOUT_MODE === 'demo'
    ? <Link className={className} to={checkoutPath(part, false)}>{label}</Link>
    : <a className={className} href={wa(`Hi! I’d like to buy Part ${part} of the Home Course.`)} target="_blank" rel="noreferrer">{label}</a>);

  return (
    <SitePage title="Try the Course · Lessons 1 to 6" className="pv-page">
      <section className="ah-wrap dm-hero">
        <div>
          <Reveal><span className="ah-kicker">Open to try · Lessons 1 to 6</span></Reveal>
          <Reveal delay={0.05}><h1>Six lessons, <em>just like the course.</em></h1></Reveal>
          <Reveal delay={0.1}><p className="ah-lead">Watch the video, play the mini-game, then print the worksheet. Take them in order, or jump to any piece.</p></Reveal>
        </div>
        <div className="dm-progress">
          <b>{done.length} of {total}</b><span>steps done</span>
          <i role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done.length} aria-label="Steps done"><i style={{ width: `${(done.length / total) * 100}%` }} /></i>
          <Link className="ah-link" to={BEGINNER_CHESS}>See the full course <ArrowRight size={14} /></Link>
        </div>
      </section>

      <section className="ah-wrap dm-course" id="shelf">
        <ol className="dm-list" aria-label="Lessons" ref={listRef}>
          {DEMO_UNITS.map((n, i) => (
            <li key={n} style={{ '--c': worldOf(n).color }}>
              <button type="button" className={n === unit ? 'is-on' : ''} aria-current={n === unit ? 'step' : undefined} onClick={() => go(n, 'video')}>
                <Character id={worldOf(n).crew} mood="happy" size={44} />
                <span><small>Lesson {i + 1}</small><b>{unitTitle(n)}</b>
                  <span className="dm-dots" aria-label={`${STEPS.filter((s) => done.includes(`${n}-${s.id}`)).length} of 3 steps done`}>{STEPS.map((s) => <i key={s.id} className={done.includes(`${n}-${s.id}`) ? 'is-done' : ''} />)}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>

        <div className="dm-main" ref={panelRef} style={{ '--c': world.color }}>
          <header>
            <span className="pv-viewer-kicker">Lesson {DEMO_UNITS.indexOf(unit) + 1}</span>
            <h2>{unitTitle(unit)}</h2>
          </header>
          <div className="dm-tabs" role="tablist" aria-label="Parts of this lesson">
            {STEPS.map(({ id, label, icon: Icon }, i) => (
              <button key={id} type="button" role="tab" aria-selected={step === id} className={step === id ? 'is-on' : ''} onClick={() => go(unit, id, false)}>
                <span className="dm-tab-no">{done.includes(`${unit}-${id}`) ? <Check size={14} strokeWidth={3.4} /> : i + 1}</span><Icon size={17} aria-hidden="true" />{label}
              </button>
            ))}
          </div>
          <div className="dm-panel" role="tabpanel">
            {step === 'video' && <VideoStep key={unit} unit={unit} onGame={() => go(unit, 'game', false)} />}
            {step === 'game' && <GameStep key={unit} world={world} onSolved={() => mark(`${unit}-game`)} />}
            {step === 'sheet' && <SheetStep key={unit} world={world} />}
          </div>
          <footer className="dm-foot">
            {finished ? (
              <p role="status"><b>You have tried all six lessons.</b> The next ones are in the full course.</p>
            ) : <span />}
            <div>
              {finished && buy(1, <>Unlock the course <ArrowRight size={15} /></>, 'ah-btn ah-btn-clay ah-btn-sm')}
              <button type="button" className="ah-btn ah-btn-dark ah-btn-sm" onClick={advance}>{nextLabel} <ArrowRight size={15} /></button>
            </div>
          </footer>
        </div>
      </section>

      <section className="ah-dark pv-locked">
        <div className="ah-wrap ah-section">
          <div className="ah-head-split">
            <div>
              <Reveal><span className="ah-kicker ah-kicker-light">The rest of the course</span></Reveal>
              <Reveal delay={0.05}><h2>Units 7 to 30 are <em className="ah-gold">in the full course.</em></h2></Reveal>
            </div>
            <Reveal delay={0.1}><p className="ah-sub ah-sub-light">After the six pieces come check, checkmate, special moves, tactics and full games.</p></Reveal>
          </div>
          <div className="pv-lockgrid" aria-label="Units in the full course">
            {locked.map((u) => <span key={u.n} className="pv-lock"><Lock size={13} /><i>{u.n}</i>{u.title}</span>)}
          </div>
          <div className="pv-parts">
            {PARTS.map((p) => (
              <div key={p.id} className="pv-part" style={{ '--c': p.color }}>
                <small>Part {p.id} · units {p.units[0]}–{p.units[1]}</small>
                <b>{inr(p.std)}</b>
                <span>one-time · Standard</span>
                {buy(p.id, <>Unlock Part {p.id} <ArrowRight size={15} /></>, 'ah-btn ah-btn-cream ah-btn-sm')}
              </div>
            ))}
          </div>
          <p className="pv-fine"><Check size={14} strokeWidth={3} /> All 30 units together are {inr(BUNDLE.std)}. The personalised version is available at checkout.</p>
        </div>
      </section>
    </SitePage>
  );
}
