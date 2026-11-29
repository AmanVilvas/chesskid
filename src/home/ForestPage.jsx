import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Play, Sparkles } from 'lucide-react';
import { CourseChessPiece } from '../components/CourseChessPiece';
import { kidsFilms } from '../kids/kidsFilms';
import { CartoonLesson } from './CartoonLesson';
import { FOUNDING, PARTS, foundingDaysLeft, foundingOpen, inr, wa } from './data';
import { ADVENTURES, FRIEND_IDS } from './forest';
import { ForestImage, ForestScene, Friend } from './ForestArt';
import { Reveal, SitePage } from './site';
import { WhatsAppIcon } from './WhatsAppIcon';
import './homecourse.css';
import './forest.css';

const CHALLENGES = wa('Hi! Please send me the 6 Forest Challenges. My child’s age is: ');
const JOIN = wa(`Hi! I would like to join as a Founding Family (Home Course Part 1, ${inr(FOUNDING.price)}).`);
const PART_ONE = wa('Hi! I would like to get Part 1 of the Home Course.');
const PIECE_OF_UNIT = { 1: 'r', 2: 'b', 3: 'q', 4: 'k', 5: 'p', 6: 'n' };
const TINTS = ['#F2DFB5', '#DDE9CF', '#EAD5BF', '#DCE7F2', '#F4DCE4', '#E9E0F5', '#E2EFD9', '#F7E3C6'];

function WhatsAppButton({ href, children, className = '' }) {
  return <a className={`fx-btn fx-btn-whatsapp ${className}`} href={href} target="_blank" rel="noreferrer"><WhatsAppIcon size={22} /> {children}</a>;
}

/** The picture for an adventure: the real still when present, otherwise a drawn card. */
function Still({ item, index }) {
  return (
    <ForestImage name={item.image} className="fx-still">
      <span className="fx-still-art" style={{ '--tint': TINTS[index % TINTS.length] }}>
        {item.unit ? <><Friend id={FRIEND_IDS[(item.unit - 1) % 3]} size={64} /><CourseChessPiece type={PIECE_OF_UNIT[item.unit]} color="w" /></> : <><Friend id="pogo" size={56} /><Friend id="fifi" size={56} /></>}
      </span>
    </ForestImage>
  );
}

