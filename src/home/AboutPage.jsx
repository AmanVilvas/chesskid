import { Link } from 'react-router-dom';
import { CoachFace, Stats } from './blocks';
import { INTRO } from './data';
import { BOOK_SESSION, COACHES, HOME_COURSE, NAV, SitePage } from './site';

const BELIEFS = [
  ['Play before rules', 'Every idea starts as a story or a game. Children learn best when they don’t notice they’re learning.'],
  ['Small steps, never rushed', 'One idea at a time. A child moves on when they can do it alone, not when the calendar says so.'],
  ['Parents are part of it', 'Short guides and regular updates, so you can keep the thinking going at home.'],
  ['Thinking over trophies', 'Prizes are fun, but the real win is a child who stops and thinks before they move.'],
];

const ABOUT_COACH = {
  rathish: 'Built the 4 to 6 curriculum and trains every coach on it.',
  gaayathri: 'Turns “I don’t like chess” into “when’s my next class?”',
  rakesh: 'Chess coach and psychotherapist. Flexible and patient with younger kids.',
  lakshaya: 'Calm and soft-spoken, a favourite with shy children.',
  honnesha: 'Sincere and patient, focused on each child’s level.',
  roshan: 'Trained in our method for ages 4 to 6.',
};

const LESSONS = `${HOME_COURSE}#lessons`;

export default function AboutPage() {
  return (
    <SitePage title="About us" className="rb-page" plain={{ links: NAV.filter(([to]) => to !== '/about') }}>
      <section className="rb-about-hero">
        <div className="rb-wrap rb-centre">
          <span className="rb-eyebrow">About The Thinking Academy</span>
          <h1>We help young children learn to <em>think.</em></h1>
          <p className="rb-lead">The Thinking Academy teaches children aged 4 to 6 to pause, look carefully and decide for themselves. Chess is how we do it.</p>
        </div>
      </section>

      <section className="rb-band rb-cocoa">
        <div className="rb-wrap rb-mission">
          <div>
            <span className="rb-eyebrow">Our mission</span>
            <h2>Help every young child build the habit of thinking for themselves.</h2>
            <p>Today’s children will grow up with an answer for everything, one tap away. That makes the ability to stop, think and choose more valuable, not less. We start at 4, when these habits are first forming, and we build them through play.</p>
          </div>
          <div>
            <span className="rb-eyebrow">Our vision</span>
            <h2>A thinking school every family can reach.</h2>
            <p>From small towns to big cities, in India and around the world, we want every young child to have a joyful way to learn to think: at home with cartoons, or live with a coach.</p>
          </div>
        </div>
      </section>

      <section className="rb-band rb-paper">
        <div className="rb-wrap">
          <h2>What we believe</h2>
          <ul className="rb-three">
            {BELIEFS.map(([title, text], i) => <li key={title} className={`rb-card ${i === 3 ? 'is-wide' : ''}`}><h3>{title}</h3><p>{text}</p></li>)}
          </ul>
        </div>
      </section>

      <section className="rb-band rb-cream">
        <div className="rb-wrap">
          <h2>One course. Two ways to learn it.</h2>
          <p className="rb-sub">The same 30 lessons, from the first piece to playing real games.</p>
          <div className="rb-two">
            <div className="is-dark">
              <span className="rb-eyebrow">At home, with cartoons</span>
              <h3>Animated Chess Lessons</h3>
              <p>2-minute cartoon lessons you watch together, with a worksheet and a mini-game for each.</p>
              <Link to={LESSONS}>Watch the first 5 lessons</Link>
            </div>
            <div>
              <span className="rb-eyebrow">Live, with a coach</span>
              <h3>Live online classes</h3>
              <p>A FIDE-rated coach teaches your child one-on-one or in a pair, eight 30-minute classes a month.</p>
              <Link to={BOOK_SESSION}>Book a {INTRO.fee} Introductory Session</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="rb-band" style={{ padding: '56px 0' }} aria-label="The academy in numbers">
        <div className="rb-wrap">
          <Stats className="is-spread" items={[['200+', 'children taught'], ['30 lessons', 'one curriculum for ages 4–6'], ['6', 'FIDE-rated coaches'], ['India, US, UK', 'and more countries']]} />
        </div>
      </section>

      <section className="rb-band rb-cream" id="coaches">
        <div className="rb-wrap">
          <h2>The team</h2>
          <p className="rb-sub">Patient people and rated players, all trained in one way of teaching little children.</p>
          <ul className="rb-team">
            {COACHES.map((coach) => (
              <li key={coach.id}>
                <CoachFace coach={coach} />
                <div><h3>{coach.name}</h3><small>{coach.role}</small><p>{ABOUT_COACH[coach.id]}</p></div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="rb-band">
        <div className="rb-wrap rb-centre">
          <h2>Start your child’s thinking journey.</h2>
          <div className="rb-actions">
            <Link className="rb-btn rb-btn-clay" to={LESSONS}>Watch the lessons</Link>
            <Link className="rb-btn rb-btn-line" to={BOOK_SESSION}>Book a {INTRO.fee} Introductory Session</Link>
          </div>
        </div>
      </section>
    </SitePage>
  );
}
