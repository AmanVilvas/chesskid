// The four opening lessons on the cartoon lessons page (/home-course).
//
// Adding artwork: drop files into src/assets/forest/ (welcome.jpg, u1.jpg, intro2.jpg, u2.jpg,
// hero.jpg) and they appear on the next build.
// Adding a video: set `youtube` (a video id) or `file` (for public/forest/u1.mp4 use
// '/forest/u1.mp4') below. Until then a lesson with a `unit` plays that unit's board animation.

export const LESSONS = [
  { id: 'welcome', image: 'welcome', title: 'Welcome, Explorer', length: '1:25', youtube: null, file: null, unit: null },
  { id: 'u1', image: 'u1', title: 'The Rook', length: '1:45', youtube: null, file: null, unit: 1 },
  { id: 'intro2', image: 'intro2', title: 'Who Muddled the Board?', length: null, youtube: null, file: null, unit: null },
  { id: 'u2', image: 'u2', title: 'The Bishops', length: null, youtube: null, file: null, unit: 2 },
];

/** The three Home Course parts, described as on the lessons page. */
export const LESSON_PARTS = [
  { id: 1, title: 'Meet the pieces, then checkmate', topics: 'How every piece moves · Check and checkmate · Working as a team' },
  { id: 2, title: 'Mates, special moves and starting a game', topics: 'Simple mates · Castling · A good way to start a game' },
  { id: 3, title: 'Tactics and real games', topics: 'Forks, pins and skewers · Playing full games with a plan' },
];
