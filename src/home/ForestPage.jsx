// WATCH: one giant TV, big Back / Next buttons, and every cartoon as a big numbered tile.
// When a cartoon ends the next one is offered by itself, and each lesson links to its game.
// Grown-up details (worksheets, prices, the 30 lessons, questions) are folded at the bottom.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { Check, ChevronLeft, ChevronRight, Gamepad2, Lock, Play, RotateCcw } from 'lucide-react';
import { ParentsAsk } from './blocks';
import { BUNDLE, INTRO, PARTS, checkoutPath, inr, listPrice, unitsOfPart, wa } from './data';
import { LESSONS, LESSON_PARTS } from './forest';
import { youtubeEmbed, youtubeThumb } from '../courses/lessonVideos';
import { useYouTubeEnd } from '../kids/useYouTubeEnd';
import { MINI_GAMES, SitePage } from './site';
import { WhatsAppIcon } from './WhatsAppIcon';
import './homecourse.css';
import './watch.css';

const WORKSHEETS = wa('Hi! Please send me the lesson worksheets. My child’s age is: ');
const QUESTION = wa('Hi! I have a question about the Animated Chess Lessons.');
const ABROAD = wa('Hi! I live outside India. What is the price of the Animated Chess Lessons in my country?');
const WATCHED_KEY = 'tt-watched-cartoons';

/** The game that practises each cartoon's rule. */
const GAME_FOR = { welcome: 'cookie', intro2: 'cookie', u1: 'cookie', u2: 'face', u3: 'queens', u4: 'kings', u5: 'pawn' };
const COLOURS = ['#6C3BF5', '#FF5C8A', '#FF7A59', '#3FA7F5', '#B46CF0', '#35C27A', '#FFB020'];

const FAQS = [
  ['I don’t know chess. Can I still help my child?', 'Yes. Every lesson comes with a 2-minute parent guide that shows you what to say and do, so you learn it together.'],
  ['Is my 4-year-old too young?', 'The lessons are made for ages 4 to 6. Keep it short, watch together and repeat a lesson whenever your child wants to.'],
  ['How much screen time is this?', 'Each cartoon lesson is about 2 minutes. The game takes a few more, and the worksheet is done on paper.'],
  ['Can I buy one part at a time?', `Yes. Part 1 is ${inr(PARTS[0].std)}, Part 2 is ${inr(PARTS[1].std)} and Part 3 is ${inr(PARTS[2].std)}. All 30 lessons together are ${inr(BUNDLE.std)}.`],
  ['We live outside India. Can we join?', 'Yes. You can watch from anywhere. Message us on WhatsApp for the price in your country.'],
];

const seconds = (length) => { const [m, s] = length.split(':').map(Number); return m * 60 + s; };
const readWatched = () => { try { return new Set(JSON.parse(localStorage.getItem(WATCHED_KEY) || '[]')); } catch { return new Set(); } };

