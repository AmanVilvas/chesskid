import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Brain, Check, Flame, Gamepad2, Lock, LogOut, Mountain, Play, Star, Users } from 'lucide-react';
import { useAuth } from '../components/AuthContext';
import { apiRequest } from '../data/apiClient';
import { coursePiecePracticeLessons } from '../data/coursePiecePracticeData';
import { getLearningStreak, readActivityDays } from '../data/adventureProgress';
import { BASICS_UNIT_ID } from '../courses/beginnerSyllabus';
import { kidsWorlds } from '../kids/kidsWorlds';
import { readKidsState, readPuzzleProgress, summarizeWorlds } from '../kids/kidsProgress';
import { Character } from '../kids/Characters';
import { course1Days, findCourse1Section } from './course1Sections';
import { SitePage, HOME_COURSE, MINI_GAMES } from '../home/site';
import { wa } from '../home/data';
import { WhatsAppIcon } from '../home/WhatsAppIcon';
import '../home/watch.css';
import './grownups.css';

const CHECKOUT = '/checkout?part=1&version=standard';
const PIECE_ID = { 1: 'rook', 2: 'bishop', 3: 'queen', 4: 'king', 5: 'pawn', 6: 'knight' };

export function playerHref(unitId, lectureId, puzzle) {
  const params = new URLSearchParams({ view: 'player', unit: String(unitId), lecture: lectureId });
  if (puzzle) params.set('puzzle', String(puzzle));
  return `/curriculum?${params.toString()}`;
}

function readLocalCompleted() {
  try { return JSON.parse(localStorage.getItem('course-completed-items') || '{}') || {}; } catch { return {}; }
}

// Same sources the lesson player uses: completed lessons from the server, puzzles from this browser.
function useCourseProgress(userId) {
  const [state, setState] = useState({ loading: true, enrolled: null, done: {}, lockedIds: new Set(), allLocked: false });
  useEffect(() => {
    let live = true;
    apiRequest('/api/courses/beginner-chess/access')
      .then(({ enrolled }) => apiRequest('/api/courses/beginner-chess/lessons')
        .then(({ lessons }) => {
          if (live) setState({ loading: false, enrolled, done: Object.fromEntries(lessons.filter((l) => l.completed).map((l) => [l.id, true])), lockedIds: new Set(lessons.filter((l) => l.locked).map((l) => l.id)), allLocked: false });
        })
        // A course server that has no preview lists nothing until the course is bought.
        .catch(() => { if (live) setState({ loading: false, enrolled, done: {}, lockedIds: new Set(), allLocked: !enrolled }); }))
      .catch(() => { if (live) setState({ loading: false, enrolled: null, done: readLocalCompleted(), lockedIds: new Set(), allLocked: false }); });
    return () => { live = false; };
  }, [userId]);
  return state;
}

function summarizeDays(done, puzzleProgress, lockedIds = new Set(), allLocked = false) {
  return course1Days.map((section) => {
    const video = section.lectures.find((l) => l.type === 'video');
    const game = section.lectures.find((l) => l.type === 'game');
    const pieceId = PIECE_ID[section.id];
    const piece = coursePiecePracticeLessons.find((p) => p.id === pieceId);
    const total = piece?.puzzles.length || 0;
    const solvedSet = new Set((puzzleProgress[pieceId]?.completed || []).filter((i) => Number.isInteger(i) && i >= 0 && i < total));
    const solved = solvedSet.size;
    const watched = Boolean(done[video?.id]);
    const practiced = Boolean(done[game?.id]) || (total > 0 && solved >= total);
    const locked = allLocked || lockedIds.has(video?.id);
    const status = locked ? 'locked' : watched && practiced ? 'done' : watched || solved > 0 ? 'progress' : 'new';
    const firstOpen = Array.from({ length: total }, (_, i) => i).find((i) => !solvedSet.has(i));
    const next = !watched
      ? { kind: 'video', label: `Watch: ${video?.title}`, meta: video?.duration, href: playerHref(section.id, video?.id) }
      : { kind: 'game', label: `Practise: puzzle ${(firstOpen ?? 0) + 1} of ${total}`, meta: `${solved} of ${total} solved`, href: playerHref(section.id, game?.id, (firstOpen ?? 0) + 1) };
    return { section, pieceId, video, game, total, solved, watched, practiced, status, locked, next: locked ? { kind: 'lock', label: 'Part of the full course', meta: '', href: CHECKOUT } : next, steps: Number(watched) + Number(practiced) };
  });
}