function Screen({ item, index }) {
  // The parent keys this component by adventure, so choosing another one starts on its cover.
  const [playing, setPlaying] = useState(false);
  const hasVideo = Boolean(item.youtube || item.file);
  const film = !hasVideo && item.unit ? kidsFilms[item.unit] : null;
  if (playing && item.file) return <video className="fx-screen-media" src={item.file} title={item.title} controls autoPlay playsInline />;
  if (playing && item.youtube) return <iframe className="fx-screen-media" src={`https://www.youtube-nocookie.com/embed/${item.youtube}?autoplay=1&rel=0`} title={item.title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />;
  if (playing && film) return <div className="fx-screen-film"><CartoonLesson film={film} label={`${item.title} animated board preview`} /></div>;
  const canPlay = hasVideo || Boolean(film);
  return (
    <div className="fx-screen-cover">
      <Still item={item} index={index} />
      {canPlay ? (
        <button type="button" className="fx-play" onClick={() => setPlaying(true)} aria-label={`Play ${item.title}`}><Play size={32} fill="currentColor" /></button>
      ) : <span className="fx-soon">Video coming soon</span>}
      {!hasVideo && film && <span className="fx-screen-note">Animated board preview</span>}
    </div>
  );
}

function ExplorerPass() {
  const [active, setActive] = useState(0);
  const item = ADVENTURES[active];
  return (
    <div className="fx-pass">
      <div className="fx-theatre">
        <div className="fx-screen">
          <AnimatePresence mode="wait">
            <motion.div key={item.id} className="fx-screen-in" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}><Screen item={item} index={active} /></motion.div>
          </AnimatePresence>
        </div>
        <p className="fx-now" aria-live="polite"><b>{item.title}</b><span>{item.kind}{item.length ? ` · ${item.length}` : ''}</span></p>
      </div>
      <ol className="fx-trail" aria-label="Adventures">
        {ADVENTURES.map((a, i) => (
          <li key={a.id}>
            <button type="button" className={`fx-card ${i === active ? 'is-on' : ''}`} aria-current={i === active ? 'true' : undefined} onClick={() => setActive(i)}>
              <span className="fx-card-art"><Still item={a} index={i} /></span>
              <b>{a.title}</b>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function ForestPage() {
  const regular = PARTS[0].std;
  const daysLeft = foundingDaysLeft();
  const offerOpen = foundingOpen();

  return (
    <SitePage title="The Magical Chess Forest" className="fx-page" strip={offerOpen ? 'The Magical Chess Forest · Ages 4–6 · Founding Families offer on Part 1' : 'The Magical Chess Forest · Ages 4–6'} stripTo="#founding">
      <section className="fx-hero">
        <div className="ah-wrap fx-hero-grid">
          <div>
            <Reveal><span className="fx-kicker"><Sparkles size={14} /> The Magical Chess Forest</span></Reveal>
            <Reveal delay={0.05}><h1>Chess adventures for <em>little explorers.</em></h1></Reveal>
            <Reveal delay={0.1}><p className="fx-lead">Your child joins Pogo, Fifi and Bunny. Each 2-minute adventure teaches one chess rule.</p></Reveal>
            <Reveal delay={0.14} className="fx-actions">
              <WhatsAppButton href={CHALLENGES} className="fx-btn-big">Get 6 Forest Challenges on WhatsApp</WhatsAppButton>
              <a className="fx-watch" href="#pass"><Play size={15} fill="currentColor" /> Watch the adventures</a>
            </Reveal>
            <Reveal delay={0.18}><p className="fx-fine">Ages 4–6 · No chess knowledge needed · No account to watch</p></Reveal>
          </div>
          <Reveal delay={0.1} className="fx-hero-art">
            <div className="fx-hero-frame"><ForestImage name="hero" alt="Pogo the panda, Fifi the fox and Bunny on a forest path" className="fx-hero-pic"><ForestScene /></ForestImage></div>
          </Reveal>
        </div>
      </section>

      <section className="fx-section" id="pass">
        <div className="ah-wrap">
          <Reveal><h2>Meet all six pieces, <em>on us.</em></h2></Reveal>
          <ExplorerPass />
        </div>
      </section>

      <section className="fx-section fx-section-night" id="founding">
        <div className="ah-wrap">
          <Reveal className="fx-ticket">
            <span className="fx-step-tag">{offerOpen ? `Founding Families · first ${FOUNDING.seats} only` : 'Home Course'}</span>
            <h2>Now, <em>how to win.</em></h2>
            <p className="fx-ticket-sub">Part 1, units 1–10: from the first piece to check, checkmate and teamwork.</p>
            <div className="fx-price">
              <b>{inr(offerOpen ? FOUNDING.price : regular)}</b>
              {offerOpen && <s>{inr(regular)}</s>}
              <span>one-time</span>
            </div>
            {offerOpen && (daysLeft !== null || FOUNDING.seatsLeft !== null) && (
              <p className="fx-scarce">{FOUNDING.seatsLeft !== null && <span>{FOUNDING.seatsLeft} of {FOUNDING.seats} founding spots left</span>}{daysLeft !== null && <span>Offer ends in {daysLeft} day{daysLeft === 1 ? '' : 's'}</span>}</p>
            )}
            <WhatsAppButton href={offerOpen ? JOIN : PART_ONE} className="fx-btn-big">{offerOpen ? 'Join on WhatsApp' : 'Get Part 1 on WhatsApp'}</WhatsAppButton>
            <Link className="fx-quiet" to={offerOpen ? '/checkout?part=1&version=standard&offer=founding' : '/checkout?part=1&version=standard'}>Or go to checkout</Link>
          </Reveal>
          <p className="fx-more">
            <Link to="/courses/beginner-chess">See the full 30-unit course</Link>
            <Link to="/book">Book an Introductory Session</Link>
          </p>
        </div>
      </section>
    </SitePage>
  );
}
