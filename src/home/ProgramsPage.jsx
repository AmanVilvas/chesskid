import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ActionDock, CoachFace, ParentsAsk } from './blocks';
import { COUNTRIES, INTRO, PLANS } from './data';
import { COACHES, HOME_COURSE, PHONE, SitePage, VideoFacade, wa } from './site';
import { PARENTS_VIDEO, shortThumb } from '../courses/lessonVideos';
import { WhatsAppIcon } from './WhatsAppIcon';

const AGES = ['4 years', '5 years', '6 years', 'Other'];

const CLASS_STEPS = [
  ['Story first', 'Every idea starts as a short story. That’s how young children remember best.'],
  ['Then we play', 'Mini-games and puzzles on the board. Lots of them, and lots of praise.'],
  ['Then they show us', 'When your child can do it alone, we move to the next lesson. Never rushed.'],
];

const QUOTES = [
  ['My kid is 6 years old and she is shy, but she liked Lakshaya sir. He is soft, with a low voice. She enjoys her class.', 'Parent of a 6-year-old · Coach Lakshaya'],
  ['Gaayathri has been teaching my child, Shrinicka, for the past year. The way she explains complex ideas is fantastic, and her patience is truly admirable.', 'Shrinicka’s parent · Coach Gaayathri · 1 year'],
  ['The coach tailors the lessons to her pace, making them both fun and educational. I’m so impressed with the progress she has made.', 'Parent · a few months with us'],
];

const FAQS = [
  ['Why is there a fee for the Introductory Session?', `It is a full 30-minute class with one coach and one child, for ${INTRO.fee}. You only choose a monthly plan if your child enjoys it.`],
  ['Is 30 minutes right for a 4-year-old?', 'Many young children concentrate best in short sessions, so classes are 30 minutes. Your coach adapts the activities to how your child responds on the day.'],
  ['Personal or paired: which is better?', 'Personal classes are one coach with your child. Paired classes are one coach with two children, so your child learns alongside a partner at a lower monthly price per child. If you are not sure, ask us and we will talk it through.'],
  ['Can I sit in and watch?', 'Yes, and we encourage it in the first few classes. Young children settle faster when a parent is quietly nearby.'],
  ['We live outside India. Will the timings work?', 'Classes run mornings, evenings and weekends for families in the UAE, the US, the UK, Canada, Australia, Singapore and beyond.'],
];

/** Three answers, sent to the academy as a prepared WhatsApp message. */
function SessionForm() {
  const [form, setForm] = useState({ name: '', age: '', country: 'India' });
  const [errors, setErrors] = useState({});
  const [opened, setOpened] = useState(false);
  const set = (field, value) => { setForm((f) => ({ ...f, [field]: value })); setErrors((e) => ({ ...e, [field]: undefined })); setOpened(false); };
  const submit = (event) => {
    event.preventDefault();
    const next = {};
    if (!form.name.trim()) next.name = 'Please enter your name.';
    if (!form.age) next.age = 'Please choose your child’s age.';
    setErrors(next);
    if (Object.keys(next).length) return;
    const fee = form.country === 'India' ? `, ${INTRO.fee}` : '';
    const message = `Hi! I’d like to book an Introductory Session (30 minutes, one coach, one child${fee}).\n\nParent: ${form.name.trim()}\nChild’s age: ${form.age}\nCountry: ${form.country}`;
    window.open(wa(message), '_blank', 'noopener');
    setOpened(true);
  };
  return (
    <form className="rb-form" onSubmit={submit} noValidate>
      <label className={errors.name ? 'has-error' : ''}>
        <span>Your name</span>
        <input name="parent" autoComplete="name" placeholder="e.g. Priya" maxLength={70} value={form.name} onChange={(e) => set('name', e.target.value)} aria-invalid={Boolean(errors.name)} />
        {errors.name && <em role="alert">{errors.name}</em>}
      </label>
      <fieldset>
        <legend>Child’s age</legend>
        <div className="rb-chips" role="radiogroup" aria-label="Child’s age">
          {AGES.map((age) => <button key={age} type="button" role="radio" aria-checked={form.age === age} className={form.age === age ? 'is-on' : ''} onClick={() => set('age', age)}>{age}</button>)}
        </div>
        {errors.age && <em role="alert">{errors.age}</em>}
      </fieldset>
      <label>
        <span>Country</span>
        <select name="country" value={form.country} onChange={(e) => set('country', e.target.value)}>
          {[...COUNTRIES.map((c) => c.name), 'Other'].map((country) => <option key={country}>{country}</option>)}
        </select>
      </label>
      <button type="submit" className="rb-btn rb-btn-clay rb-btn-wide"><WhatsAppIcon size={19} /> Send on WhatsApp</button>
      <p className="rb-form-note">Opens WhatsApp with your answers filled in. Or message <a href={`https://wa.me/${PHONE}`} target="_blank" rel="noreferrer">+91 74484 08684</a>.</p>
      {opened && <p className="rb-form-done" role="status">We tried to open WhatsApp. Press Send there and we will reply with times. Your session is booked once we agree a slot.</p>}
    </form>
  );
}

