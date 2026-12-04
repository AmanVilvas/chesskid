// Thinking Lab: four short brain tests in the academy style. /thinking-lab opens Reaction Time;
// /thinking-lab/:test opens the others. The cards below switch between tests.
import { Link, Navigate, useParams } from 'react-router-dom';
import { Star } from 'lucide-react';
import { TESTS, readBest } from './lab/tests';
import { HOME_COURSE, NAV, SitePage } from './site';
import './thinking-lab.css';

export default function ThinkingLabPage() {
  const { test: id } = useParams();
  const test = TESTS.find((t) => t.id === (id || 'reaction'));
  if (!test) return <Navigate to="/thinking-lab" replace />;
  const { Test } = test;

  return (
    <SitePage title={`${test.name} · Thinking Lab`} className="rb-page" plain={{ links: NAV.filter(([to]) => to !== '/thinking-lab') }}>
      <section className="tl-hero rb-cocoa">
        <div className="rb-wrap rb-centre">
          <h1 className="tl-title">Thinking Lab</h1>
          <Test key={test.id} />
        </div>
      </section>

      <section className="rb-band rb-paper tl-pick-band">
        <div className="rb-wrap">
          <h2>Try all four tests</h2>
          <p className="rb-sub">Quick games for focus, speed and memory. Play together with your child.</p>
          <ul className="tl-pick">
            {TESTS.map(({ id: tid, name, icon: Icon, short, unit }) => {
              const best = readBest(tid);
              return (
                <li key={tid}>
                  <Link to={tid === 'reaction' ? '/thinking-lab' : `/thinking-lab/${tid}`} className={tid === test.id ? 'is-on' : ''} aria-current={tid === test.id ? 'page' : undefined}>
                    <span className="tl-pick-icon"><Icon size={30} strokeWidth={2.4} /></span>
                    <b>{name}</b>
                    <span>{short}</span>
                    {best ? <small><Star size={13} fill="currentColor" /> Best: {unit === 'ms' ? `${best} ms` : `level ${best}`}</small> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="rb-band rb-cream">
        <div className="rb-wrap">
          <h2>About {test.name}</h2>
          <ul className="rb-three">
            {test.about.map(([title, text]) => <li key={title} className="rb-card tl-card"><h3>{title}</h3><p>{text}</p></li>)}
          </ul>
        </div>
      </section>

      <section className="rb-band">
        <div className="rb-wrap rb-narrow rb-centre">
          <h2>Chess builds this kind of <em>thinking.</em></h2>
          <p className="rb-sub">Our lessons for ages 4 to 6 train memory, focus and patience through play.</p>
          <div className="rb-actions" style={{ justifyContent: 'center' }}>
            <Link className="rb-btn rb-btn-clay" to={`${HOME_COURSE}#lessons`}>Watch the cartoon lessons</Link>
            <Link className="rb-btn rb-btn-line" to="/programs">See live classes</Link>
          </div>
        </div>
      </section>
    </SitePage>
  );
}
