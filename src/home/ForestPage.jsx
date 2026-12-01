import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Play } from 'lucide-react';
import { kidsFilms } from '../kids/kidsFilms';
import { kidsWorlds } from '../kids/kidsWorlds';
import { PuzzlePlay } from '../kids/PuzzlePlay';
import '../kids/kids.css';
import { ActionDock, ParentsAsk, Stats, WhyChess } from './blocks';
import { CartoonLesson } from './CartoonLesson';
import { BUNDLE, INTRO, PARTS, checkoutPath, inr, listPrice, unitsOfPart, wa } from './data';
import { ForestImage } from './ForestArt';
import { LESSONS, LESSON_PARTS } from './forest';
import { SitePage } from './site';
import { WhatsAppIcon } from './WhatsAppIcon';
import './homecourse.css';
import './preview.css';
import './forest.css';

const WORKSHEETS = wa('Hi! Please send me the lesson worksheets. My child’s age is: ');
const QUESTION = wa('Hi! I have a question about the Animated Chess Lessons.');
const ABROAD = wa('Hi! I live outside India. What is the price of the Animated Chess Lessons in my country?');
const GAME_UNITS = [[1, 'The Rook'], [2, 'The Bishops']];

const FAQS = [
  ['I don’t know chess. Can I still help my child?', 'Yes. Every lesson comes with a 2-minute parent guide that shows you what to say and do, so you learn it together.'],
  ['Is my 4-year-old too young?', 'The lessons are made for ages 4 to 6. Keep it short, watch together and repeat a lesson whenever your child wants to.'],
  ['How much screen time is this?', 'Each cartoon lesson is about 2 minutes. The mini-game takes a few more, and the worksheet is done on paper.'],
  ['Can I buy one part at a time?', `Yes. Part 1 is ${inr(PARTS[0].std)}, Part 2 is ${inr(PARTS[1].std)} and Part 3 is ${inr(PARTS[2].std)}. All 30 lessons together are ${inr(BUNDLE.std)}.`],
  ['We live outside India. Can we join?', 'Yes. You can watch from anywhere. Message us on WhatsApp for the price in your country.'],
];

