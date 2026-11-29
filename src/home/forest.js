// Content for the Magical Chess Forest page (/home-course).
//
// Adding the real artwork: drop the files into src/assets/forest/ using these names and they
// replace the stand-in drawings on the next build:
//   hero.jpg, welcome.jpg, u1.jpg … u6.jpg, intro2.jpg
// Adding a real video: set `youtube` (a video id) or `file` (for public/forest/u1.mp4 use
// '/forest/u1.mp4') below.

export const ADVENTURES = [
  { id: 'welcome', image: 'welcome', kind: 'Intro', title: 'Welcome, Explorer', length: '1:25', youtube: null, file: null, unit: null },
  { id: 'u1', image: 'u1', kind: 'Unit 1', title: 'The Rook', length: '1:45', youtube: null, file: null, unit: 1 },
  { id: 'intro2', image: 'intro2', kind: 'Intro 2', title: 'Who Muddled the Board?', length: null, youtube: null, file: null, unit: null },
  { id: 'u2', image: 'u2', kind: 'Unit 2', title: 'The Bishops', length: null, youtube: null, file: null, unit: 2 },
  { id: 'u3', image: 'u3', kind: 'Unit 3', title: 'The Queen', length: null, youtube: null, file: null, unit: 3 },
  { id: 'u4', image: 'u4', kind: 'Unit 4', title: 'The King', length: null, youtube: null, file: null, unit: 4 },
  { id: 'u5', image: 'u5', kind: 'Unit 5', title: 'The Pawn', length: null, youtube: null, file: null, unit: 5 },
  { id: 'u6', image: 'u6', kind: 'Unit 6', title: 'The Knight', length: null, youtube: null, file: null, unit: 6 },
];

/** The forest friends, in the order they appear beside the pieces. */
export const FRIEND_IDS = ['pogo', 'fifi', 'bunny'];
