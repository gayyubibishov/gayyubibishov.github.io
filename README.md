# Gayyub Ibishov — Personal Portfolio

A chess-inspired personal portfolio for **SITE 1101** at ADA University, built with plain HTML, CSS, and JavaScript. The site introduces Gayyub Ibishov, an Electrical Engineering undergraduate, and presents his hands-on work in electronics, programming, robotics, and community education.

**Live website:** https://gayyubibishov.github.io/

## Pages

- `index.html` — Home: introduction, profile photo, featured projects, CV download
- `about.html` — About: background, education, achievements, and the playable chess game
- `projects.html` — Projects: Transistor-Based Logic Gates, Hour of Code, and the EV3 Line-Following Robot, each with a photo, description, and video link

## Project structure

```
.
├── index.html                  # Home
├── about.html                  # About, achievements, interactive chess game
├── projects.html               # Projects
├── Gayyub_Ibishov_Resume.pdf   # CV
├── css/
│   └── style.css               # Theme, layout, and responsive styles
├── js/
│   └── script.js               # Navigation, animations, and chess game logic
└── images/                     # Profile photos and project photos
```

## Features

- Dark, chessboard-inspired design with gold accents and a theme toggle in the navigation bar
- Responsive layout with a mobile menu
- Gamified About page: play chess as white against three bot levels (300, 1400, and 2100 ELO), powered by chess.js, with legal-move highlighting, move history, undo, board flip, and a sound toggle
- Skill ratings on the About page unlock as you give the bot check
- Project cards with photos, descriptions, and video links
- Downloadable CV (PDF)
- Shared navigation bar and footer with a link to this repository

## Run locally

No build step or dependencies are needed. Open `index.html` in a modern browser, or serve the folder with any static-file server. For example, with Python installed:

```
python -m http.server 8000
```

Then visit `http://localhost:8000`. The typefaces are loaded from Google Fonts; system sans-serif fallbacks are used if the fonts are unavailable.

## Built with

HTML, CSS, JavaScript, and chess.js. The site was developed with the help of GitHub Copilot in VS Code.