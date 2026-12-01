// The academy's videos on YouTube. One place to add the next episode.

/** Opening episodes of The Magical Chess Forest. */
export const INTRO_VIDEOS = {
  welcome: { id: '6R6zMRTDAgg', seconds: 85 },
  muddle: { id: 'fnmlJaCPaPs', seconds: 72 },
};

/** Animated lesson for each unit that has one (1 Rook, 2 Bishop, 3 Queen, 4 King, 5 Pawn), keyed by unit id.
 * The Knight (6) has no video yet. */
export const UNIT_VIDEOS = {
  1: { id: '_tIDu9hCUKo', seconds: 105 },
  2: { id: 'WAYfiYvFqpc', seconds: 108 },
  3: { id: 'Rm6r1XaUIgQ', seconds: 127 },
  4: { id: '-J8PVORDI3g', seconds: 109 },
  5: { id: 'NecBzfJpYv4', seconds: 99 },
};

/** A parent and child talking about their live classes (a vertical Short). */
export const PARENTS_VIDEO = 'Rl5jlIPKTRo';

export const unitVideo = (unit) => UNIT_VIDEOS[Number(unit)] || null;
export const youtubeEmbed = (id, extra = '') => `https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1${extra}`;
export const youtubeThumb = (id) => `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
/** The upright thumbnail YouTube keeps for Shorts. */
export const shortThumb = (id) => `https://i.ytimg.com/vi/${id}/oardefault.jpg`;