function Screen({ lesson, playing, onPlay, onChoose }) {
  const hasVideo = Boolean(lesson.youtube || lesson.file);
  const film = !hasVideo && lesson.unit ? kidsFilms[lesson.unit] : null;
  if (playing && lesson.file) return <div className="rb-screen"><video className="rb-screen-media" src={lesson.file} title={lesson.title} controls autoPlay playsInline /></div>;
  if (playing && lesson.youtube) return <div className="rb-screen"><iframe className="rb-screen-media" src={`https://www.youtube-nocookie.com/embed/${lesson.youtube}?autoplay=1&rel=0`} title={lesson.title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen /></div>;
  if (playing && film) return <div className="rb-screen is-film"><div className="rb-film"><CartoonLesson film={film} label={`${lesson.title} animated board preview`} /></div></div>;
  const waiting = !hasVideo && !film;
  return (
    <div className="rb-screen">
      <ForestImage name={lesson.image} />
      <div className="rb-screen-inner">
        <button type="button" className="rb-play" onClick={onPlay} aria-label={`Play ${lesson.title}`}><Play size={34} fill="currentColor" /></button>
        {playing && waiting ? (
          <>
            <p role="status">The video for “{lesson.title}” is coming soon.</p>
            <button type="button" className="rb-btn rb-btn-gold rb-btn-sm" onClick={() => onChoose(1)}>Watch The Rook now</button>
          </>
        ) : <p>{film ? 'Animated board preview' : 'Plays here'}</p>}
      </div>
    </div>
  );
}

function MiniGame() {
  const [unit, setUnit] = useState(1);
  const [index, setIndex] = useState(0);
  const world = kidsWorlds.find((w) => w.id === unit);
  const count = Math.min(4, world.practice.puzzles.length);
  return (
    <div className="rb-game">
      <div className="rb-game-tabs" role="tablist" aria-label="Choose a game">
        {GAME_UNITS.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={unit === id} className={unit === id ? 'is-on' : ''} onClick={() => { setUnit(id); setIndex(0); }}>{label}</button>)}
      </div>
      <PuzzlePlay key={`${unit}-${index}`} world={world} index={index} sound={false} voice={false} onContinue={() => setIndex((i) => (i + 1) % count)} continueLabel="Next puzzle">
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

export default function ForestPage() {
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [game, setGame] = useState(false);
  const screenRef = useRef(null);
  const lesson = LESSONS[active];
  const choose = (index) => {
    setActive(index);
    setPlaying(true);
    requestAnimationFrame(() => screenRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  };
  const full = BUNDLE.std;
  const saving = listPrice([1, 2, 3], false) - full;

  return (
    <SitePage
      title="Animated Chess Lessons · Ages 4–6"
      className="rb-page fx-page"
      plain={{ strip: 'The first 4 lessons are on us · Ages 4–6', stripTo: '#lessons', cta: { to: '#watch', label: 'Watch lessons' } }}
    >
      <section className="rb-watch rb-cocoa" id="watch">
        <div className="rb-wrap rb-watch-grid">
          <div>
            <span className="rb-tag">Animated Chess Lessons</span>
            <h1>Chess adventures for <em>little explorers.</em></h1>
            <p className="rb-lead">Pogo the panda, Fifi and Bunny teach your child one chess rule in every 2-minute cartoon lesson. The first 4 are on us, so watch them together.</p>
            <div className="rb-actions">
              <button type="button" className="rb-btn rb-btn-gold" onClick={() => choose(0)}><Play size={16} fill="currentColor" /> Watch lesson 1</button>
              <a className="rb-btn rb-btn-ghost" href={WORKSHEETS} target="_blank" rel="noreferrer"><WhatsAppIcon size={19} /> Worksheets on WhatsApp</a>
            </div>
            <p className="rb-small" style={{ marginTop: 26 }}>Ages 4–6 · You don’t need to know chess</p>
          </div>
          <div className="rb-player" ref={screenRef}>
            <Screen key={lesson.id} lesson={lesson} playing={playing} onPlay={() => setPlaying(true)} onChoose={choose} />
            <p aria-live="polite">Lesson {active + 1} · {lesson.title}{lesson.length ? ` · ${lesson.length}` : ''}</p>
          </div>
        </div>
      </section>

      <section className="rb-band rb-cream" id="lessons">
        <div className="rb-wrap">
          <h2>Your 4 lessons, on us</h2>
          <p className="rb-sub">Watch them in order. About 2 minutes each, one rule at a time.</p>
          <ol className="rb-four">
            {LESSONS.map((item, i) => (
              <li key={item.id}>
                <button type="button" className={`rb-lesson ${playing && i === active ? 'is-on' : ''}`} onClick={() => choose(i)}>
                  <i aria-hidden="true"><Play size={18} fill="currentColor" /></i>
                  <span><small>Lesson {i + 1}</small><b>{item.title}</b></span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="rb-band rb-paper" id="how">
        <div className="rb-wrap">
          <h2>How to watch with your child</h2>
          <ol className="rb-three rb-steps">
            <li><b>1</b><h3>Watch together</h3><p>Sit with them for the 2 minutes. Pause and ask, “Where can Rocco go?”</p></li>
            <li><b>2</b><h3>Play the mini-game</h3><p>A quick tap game on this page, so they try the rule themselves.</p>
              <button type="button" className="rb-link" onClick={() => setGame((g) => !g)} aria-expanded={game}>{game ? 'Close the mini-game' : 'Play the mini-game'}</button>
            </li>
            <li><b>3</b><h3>Do the worksheet</h3><p>Message us on WhatsApp and we send the worksheet for that lesson.</p>
              <a className="rb-link" href={WORKSHEETS} target="_blank" rel="noreferrer">Ask for the worksheet</a>
            </li>
          </ol>
          {game && <MiniGame />}
        </div>
      </section>

      <WhyChess>
        <figure className="rb-quote is-big">
          <span className="rb-eyebrow">From a parent, on WhatsApp</span>
          <blockquote>“This is so sweet… too good honestly. Krish is on cloud nine.”</blockquote>
          <figcaption>Krish’s mom · after watching his personalised lesson</figcaption>
        </figure>
        <Stats items={[['200+', 'children taught'], ['30 lessons', 'one course for ages 4–6'], ['India, US, UK', 'families learning with us']]} />
      </WhyChess>

      <section className="rb-band rb-night" id="prices">
        <div className="rb-wrap">
          <h2>Enjoyed the first lessons? Keep going.</h2>
          <p className="rb-lead">Every lesson comes with a 2-minute parent guide, a worksheet and a mini-game. One-time payment, lifetime access.</p>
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
          <div className="rb-pay-row">
            <a className="rb-btn rb-btn-ghost" href={QUESTION} target="_blank" rel="noreferrer"><WhatsAppIcon size={19} /> Questions? Ask on WhatsApp</a>
            <p className="rb-small">Secure payment by Razorpay · Outside India? <a href={ABROAD} target="_blank" rel="noreferrer">Message us for your price</a></p>
          </div>
        </div>
      </section>

      <section className="rb-band rb-paper" id="syllabus">
        <div className="rb-wrap">
          <h2>What’s in the 30 lessons</h2>
          <p className="rb-sub">The same course our coaches teach in live classes. Tap a part to see every lesson.</p>
          <div className="rb-parts">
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
          <p className="rb-small" style={{ marginTop: 28 }}>After all 30 lessons, message us to book a coach assessment for your child’s certificate.</p>
        </div>
      </section>

      <section className="rb-coach-band rb-cream">
        <div className="rb-wrap rb-split">
          <div>
            <h2>Would your child rather learn with a coach?</h2>
            <p className="rb-sub">Live online classes follow the same 30 lessons. Start with a 30-minute Introductory Session for {INTRO.fee}.</p>
          </div>
          <Link className="rb-btn rb-btn-line" to="/programs">See live classes</Link>
        </div>
      </section>

      <section className="rb-band rb-paper">
        <div className="rb-wrap rb-narrow">
          <h2>Parents ask</h2>
          <ParentsAsk items={FAQS} />
        </div>
      </section>
      <ActionDock target="watch" to="#watch" label="Watch lessons" whatsapp={QUESTION} />
    </SitePage>
  );
}
