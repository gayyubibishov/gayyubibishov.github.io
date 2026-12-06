# Grandmaster Engineering — Gayyub Ibishov

A chess-inspired personal portfolio for **SITE 1101**, built with plain HTML, CSS, and JavaScript. The site introduces Gayyub Ibishov, an Electrical Engineering undergraduate at ADA University, and presents his hands-on work in electronics, programming, robotics, and community education.

## Project structure

```text
.
├── index.html          # Home and introduction
├── about.html          # About, skills, education, and interactive chess profile
├── projects.html       # Selected engineering projects
├── css/
│   └── style.css       # Shared theme, layout, and responsive styles
├── js/
│   └── script.js       # Shared navigation, AI Twin chat, and chessboard interactions
└── images/
    ├── qeyyub.jpg      # Profile portrait
    ├── project1.jpg    # Transistor-based logic gates
    ├── project2.jpg    # Hour of Code
    ├── project3.jpg    # LEGO robotics
    └── avatar.jpg      # AI Twin chat profile image
```

## Features

- Dark charcoal and chessboard-inspired visuals with gold and emerald accents.
- Responsive navigation, page layouts, and mobile menu.
- Animated profile card, chess-piece motifs, reduced-motion support, and a custom glowing chess cursor with a knight follower on desktop.
- Scroll-reveal animations and a cycling typewriter subtitle on the home hero.
- Home profile and project cards use a subtle 3D tilt and mouse-following gold spotlight.
- About page: play full chess games against three bot tiers (300, 1400, and 2100 ELO), powered by chess.js with legal move history, captured pieces, move sounds, undo, board flip, and new-game controls.
- Chess milestones unlock through captures, checking the bot, and winning; a player checkmate unlocks the Grandmaster badge and gold confetti.
- Every page includes an English-only, client-side AI Twin chat that understands English and Azerbaijani prompts, with project and chess details, rotating jokes, and contact details.
- Project cards with the supplied project photographs and descriptions.
- Shared footer linking to [https://github.com/gayyubibishov111/gayyubibishov111.github.io](https://github.com/gayyubibishov111/gayyubibishov111.github.io).

## Run locally

No build step, dependencies, or server-side code are required. Open `index.html` in a modern browser, or serve this folder using any static-file server. For example, with Python installed:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`. The typefaces are loaded from Google Fonts; system sans-serif fallbacks are used if the fonts are unavailable.
Add-Content README.md "`nLive Website: https://gayyubibishov111.github.io"
git add README.md; git commit -m "Add live website link to README"
