// Pieces shared by the redesigned pages.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { WhatsAppIcon } from './WhatsAppIcon';

/**
 * Phones only: once a reader has scrolled past the opening, the page's main action and WhatsApp
 * stay within thumb reach. It steps aside while the section it leads to (`target`) is on screen.
 */
export function ActionDock({ target, to, label, whatsapp }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const update = () => {
      const box = document.getElementById(target)?.getBoundingClientRect();
      const arrived = box && box.top < window.innerHeight * 0.75 && box.bottom > window.innerHeight * 0.35;
      setOn(window.scrollY > 480 && !arrived);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, [target]);
  return (
    <div className={`rb-dock ${on ? 'is-on' : ''}`} inert={!on}>
      {to.startsWith('#') ? <a className="rb-btn rb-btn-clay" href={to}>{label}</a> : <Link className="rb-btn rb-btn-clay" to={to}>{label}</Link>}
      <a className="rb-dock-chat" href={whatsapp} target="_blank" rel="noreferrer" aria-label="Chat with us on WhatsApp"><WhatsAppIcon size={28} /></a>
    </div>
  );
}

// How far to zoom each coach photo, and where the face is, so the round portraits show faces.
const FACES = {
  rathish: [2.3, '50% 40%', 'center'],
  gaayathri: [1.5, '50% 28%', 'center'],
  rakesh: [1.25, '50% 45%', 'center 50%'],
  lakshaya: [1.8, '60% 18%', 'center'],
  honnesha: [1.8, '55% 15%', 'center'],
  roshan: [1.8, '52% 34%', 'center top'],
};

export function CoachFace({ coach }) {
  const [scale, origin, position] = FACES[coach.id] || [1, 'center', 'center'];
  return <span className="rb-face"><img src={coach.photo} alt="" loading="lazy" style={{ objectPosition: position, transform: `scale(${scale})`, transformOrigin: origin }} /></span>;
}

/** Questions that open one at a time, using the browser's own disclosure control. */
export function ParentsAsk({ items }) {
  return (
    <div className="rb-faq">
      {items.map(([question, answer]) => (
        <details key={question} name="parents-ask">
          <summary>{question}</summary>
          <p>{answer}</p>
        </details>
      ))}
    </div>
  );
}

export function Stats({ items, className = '' }) {
  return (
    <ul className={`rb-stats ${className}`}>
      {items.map(([value, label]) => <li key={label}><b>{value}</b><span>{label}</span></li>)}
    </ul>
  );
}

const HABITS = [
  ['Pause', 'Wait before moving. Patience, built one move at a time.'],
  ['Observe', 'Look at the whole board. Notice what others miss.'],
  ['Decide', 'Pick a move and own it. Win or lose, try again.'],
];

/** "Why chess, why now", with whatever a page adds underneath. */
export function WhyChess({ children }) {
  return (
    <section className="rb-band rb-cream">
      <div className="rb-wrap">
        <span className="rb-eyebrow">Why chess, why now</span>
        <h2 style={{ maxWidth: 760 }}>AI can answer anything. Your child still needs to <em>think.</em></h2>
        <p className="rb-lead" style={{ maxWidth: 760 }}>Our children will grow up with instant answers on every screen. The Thinking Academy uses chess to build what a screen can’t give them: the habit of stopping, looking carefully and choosing for themselves.</p>
        <ul className="rb-three">
          {HABITS.map(([title, text]) => <li key={title} className="rb-card"><h3>{title}</h3><p>{text}</p></li>)}
        </ul>
        {children}
      </div>
    </section>
  );
}