export default function ProgramsPage() {
  const plans = [
    { ...PLANS.personal, eyebrow: 'Personal · 1 coach, 1 child', title: 'A coach just for your child', per: 'a month' },
    { ...PLANS.paired, eyebrow: 'Paired · 1 coach, 2 children', title: 'A friend to learn with', per: 'per child, a month' },
  ];
  return (
    <SitePage title="Live Classes" className="rb-page" plain={{ cta: { to: '#book', label: 'Book a session' } }}>
      <section className="rb-live-hero rb-cream">
        <div className="rb-wrap rb-watch-grid">
          <div>
            <span className="rb-eyebrow">Live classes · Ages 4–6</span>
            <h1>A coach who makes your child <em>want to think.</em></h1>
            <p className="rb-lead">Gentle 30-minute online classes with a FIDE-rated coach, one-on-one or with one other child. You don’t need to know chess.</p>
            <div className="rb-actions">
              <a className="rb-btn rb-btn-clay" href="#book">Book an Introductory Session · {INTRO.fee}</a>
              <span className="rb-small">30 minutes · one coach, one child</span>
            </div>
          </div>
          <div className="rb-short">
            <VideoFacade id={PARENTS_VIDEO} title="A parent and child talk about their chess classes" poster={shortThumb(PARENTS_VIDEO)} caption="Hear from a parent and child" />
          </div>
        </div>
      </section>

      <section className="rb-band" id="class">
        <div className="rb-wrap">
          <h2>What a class looks like</h2>
          <ol className="rb-three rb-steps">
            {CLASS_STEPS.map(([title, text], i) => <li key={title}><b>{i + 1}</b><h3>{title}</h3><p>{text}</p></li>)}
          </ol>
          <p className="rb-sub rb-after">Your child follows the same 30 lessons as our cartoon course, from the first piece to real games. <Link className="rb-link" to={`${HOME_COURSE}#syllabus`}>See all 30 lessons</Link></p>
        </div>
      </section>

      <section className="rb-band rb-cocoa">
        <div className="rb-wrap">
          <h2>What parents tell us</h2>
          <div className="rb-quotes" tabIndex={0} role="group" aria-label="Parent reviews, swipe to read more">
            {QUOTES.map(([quote, who]) => <figure key={who}><blockquote>“{quote}”</blockquote><figcaption>{who}</figcaption></figure>)}
          </div>
        </div>
      </section>

      <section className="rb-band" id="plans">
        <div className="rb-wrap">
          <h2>Two plans. Pick one after your Introductory Session.</h2>
          <p className="rb-sub">Both include 8 classes a month (usually twice a week), recordings on request and regular updates for you.</p>
          <div className="rb-plans">
            {plans.map((plan) => (
              <div key={plan.id} className="rb-plan">
                <span className="rb-eyebrow">{plan.eyebrow}</span>
                <h3>{plan.title}</h3>
                <strong>{plan.price}<span>{plan.per}</span></strong>
              </div>
            ))}
          </div>
          <p className="rb-small" style={{ marginTop: 26 }}>Prices for India. Living elsewhere? Pick your country in the form below and we’ll share your price.</p>
        </div>
      </section>

      <section className="rb-band rb-cream" id="book">
        <div className="rb-wrap rb-book">
          <div>
            <span className="rb-eyebrow">Introductory Session · {INTRO.fee}</span>
            <h2>Meet a coach in a 30-minute Introductory Session.</h2>
            <ol className="rb-numbered">
              <li><b>1</b><span>Fill in 3 quick answers and send them on WhatsApp.</span></li>
              <li><b>2</b><span>We reply with times that suit your time zone.</span></li>
              <li><b>3</b><span>Your child has a 30-minute session with one coach, for {INTRO.fee}. If they enjoy it, pick a plan. No pressure.</span></li>
            </ol>
          </div>
          <SessionForm />
        </div>
      </section>

      <section className="rb-band" id="coaches">
        <div className="rb-wrap">
          <div className="rb-split"><h2>Our coaches</h2><Link className="rb-link" to="/about#coaches">Meet the team</Link></div>
          <p className="rb-sub">Patient, rated players, all trained in our method for ages 4 to 6.</p>
          <ul className="rb-coaches">
            {COACHES.map((coach) => <li key={coach.id}><CoachFace coach={coach} />{coach.name}</li>)}
          </ul>
        </div>
      </section>

      <section className="rb-band rb-cream">
        <div className="rb-wrap rb-narrow">
          <h2>Parents ask</h2>
          <ParentsAsk items={FAQS} />
          <p className="rb-small" style={{ marginTop: 26 }}>Rather learn at home with cartoons? <Link className="rb-link" to={`${HOME_COURSE}#lessons`}>Watch the first 5 lessons</Link></p>
        </div>
      </section>
      <ActionDock target="book" to="#book" label={`Book a session · ${INTRO.fee}`} whatsapp={wa('Hi! I have a question about the live classes.')} />
    </SitePage>
  );
}
