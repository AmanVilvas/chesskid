// The four opening lessons on the cartoon lessons page (/home-course).
// Video ids live in src/courses/lessonVideos.js.
import { INTRO_VIDEOS, UNIT_VIDEOS } from '../courses/lessonVideos';

export const LESSONS = [
  { id: 'welcome', title: 'Welcome, Explorer', length: '1:25', youtube: INTRO_VIDEOS.welcome.id },
  { id: 'u1', title: 'The Rook', length: '1:45', youtube: UNIT_VIDEOS[1].id },
  { id: 'intro2', title: 'Who Muddled the Board?', length: '1:12', youtube: INTRO_VIDEOS.muddle.id },
  { id: 'u2', title: 'The Bishops', length: '1:48', youtube: UNIT_VIDEOS[2].id },
];

/** The three Home Course parts, described as on the lessons page. */
export const LESSON_PARTS = [
  { id: 1, title: 'Meet the pieces, then checkmate', topics: 'How every piece moves · Check and checkmate · Working as a team' },
  { id: 2, title: 'Mates, special moves and starting a game', topics: 'Simple mates · Castling · A good way to start a game' },
  { id: 3, title: 'Tactics and real games', topics: 'Forks, pins and skewers · Playing full games with a plan' },
];
