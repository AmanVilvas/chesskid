import { Link } from 'react-router-dom';
import { INTRO_VIDEOS, youtubeThumb } from '../courses/lessonVideos';
import { Stats, WhyChess } from './blocks';
import { BUNDLE, INTRO, PARTS, PLANS, inr } from './data';
import { BOOK_SESSION, CHAT, HOME_COURSE, MEMORY_GAME, NAV, SitePage, TESTIMONIALS } from './site';
import './memory-game.css';

const LESSONS = `${HOME_COURSE}#lessons`;

const COMPARE = [
  ['Who teaches', 'You, guided by short parent videos', 'A FIDE-rated coach, live online'],
  ['When', 'Any time, at your pace', 'Twice a week, fixed slots'],
  ['Good for', 'Trying chess at home first', 'Children who learn best with a teacher'],
  ['Price', `First 5 lessons on us, then ${inr(PARTS[0].std)} for Part 1, or all 30 lessons for ${inr(BUNDLE.std)}`, `${INTRO.fee} Introductory Session, then from ${PLANS.paired.price} a month`],
];

export function AcademyHome() {
  const parent = TESTIMONIALS.find((t) => t.who === 'Parent of a 6-year-old');
  return (
    <SitePage fullTitle="The Thinking Academy | Chess for kids aged 4 to 6" className="rb-page" plain={{ links: NAV }}>
      <section className="rb-home-hero">
        <div className="rb-wrap rb-centre">
          <span className="rb-eyebrow">Chess for young minds</span>
          <h1>Raising smart, confident <em>thinkers</em> from ages 4 to 6.</h1>
          <p className="rb-lead">In a world of instant answers, chess teaches your child to pause, look and decide. Learn with cartoons or with a coach.</p>

          <div className="rb-ways">
            <article className="rb-way is-dark">
              <div className="rb-way-art"><img className="is-cartoon" src={youtubeThumb(INTRO_VIDEOS.welcome.id)} alt="Pogo, Fifi and Bunny from the Magical Chess Forest cartoon" width="1280" height="720" /></div>
              <span className="rb-eyebrow">Learn with cartoons</span>
              <h2>Animated Chess Lessons</h2>
              <p>2-minute cartoon lessons you watch together at home, with a worksheet and a mini-game for each.</p>
              <ul className="rb-pills"><li>First 5 lessons on us</li><li>Full course from {inr(PARTS[0].std)}</li></ul>
              <Link className="rb-btn rb-btn-gold rb-btn-wide" to={LESSONS}>Watch the lessons</Link>
            </article>
            <article className="rb-way is-light">
              <div className="rb-way-art"><img className="is-course" src="/academy/course-at-home.webp" alt="A child learning chess on a laptop at home" width="1448" height="1086" /></div>
              <span className="rb-eyebrow">Learn with a coach</span>
              <h2>Live online classes</h2>
              <p>A FIDE-rated coach teaches your child online, one-on-one or in a pair. Eight 30-minute classes a month.</p>
              <ul className="rb-pills"><li>30-min Introductory Session · {INTRO.fee}</li><li>From {PLANS.paired.price} a month</li></ul>
              <Link className="rb-btn rb-btn-clay rb-btn-wide" to={BOOK_SESSION}>Book a {INTRO.fee} Introductory Session</Link>
            </article>
          </div>
          <p className="rb-sub rb-after">Both follow the same 30-lesson course. Neither you nor your child needs to know chess.</p>
        </div>
      </section>

      <section className="rb-band rb-cocoa" style={{ padding: '40px 0' }} aria-label="The academy in numbers">
        <div className="rb-wrap">
          <Stats className="is-spread is-centred" items={[['200+', 'children coached'], ['7+ years', 'teaching little kids'], ['6', 'FIDE-rated coaches'], ['India, US, UK', 'families learn with us']]} />
        </div>
      </section>

      <section className="rb-band" id="compare">
        <div className="rb-wrap rb-narrow">
          <h2 className="rb-centre">Not sure which one?</h2>
          <table className="rb-table">
            <thead><tr><td /><th scope="col">Cartoons</th><th scope="col">Coach</th></tr></thead>
            <tbody>
              {COMPARE.map(([label, cartoons, coach]) => (
                <tr key={label}><th scope="row">{label}</th><td data-label="Cartoons">{cartoons}</td><td data-label="Coach">{coach}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rb-band" style={{ paddingTop: 0 }} aria-label="Number Memory game">
        <div className="rb-wrap rb-narrow">
          <div className="mg-promo">
            <div>
              <span className="rb-eyebrow">Brain game · Open to everyone</span>
              <h2>Play Number Memory</h2>
              <p>See a number, remember it, tap it back. A 2-minute game for focus and memory you can play with your child right now.</p>
              <Link className="rb-btn rb-btn-clay" style={{ marginTop: 18 }} to={MEMORY_GAME}>Play the game</Link>
            </div>
            <div className="mg-promo-art" aria-hidden="true">4 · 8 · 2</div>
          </div>
        </div>
      </section>

      <WhyChess>
        <div className="rb-split" style={{ marginTop: 40 }}>
          <ul className="rb-stats" style={{ margin: 0 }}>
            {[['200+', 'children taught'], ['30 lessons', 'one curriculum for ages 4–6'], ['India, US, UK', 'families learning with us']].map(([value, label]) => <li key={label}><b>{value}</b><span>{label}</span></li>)}
          </ul>
          <Link className="rb-link" to="/about#coaches">Meet the team and coaches</Link>
        </div>
        <figure className="rb-quote">
          <blockquote>“{parent.quote}”</blockquote>
          <figcaption>{parent.who} · Live classes</figcaption>
        </figure>
      </WhyChess>

      <section className="rb-band">
        <div className="rb-wrap rb-centre">
          <h2>Ready to start?</h2>
          <div className="rb-actions">
            <Link className="rb-btn rb-btn-dark" to={LESSONS}>Watch the lessons</Link>
            <Link className="rb-btn rb-btn-clay" to={BOOK_SESSION}>Book a {INTRO.fee} Introductory Session</Link>
          </div>
          <p style={{ marginTop: 14 }}><a className="rb-link" style={{ color: '#12412C' }} href={CHAT} target="_blank" rel="noreferrer">Still deciding? Ask us on WhatsApp</a></p>
        </div>
      </section>
    </SitePage>
  );
}
