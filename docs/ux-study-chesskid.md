# How ChessKid makes chess feel easy, and what we changed

A study of chesskid.com's public pages (home, Learn, Lessons, Puzzles, Play, site menu), compared with our site on the same measurements. The aim is to copy their *principles*, not their look: their brand, art and characters stay theirs, and ours stay ours.

## Why theirs feels easy

### 1. The menu says what you can do, not what things are called
ChessKid's site menu is grouped by verb: **Play** (bots, live games, slow games), **Puzzles** (puzzles, puzzle duel, vision, workouts), **Learn** (lessons, videos, articles, terms), then resources and "about". A child or parent never has to know a product name to find something.

Ours used product names: *Cartoon lessons, Little Wins, Thinking Lab, Mini Games*. A new parent can't tell from "Little Wins" or "Thinking Lab" what they'll get. And the same thing had four labels: "Cartoon lessons", "Animated Chess Lessons", "Watch the lessons", "First 5 lessons".

### 2. Two big verbs above the fold, then one tile per activity
Home page hero: a headline and **two** buttons, "Play Now" and "Learn Chess" (56px tall, 270px wide, same orange). Below that, four big illustrated tiles (Play Kids, Play Bots, Watch Lessons, Puzzles). Each tile has one picture, one title, one line of text, and goes to one place.

Our hero had two dense product cards, each with an eyebrow, title, paragraph, two price pills and a button, plus 34 links on the page. The first thing a visitor saw was a choice between two products, not something to do.

### 3. Zero clicks to the board
`/puzzles` and `/play` open **on a board**, already set up. A mascot says "Your Move". The options (vs kid, vs bot) sit beside the board as cards with one coloured button each. You are playing before you have decided anything.

Our `/mini-games` opened on a dark hero banner, then a "Choose a game" list. The board was two screens and one decision away. `/play` (Crown Mountain) is behind a grown-up sign-in wall.

### 4. One next step
The Lessons page shows a level path (Pawn → Knight → … → SuperKing, ranks named after pieces) and one card: "Your First Lesson: Meet the Rook!", with a single **Start Lesson** button. You always know the next thing.

### 5. One visual system everywhere
One rounded typeface (ChessSansRounded) on every heading and paragraph. One accent colour (orange) for every primary action, on a green world. 20px rounded cards everywhere. Body text 16px with 1.6 line height. The same cast of coaches appears on every page.

We load four typefaces (Plus Jakarta Sans, Outfit, Instrument Serif, plus a system fallback) across several stylesheets (`academy.css`, `pages.css`, `rebuild.css`, `preview.css`, …). We have three casts: Pogo, Fifi and Bunny in the cartoons; Pip, Rocco, Bea, Kit, Queenie and King Kip in the games; and the Crown Mountain crew.

### 6. Trust is shown, not explained
Big numbers (14M+ kids, 113M+ games), "Safe and Positive", "Classroom Approved", quotes from named coaches and parents, all *after* the play tiles. Parents get reassurance, but kids get the first screen.

## What we changed (this round)

| Principle | Change | Files |
|---|---|---|
| Menu = verbs | Top menu is now **Play · Learn · Live classes · Thinking Lab · About**. Phone menu is grouped **Play / Learn / Grown-ups**, and its highlighted button is "Play a game now". | `src/home/site.jsx` |
| Two verbs up top | Home hero now has two large buttons: **Play a game now** and **Watch the first cartoon**, plus "Free to try. No sign-up, no chess experience needed." | `src/home/AcademyHome.jsx` |
| One tile per activity | New "Jump straight into a game" row: four tiles (Cookie Feast, Kit's Great Race, Pip's Big March, King Kip's Walk), each one tap from a board. | `src/home/AcademyHome.jsx`, `src/home/rebuild.css` |
| Fewer choices per card | The two course cards moved below the play row under "Two ways to learn". Each card has one price pill instead of two; full prices are in the comparison table. | `src/home/AcademyHome.jsx` |
| Zero clicks to the board | `/mini-games` now opens straight onto the first game. "All games" scrolls to the shelf. | `src/home/MiniGamesPage.jsx` |
| One next step | The win dialog offers **Play again** and **Next game**, which opens the next game, instead of returning to a list. | `src/home/MiniGamesPage.jsx` |
| Play before sign-up | **Guest mode for Crown Mountain.** `/play` no longer asks a grown-up to sign in. Guests get the two free days (`PREVIEW_UNITS`), stars are kept on the device, and a banner offers "Grown-ups: save progress". That button goes through the grown-up check to sign-up and returns to `/play`. Paid days stay locked, and no account API is called for guests. | `src/kids/KidsShell.jsx`, `src/kids/KidsWorldPage.jsx` |

## Recommended next steps (not done yet, need a decision)

1. **One typeface, one accent.** Pick one rounded, friendly typeface for everything, and use one colour (our gold) for every "do this" button. Then merge `academy.css`, `pages.css` and `rebuild.css` into one set of tokens.
2. **One cast.** Decide whether the cartoon friends (Pogo, Fifi, Bunny) or the piece crew (Pip, Rocco, Bea, Kit, Queenie, King Kip) is *the* cast, and have that cast give instructions on boards ("Your move!") the way ChessKid's mascot does.
3. **A visible path.** Show the 30-lesson course as a path of levels with "Your next lesson" and one Start button. Do this on the Learn page, and for signed-in families on the home page too.
4. **Regional fit.** Keep what ChessKid can't do for our families: ₹ pricing, the WhatsApp help button, and coaches who share the child's languages. A Tamil/Hindi option for the cartoon voice-over and the board instructions would be a clear advantage for 4–6-year-olds who don't read English yet.
5. **Audio-first instructions for non-readers.** ChessKid's audience can read; ours (4–6) mostly can't. Read every board instruction aloud by default. Crown Mountain already has a voice toggle we can reuse.
