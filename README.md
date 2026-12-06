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
│   └── script.js       # Shared navigation and chessboard interactions
└── images/
    ├── qeyyub.jpg      # Profile portrait
    ├── project1.jpg    # Transistor-based logic gates
    ├── project2.jpg    # Hour of Code
    └── project3.jpg    # LEGO robotics
```

## Features

- Dark charcoal and chessboard-inspired visuals with gold and emerald accents.
- Responsive navigation, page layouts, and mobile menu.
- Animated profile card, chess-piece motifs, and reduced-motion support.
- About page chessboard: select each of six pieces to unlock a milestone, then move it using highlighted legal squares. The progress bar updates from 0% to 100%, with a visual and synthesized audio cue when a milestone unlocks.
- Project cards with the supplied project photographs and descriptions.
- Shared footer linking to [https://github.com/gayyubibishov111/gayyubibishov111.github.io](https://github.com/gayyubibishov111/gayyubibishov111.github.io).
- No email address is shown publicly.

## Run locally

No build step, dependencies, or server-side code are required. Open `index.html` in a modern browser, or serve this folder using any static-file server. For example, with Python installed:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`. The typefaces are loaded from Google Fonts; system sans-serif fallbacks are used if the fonts are unavailable.
Add-Content README.md "`nLive Website: https://gayyubibishov111.github.io"
git add README.md; git commit -m "Add live website link to README"