function TV({ lesson, playing, onPlay, onEnd }) {
  const video = { id: lesson.youtube, seconds: seconds(lesson.length) };
  const { frameRef, onFrameLoad } = useYouTubeEnd(playing ? video : null, onEnd);
  return (
    <div className="tw-tv">
      {playing ? (
        <iframe ref={frameRef} onLoad={onFrameLoad} src={youtubeEmbed(lesson.youtube, '&autoplay=1&enablejsapi=1')} title={lesson.title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
      ) : (
        <button type="button" className="tw-tv-cover" onClick={onPlay} aria-label={`Play ${lesson.title}`}>
          <img src={youtubeThumb(lesson.youtube)} alt="" />
          <span className="tw-bigplay"><Play size={56} fill="currentColor" /></span>
        </button>
      )}
    </div>
  );
}

export default function ForestPage() {
  const reduce = useReducedMotion();
  const [params, setParams] = useSearchParams();
  const fromUrl = Number(params.get('ep'));
  const [active, setActive] = useState(Number.isInteger(fromUrl) && fromUrl >= 1 && fromUrl <= LESSONS.length ? fromUrl - 1 : 0);
  const [playing, setPlaying] = useState(params.has('ep'));
  const [ended, setEnded] = useState(false);
  const [watched, setWatched] = useState(readWatched);
  const tvRef = useRef(null);
  const lesson = LESSONS[active];
  const last = active === LESSONS.length - 1;

  const markWatched = useCallback((id) => {
    setWatched((old) => {
      const next = new Set(old).add(id);
      try { localStorage.setItem(WATCHED_KEY, JSON.stringify([...next])); } catch { /* storage unavailable */ }
      return next;
    });
  }, []);

  const go = (index, autoplay = true) => {
    const i = (index + LESSONS.length) % LESSONS.length;
    setActive(i);
    setPlaying(autoplay);
    setEnded(false);
    setParams({ ep: String(i + 1) }, { replace: true });
    requestAnimationFrame(() => tvRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }));
  };

  useEffect(() => { if (playing) markWatched(lesson.id); }, [playing, lesson.id, markWatched]);

  const full = BUNDLE.std;
  const saving = listPrice([1, 2, 3], false) - full;

  return (
    <SitePage title="Watch · Chess cartoons for ages 4–6" className="rb-page tw-page" plain={{}}>
      <section className="tw-stage" ref={tvRef} aria-label="Cartoon player">
        <div className="tw-wrap">
          <div className="tw-now">
            <span className="tw-ep-num">{active + 1}</span>
            <div><small>{lesson.kind} · {lesson.length}</small><h1>{lesson.title}</h1></div>
          </div>

          <div className="tw-screen">
            <TV key={lesson.id} lesson={lesson} playing={playing} onPlay={() => setPlaying(true)} onEnd={() => setEnded(true)} />
            {ended && (
              <motion.div className="tw-end" initial={reduce ? false : { opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
                <p>Yay! All done!</p>
                <div className="tw-end-actions">
                  <Link className="tw-btn tw-btn-play" to={`${MINI_GAMES}/${GAME_FOR[lesson.id]}`}><Gamepad2 size={26} /> Play the game</Link>
                  {!last && <button type="button" className="tw-btn tw-btn-next" onClick={() => go(active + 1)}>Next cartoon <ChevronRight size={26} /></button>}
                  <button type="button" className="tw-btn tw-btn-ghost" onClick={() => { setEnded(false); setPlaying(false); requestAnimationFrame(() => setPlaying(true)); }}><RotateCcw size={22} /> Watch again</button>
                </div>
              </motion.div>
            )}
          </div>

          <div className="tw-controls">
            <button type="button" className="tw-round" onClick={() => go(active - 1)} aria-label="Previous cartoon"><ChevronLeft size={40} strokeWidth={3} /></button>
            <Link className="tw-btn tw-btn-play" to={`${MINI_GAMES}/${GAME_FOR[lesson.id]}`}><Gamepad2 size={24} /> Play this lesson’s game</Link>
            <button type="button" className="tw-round tw-round-next" onClick={() => go(active + 1)} aria-label="Next cartoon"><ChevronRight size={40} strokeWidth={3} /></button>
          </div>
        </div>
      </section>

      <section className="tw-pick" id="lessons" aria-labelledby="pick-title">
        <div className="tw-wrap">
          <h2 id="pick-title">Pick a cartoon</h2>
          <ol className="tw-eps">
            {LESSONS.map((item, i) => (
              <li key={item.id}>
                <button type="button" className={`tw-ep ${i === active ? 'is-on' : ''}`} style={{ '--c': COLOURS[i % COLOURS.length] }} onClick={() => go(i)} aria-current={i === active ? 'true' : undefined}>
                  <span className="tw-ep-art">
                    <img src={youtubeThumb(item.youtube)} alt="" loading="lazy" />
                    <span className="tw-ep-badge">{i + 1}</span>
                    {watched.has(item.id) && <span className="tw-ep-tick" aria-label="Watched"><Check size={22} strokeWidth={3.5} /></span>}
                  </span>
                  <b>{item.title}</b>
                  <small>{item.kind}</small>
                </button>
              </li>
            ))}
            <li>
              <a className="tw-ep tw-ep-more" href="#grown-ups">
                <span className="tw-ep-art"><Lock size={44} strokeWidth={2.6} /><span className="tw-ep-more-n">+25</span></span>
                <b>More cartoons</b>
                <small>In the full course</small>
              </a>
            </li>
          </ol>
        </div>
      </section>

      <section className="tw-grown" id="grown-ups" aria-labelledby="grown-title">
        <div className="rb-wrap rb-narrow">
          <p className="rb-eyebrow">For grown-ups</p>
          <h2 id="grown-title">Watch together, then play</h2>
          <ol className="tw-tips">
            <li><b>1</b> Sit with your child for the 2 minutes. Pause and ask, “Where can Rocco go?”</li>
            <li><b>2</b> Tap <i>Play the game</i> so they try the rule themselves.</li>
            <li><b>3</b> <a href={WORKSHEETS} target="_blank" rel="noreferrer">Ask us on WhatsApp</a> for the worksheet for that lesson.</li>
          </ol>

          <h3 className="tw-h3">Keep going after the free cartoons</h3>
          <div className="rb-prices">
            <div className="rb-price">
              <span className="rb-price-top">Start here</span>
              <h3>Part 1 · Lessons 1–10</h3>
              <p>Every piece, then check and checkmate.</p>
              <strong>{inr(PARTS[0].std)}</strong>
              <Link className="rb-btn rb-btn-line rb-btn-wide" to={checkoutPath(1, false)}>Get Part 1</Link>
            </div>
            <div className="rb-price is-best">
              <span className="rb-price-top">Best value <em>Save {inr(saving)}</em></span>
              <h3>Full course · All 30 lessons</h3>
              <p>From the first piece to playing real games.</p>
              <strong>{inr(full)}</strong>
              <Link className="rb-btn rb-btn-clay rb-btn-wide" to={checkoutPath('all', false)}>Get the full course</Link>
            </div>
          </div>
          <p className="rb-small" style={{ marginTop: 14 }}>One-time payment, lifetime access. Secure payment by Razorpay. Outside India? <a href={ABROAD} target="_blank" rel="noreferrer">Message us for your price</a>.</p>

          <details className="tt-prices">
            <summary>What’s in the 30 lessons</summary>
            <div className="rb-parts tw-parts">
              {LESSON_PARTS.map((part) => {
                const meta = PARTS[part.id - 1];
                return (
                  <details key={part.id}>
                    <summary><small>Part {part.id} · Lessons {meta.units[0]}–{meta.units[1]}</small><b>{part.title}</b><span>{part.topics}</span></summary>
                    <ol>{unitsOfPart(meta).map((unit) => <li key={unit.n}><i>{unit.n}</i>{unit.title}</li>)}</ol>
                  </details>
                );
              })}
            </div>
          </details>

          <details className="tt-prices">
            <summary>Parents ask</summary>
            <div style={{ padding: '0 16px 16px' }}><ParentsAsk items={FAQS} /></div>
          </details>

          <div className="rb-actions">
            <a className="rb-btn rb-btn-line" href={QUESTION} target="_blank" rel="noreferrer"><WhatsAppIcon size={19} /> Questions? WhatsApp us</a>
            <Link className="rb-btn rb-btn-line" to="/programs">Prefer a live coach? {INTRO.fee} intro session</Link>
          </div>
        </div>
      </section>
    </SitePage>
  );
}
