import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { Gamepad2, Mountain, Play } from 'lucide-react';
import { Character } from '../kids/Characters';
import { INTRO_VIDEOS, UNIT_VIDEOS, youtubeThumb } from '../courses/lessonVideos';
import { BUNDLE, INTRO, PARTS, PLANS, inr } from './data';
import { BOOK_SESSION, CHAT, HOME_COURSE, MINI_GAMES, SitePage, TESTIMONIALS } from './site';

/*
 * The home page has two things on it: WATCH and PLAY. Two giant doors fill the first screen, a row
 * of cartoons and a row of games sit under them, and grown-up details come last, folded away.
 */

const WATCH_LIST = [
  [INTRO_VIDEOS.welcome.id, 'Meet the crew'],
  [INTRO_VIDEOS.muddle.id, 'The big muddle'],
  [UNIT_VIDEOS[1].id, 'Rook goes straight'],
  [UNIT_VIDEOS[2].id, 'Bishop goes slanty'],
  [UNIT_VIDEOS[3].id, 'The mighty Queen'],
  [UNIT_VIDEOS[4].id, 'Keep the King safe'],
  [UNIT_VIDEOS[5].id, 'Little Pawn marches'],
];

const PLAY_LIST = [
  ['cookie', 'rook', 'Cookie Feast', '#FF7A59'],
  ['race', 'knight', 'Kit’s Great Race', '#3FA7F5'],
  ['pawn', 'pawn', 'Pip’s Big March', '#FFB020'],
  ['kings', 'king', 'King Kip’s Walk', '#35C27A'],
  ['queens', 'queen', 'Queenie’s Safe Spots', '#B46CF0'],
  ['hunt', 'bishop', 'Point Hunt', '#FF5C8A'],
];

const FLOATERS = ['wN', 'wQ', 'wR', 'wB', 'wK', 'wP'];

function Floaters() {
  const reduce = useReducedMotion();
  return (
    <div className="tt-floaters" aria-hidden="true">
      {FLOATERS.map((piece, i) => (
        <motion.img key={piece} src={`/pieces/chessnut/${piece}.svg`} alt="" className={`tt-floater tt-floater-${i}`}
          animate={reduce ? undefined : { y: [0, -26, 0], rotate: [0, i % 2 ? 14 : -14, 0] }}
          transition={{ duration: 3.4 + i * 0.4, repeat: Infinity, ease: 'easeInOut', delay: i * 0.3 }} />
      ))}
    </div>
  );
}

function Marquee() {
  const words = Array.from({ length: 10 }, (_, i) => (i % 2 ? 'PLAY' : 'WATCH'));
  return (
    <div className="tt-marquee" aria-hidden="true">
      <div className="tt-marquee-track">
        {[...words, ...words].map((w, i) => <span key={i} className={w === 'PLAY' ? 'is-play' : ''}>{w}<i>★</i></span>)}
      </div>
    </div>
  );
}