function greeting(now = new Date()) {
  const h = now.getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

const DAY_COLOUR = { rook: '#FF7A59', bishop: '#FF5C8A', queen: '#B46CF0', king: '#35C27A', knight: '#3FA7F5', pawn: '#FFB020' };

// The grown-ups' home: one big "next up" button, the six days at a glance, and four shortcuts.
export function ParentHome() {
  const { user, signOut } = useAuth();
  const progress = useCourseProgress(user?.id);
  const puzzleProgress = useMemo(() => readPuzzleProgress(), []);
  const days = useMemo(() => summarizeDays(progress.done, puzzleProgress, progress.lockedIds, progress.allLocked), [progress.done, progress.lockedIds, progress.allLocked, puzzleProgress]);
  const openDays = days.filter((d) => d.status !== 'locked');
  const hasLocked = openDays.length < days.length;
  const kids = useMemo(() => summarizeWorlds(kidsWorlds, readKidsState(), puzzleProgress, { openAll: true }), [puzzleProgress]);
  const activity = useMemo(() => readActivityDays(), []);
  const streak = getLearningStreak(activity);
  const basics = findCourse1Section(BASICS_UNIT_ID);

  const stepsDone = days.reduce((sum, d) => sum + d.steps, 0);
  const complete = !hasLocked && stepsDone === openDays.length * 2;
  const current = days.find((d) => d.status !== 'done' && d.status !== 'locked');
  const previewDone = hasLocked && !current;
  const firstName = (user?.name || '').trim().split(/\s+/)[0];
  const daysDone = days.filter((d) => d.status === 'done').length;

  const week = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - i));
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    return { key, label: date.toLocaleDateString(undefined, { weekday: 'narrow' }), active: activity.includes(key), today: i === 6 };
  });

  // The one thing to do next.
  const next = previewDone
    ? { to: '/checkout', kicker: 'Free days finished!', title: 'Unlock Day 3 to 6', sub: 'The Queen, the King, the Knight and the Pawn.', button: 'Unlock the course', piece: 'queen' }
    : complete
      ? { to: '/book', kicker: 'Course 1 finished!', title: 'Ready for a live coach?', sub: 'One-to-one classes with a real chess coach.', button: 'Request a coach', piece: 'king' }
      : current
        ? { to: current.next.href, kicker: stepsDone === 0 ? 'Start here' : 'Next up', title: `Day ${current.section.day}: ${current.section.piece}`, sub: current.next.label, button: stepsDone === 0 ? 'Start Day 1' : 'Continue', piece: current.pieceId, video: current.next.kind === 'video' }
        : null;

  return (
    <SitePage title="Grown-ups" className="rb-page gu-page" plain={{}}>
      <section className="gu-stage">
        <div className="gu-wrap">
          <div className="gu-hello">
            <h1>{greeting()}{firstName ? `, ${firstName}` : ''}!</h1>
            <p>{daysDone} of {days.length} days done{streak.current ? ` · ${streak.current}-day streak` : ''}</p>
          </div>
          {next ? (
            <Link to={next.to} className="gu-next" style={{ '--c': DAY_COLOUR[next.piece] }}>
              <span className="gu-next-art"><Character id={next.piece} mood="wave" size={110} /></span>
              <span className="gu-next-copy">
                <small>{next.kicker}</small>
                <b>{next.title}</b>
                <span>{next.video ? <Play size={16} fill="currentColor" /> : null}{next.sub}</span>
              </span>
              <span className="gu-next-go">{next.button} <ArrowRight size={26} /></span>
            </Link>
          ) : <div className="gu-next gu-next-loading" aria-busy="true" />}
        </div>
      </section>

      <section className="gu-band">
        <div className="gu-wrap">
          <h2>The six days</h2>
          <ol className="gu-days">
            {days.map((d) => (
              <li key={d.section.id}>
                <Link to={d.status === 'locked' ? '/checkout' : d.status === 'done' ? playerHref(d.section.id, d.video?.id) : d.next.href} className={`gu-day is-${d.status}`} style={{ '--c': DAY_COLOUR[d.pieceId] }}>
                  <span className="gu-day-num">{d.status === 'done' ? <Check size={22} strokeWidth={3.5} /> : d.status === 'locked' ? <Lock size={18} /> : d.section.day}</span>
                  <Character id={d.pieceId} mood={d.status === 'done' ? 'cheer' : 'idle'} size={64} />
                  <b>{d.section.piece}</b>
                  {d.status === 'locked' ? <small>Full course</small> : (
                    <span className="gu-day-steps">
                      <i className={d.watched ? 'is-on' : ''} title="Video"><Play size={13} fill="currentColor" /></i>
                      <i className={d.practiced ? 'is-on' : ''} title="Puzzles"><Gamepad2 size={14} /></i>
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ol>
          {hasLocked && !progress.loading && !previewDone && (
            <Link to="/checkout" className="gu-unlock"><Lock size={20} /> <span><b>Day 1 and 2 are free.</b> Unlock Day 3 to 6</span> <ArrowRight size={20} /></Link>
          )}
        </div>
      </section>

      <section className="gu-band gu-band-soft">
        <div className="gu-wrap">
          <h2>Quick links</h2>
          <div className="gu-shortcuts">
            <Link to={HOME_COURSE} className="gu-short gu-short-watch"><Play size={34} fill="currentColor" /><b>Watch</b><span>Chess cartoons</span></Link>
            <Link to={MINI_GAMES} className="gu-short gu-short-play"><Gamepad2 size={36} /><b>Play</b><span>Mini games</span></Link>
            <Link to="/play" className="gu-short gu-short-mountain"><Mountain size={36} /><b>Kids view</b><span>Crown Mountain</span></Link>
            <Link to="/book" className="gu-short gu-short-coach"><Users size={36} /><b>Live coach</b><span>1:1 classes</span></Link>
          </div>
        </div>
      </section>

      <section className="gu-band">
        <div className="gu-wrap gu-split">
          <div className="gu-card">
            <h3><Flame size={24} /> This week</h3>
            <div className="gu-week" role="list" aria-label="Days with chess this week">
              {week.map((day) => (
                <span key={day.key} role="listitem" className={`${day.active ? 'is-on' : ''} ${day.today ? 'is-today' : ''}`} aria-label={`${day.key}${day.active ? ': played' : ''}`}>
                  <i>{day.active && <Check size={16} strokeWidth={3.5} />}</i>{day.label}
                </span>
              ))}
            </div>
            <dl className="gu-stats">
              <div><dt><Star size={16} /> Stars</dt><dd>{kids.totalStars}</dd></div>
              <div><dt>Crowns</dt><dd>{kids.totalCrowns}</dd></div>
              <div><dt>Best streak</dt><dd>{streak.best}</dd></div>
            </dl>
          </div>
          <div className="gu-card">
            <h3><Brain size={24} /> Chess Basics videos</h3>
            <ul className="gu-basics">
              {basics.lectures.map((lesson) => {
                const locked = progress.lockedIds.has(lesson.id) || progress.allLocked;
                return (
                  <li key={lesson.id}>
                    <Link to={locked ? '/checkout' : playerHref(BASICS_UNIT_ID, lesson.id)}>
                      <i className={progress.done[lesson.id] ? 'is-on' : ''}>{progress.done[lesson.id] ? <Check size={15} strokeWidth={3} /> : locked ? <Lock size={14} /> : <Play size={14} fill="currentColor" />}</i>
                      <span>{lesson.title}</span>
                      <small>{locked ? 'Full course' : lesson.duration}</small>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </section>

      <section className="gu-band gu-help">
        <div className="gu-wrap gu-help-row">
          <a className="tw-btn gu-wa" href={wa('Hi! I have a question about my child\'s chess course.')} target="_blank" rel="noreferrer"><WhatsAppIcon size={22} /> Ask us on WhatsApp</a>
          <Link className="tw-btn tw-btn-ghost gu-ghost" to="/curriculum">Full course list</Link>
          <button type="button" className="tw-btn tw-btn-ghost gu-ghost" onClick={signOut}><LogOut size={20} /> Sign out</button>
        </div>
      </section>
    </SitePage>
  );
}