export function AcademyHome() {
  const reduce = useReducedMotion();
  const quote = TESTIMONIALS.find((t) => t.who === 'Parent of a 6-year-old');
  return (
    <SitePage fullTitle="The Thinking Academy | Watch and play chess, ages 4 to 6" className="rb-page tt-home" plain={{}}>
      <section className="tt-doors" aria-label="Watch or play">
        <Link to={HOME_COURSE} className="tt-door tt-door-watch">
          <span className="tt-door-tv">
            <img src={youtubeThumb(INTRO_VIDEOS.welcome.id)} alt="" />
            <motion.span className="tt-door-playbtn" animate={reduce ? undefined : { scale: [1, 1.12, 1] }} transition={{ duration: 1.6, repeat: Infinity }}>
              <Play size={44} fill="currentColor" />
            </motion.span>
          </span>
          <b className="tt-door-word">Watch</b>
          <span className="tt-door-line">2-minute chess cartoons</span>
        </Link>

        <Link to={MINI_GAMES} className="tt-door tt-door-play">
          <span className="tt-door-crew">
            {['rook', 'knight', 'pawn', 'queen'].map((id, i) => (
              <motion.span key={id} animate={reduce ? undefined : { y: [0, -18, 0] }} transition={{ duration: 1.1 + i * 0.15, repeat: Infinity, ease: 'easeInOut', delay: i * 0.18 }}>
                <Character id={id} size={92} mood="happy" />
              </motion.span>
            ))}
          </span>
          <b className="tt-door-word">Play</b>
          <span className="tt-door-line">Chess games, one tap away</span>
        </Link>
        <Floaters />
      </section>
      <p className="tt-tagline">Chess for ages 4 to 6 · Free to try · No sign-up</p>

      <Marquee />

      <section className="tt-row tt-row-watch" aria-labelledby="row-watch">
        <div className="rb-wrap">
          <div className="tt-row-head">
            <h2 id="row-watch"><Play size={30} fill="currentColor" /> Watch</h2>
            <Link to={HOME_COURSE} className="tt-row-all">All cartoons</Link>
          </div>
          <ul className="tt-strip">
            {WATCH_LIST.map(([id, title], i) => (
              <li key={id}>
                <Link to={`${HOME_COURSE}?ep=${i + 1}`} className="tt-ep" style={{ '--tilt': `${i % 2 ? 2 : -2}deg` }}>
                  <span className="tt-ep-art"><img src={youtubeThumb(id)} alt="" loading="lazy" /><span className="tt-ep-play"><Play size={22} fill="currentColor" /></span></span>
                  <b>{title}</b>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="tt-row tt-row-play" aria-labelledby="row-play">
        <div className="rb-wrap">
          <div className="tt-row-head">
            <h2 id="row-play"><Gamepad2 size={32} /> Play</h2>
            <Link to={MINI_GAMES} className="tt-row-all">All games</Link>
          </div>
          <ul className="tt-games">
            <li className="tt-game-big">
              <Link to="/play" className="tt-game" style={{ '--c': '#2E9E5B', '--tilt': '0deg' }}>
                <span className="tt-game-art"><Mountain size={64} strokeWidth={2.2} /></span>
                <b>Crown Mountain</b>
                <span>A chess adventure, day by day</span>
              </Link>
            </li>
            {PLAY_LIST.map(([key, crew, name, colour], i) => (
              <li key={key}>
                <Link to={`${MINI_GAMES}/${key}`} className="tt-game" style={{ '--c': colour, '--tilt': `${i % 2 ? -3 : 3}deg` }}>
                  <span className="tt-game-art"><Character id={crew} size={78} /></span>
                  <b>{name}</b>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="tt-grown" aria-labelledby="grown-title">
        <div className="rb-wrap rb-narrow">
          <p className="rb-eyebrow">For grown-ups</p>
          <h2 id="grown-title">Want a real coach too?</h2>
          <p className="rb-sub">A FIDE-rated coach teaches your child live online, one-on-one or in a pair, following the same 30-lesson course as the cartoons.</p>
          <div className="rb-actions">
            <Link className="rb-btn rb-btn-clay" to={BOOK_SESSION}>Book a {INTRO.fee} Introductory Session</Link>
            <Link className="rb-btn rb-btn-line" to="/programs">See live classes</Link>
          </div>
          <details className="tt-prices">
            <summary>Prices</summary>
            <ul>
              <li><b>Cartoons:</b> first 5 lessons free, then {inr(PARTS[0].std)} for Part 1, or all 30 lessons for {inr(BUNDLE.std)}.</li>
              <li><b>Live coach:</b> {INTRO.fee} Introductory Session, then from {PLANS.paired.price} a month.</li>
            </ul>
          </details>
          <figure className="rb-quote">
            <blockquote>“{quote.quote}”</blockquote>
            <figcaption>{quote.who} · Live classes</figcaption>
          </figure>
          <p style={{ marginTop: 16 }}><a className="rb-link" href={CHAT} target="_blank" rel="noreferrer">Questions? Ask us on WhatsApp</a></p>
        </div>
      </section>
    </SitePage>
  );
}
