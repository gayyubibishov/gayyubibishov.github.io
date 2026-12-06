(() => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const menuToggle = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".primary-nav");

  function initCursor() {
    if (!finePointer || reducedMotion) return;

    const ring = document.createElement("div");
    const follower = document.createElement("span");
    ring.className = "custom-cursor-ring";
    follower.className = "custom-cursor-follower";
    follower.textContent = "♞";
    ring.setAttribute("aria-hidden", "true");
    follower.setAttribute("aria-hidden", "true");
    document.body.append(ring, follower);
    document.body.classList.add("has-custom-cursor");

    let pointerX = -100;
    let pointerY = -100;
    let followerX = pointerX;
    let followerY = pointerY;
    let animationFrame = 0;

    function moveFollower() {
      followerX += (pointerX - followerX) * 0.18;
      followerY += (pointerY - followerY) * 0.18;
      follower.style.transform = `translate3d(${followerX - 10}px, ${followerY - 10}px, 0)`;
      if (Math.abs(pointerX - followerX) > 0.1 || Math.abs(pointerY - followerY) > 0.1) {
        animationFrame = window.requestAnimationFrame(moveFollower);
      } else {
        animationFrame = 0;
      }
    }

    document.addEventListener("pointermove", (event) => {
      pointerX = event.clientX;
      pointerY = event.clientY;
      ring.style.transform = `translate3d(${pointerX - 14}px, ${pointerY - 14}px, 0)`;
      document.body.classList.add("cursor-ready");
      if (!animationFrame) animationFrame = window.requestAnimationFrame(moveFollower);
    });

    document.addEventListener("pointerover", (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (target && target.closest("a, button, .profile-card, .project-card, .square, .mini-project")) {
        document.body.classList.add("cursor-hover");
      }
    });
    document.addEventListener("pointerout", (event) => {
      const target = event.target instanceof Element ? event.target : null;
      const relatedTarget = event.relatedTarget instanceof Element ? event.relatedTarget : null;
      if (target && target.closest("a, button, .profile-card, .project-card, .square, .mini-project")
        && !relatedTarget?.closest("a, button, .profile-card, .project-card, .square, .mini-project")) {
        document.body.classList.remove("cursor-hover");
      }
    });
    document.addEventListener("pointerleave", () => {
      document.body.classList.remove("cursor-ready", "cursor-hover");
    });
  }

  function initCardEffects() {
    if (!finePointer || reducedMotion) return;
    document.querySelectorAll(".profile-card, .project-card").forEach((card) => {
      card.addEventListener("pointermove", (event) => {
        const bounds = card.getBoundingClientRect();
        const x = event.clientX - bounds.left;
        const y = event.clientY - bounds.top;
        const centerX = bounds.width / 2;
        const centerY = bounds.height / 2;
        card.style.setProperty("--spot-x", `${(x / bounds.width) * 100}%`);
        card.style.setProperty("--spot-y", `${(y / bounds.height) * 100}%`);
        card.style.setProperty("--tilt-x", `${((centerY - y) / centerY) * 3}deg`);
        card.style.setProperty("--tilt-y", `${((x - centerX) / centerX) * 3}deg`);
      });
      card.addEventListener("pointerleave", () => {
        card.style.setProperty("--tilt-x", "0deg");
        card.style.setProperty("--tilt-y", "0deg");
      });
    });
  }

  function initScrollReveal() {
    const revealTargets = document.querySelectorAll(
      ".home-note, .home-projects, .about-story, .profile-facts, .chess-game-section, .projects-list, .closing-note, .project-card, .mini-project"
    );
    if (!revealTargets.length || !("IntersectionObserver" in window) || reducedMotion) return;

    document.body.classList.add("reveal-ready");
    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        currentObserver.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });

    revealTargets.forEach((element, index) => {
      element.classList.add("reveal");
      if (element.matches(".project-card, .mini-project")) {
        element.classList.add("reveal-card");
        element.style.setProperty("--reveal-delay", `${(index % 3) * 90}ms`);
      }
      observer.observe(element);
    });
  }

  function initTypingEffect() {
    const target = document.querySelector(".subtitle-text");
    if (!target || reducedMotion) return;

    const phrases = [
      "Electrical Engineering @ ADA University",
      "Digital Electronics & Breadboard Builder",
      "C & Python Developer",
      "Strategic Problem Solver"
    ];
    let phraseIndex = 0;
    let characterIndex = phrases[0].length;
    let deleting = true;

    function typeNext() {
      const phrase = phrases[phraseIndex];
      characterIndex += deleting ? -1 : 1;
      target.textContent = phrase.slice(0, characterIndex);

      if (deleting && characterIndex === 0) {
        deleting = false;
        phraseIndex = (phraseIndex + 1) % phrases.length;
        window.setTimeout(typeNext, 350);
        return;
      }
      if (!deleting && characterIndex === phrases[phraseIndex].length) {
        deleting = true;
        window.setTimeout(typeNext, 1900);
        return;
      }
      window.setTimeout(typeNext, deleting ? 26 : 42);
    }

    window.setTimeout(typeNext, 2400);
  }

  if (menuToggle && nav) {
    menuToggle.addEventListener("click", () => {
      const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
      menuToggle.setAttribute("aria-expanded", String(!isOpen));
      menuToggle.setAttribute("aria-label", isOpen ? "Open navigation" : "Close navigation");
      nav.classList.toggle("is-open", !isOpen);
    });

    nav.addEventListener("click", (event) => {
      if (event.target.closest("a")) {
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Open navigation");
        nav.classList.remove("is-open");
      }
    });
  }

  document.querySelectorAll("[data-year]").forEach((element) => {
    element.textContent = String(new Date().getFullYear());
  });

  initCursor();
  initCardEffects();
  initScrollReveal();
  initTypingEffect();

  const board = document.querySelector("#chessboard");
  if (!board) return;

  const message = document.querySelector("#game-message");
  const progress = document.querySelector("#progress-bar");
  const progressFill = document.querySelector("#progress-fill");
  const progressPercent = document.querySelector("#progress-percent");
  const unlockCount = document.querySelector("#unlock-count");
  const soundToggle = document.querySelector("#sound-toggle");
  const grandmasterBadge = document.querySelector("#grandmaster-badge");
  const replayButton = document.querySelector("#replay-game");
  const confettiLayer = document.querySelector("#confetti-layer");
  const files = "abcdefgh";
  const pieceSymbols = {
    pawn: "♙",
    knight: "♘",
    bishop: "♗",
    rook: "♖",
    queen: "♕",
    king: "♔"
  };
  const pieceNames = {
    pawn: "Pawn",
    knight: "Knight",
    bishop: "Bishop",
    rook: "Rook",
    queen: "Queen",
    king: "King"
  };
  const pieces = [
    { type: "rook", milestone: "rook", row: 7, col: 0 },
    { type: "knight", milestone: "knight", row: 7, col: 1 },
    { type: "bishop", milestone: "bishop", row: 7, col: 2 },
    { type: "queen", milestone: "queen", row: 7, col: 3 },
    { type: "king", milestone: "king", row: 7, col: 4 },
    { type: "pawn", milestone: "pawn", row: 6, col: 4 }
  ];
  const initialPositions = pieces.map(({ row, col }) => ({ row, col }));
  let selectedPiece = null;
  let completed = false;
  let soundEnabled = true;
  let audioContext = null;
  let celebrationTimer = 0;
  const unlocked = new Set();
  const squares = new Map();

  function squareKey(row, col) {
    return `${row},${col}`;
  }

  function pieceAt(row, col) {
    return pieces.find((piece) => piece.row === row && piece.col === col);
  }

  function renderBoard() {
    board.replaceChildren();
    squares.clear();

    for (let row = 0; row < 8; row += 1) {
      for (let col = 0; col < 8; col += 1) {
        const square = document.createElement("button");
        const piece = pieceAt(row, col);
        const notation = `${files[col]}${8 - row}`;
        square.type = "button";
        square.className = `square ${(row + col) % 2 === 0 ? "light" : "dark"}`;
        square.dataset.row = String(row);
        square.dataset.col = String(col);
        square.setAttribute("aria-label", piece ? `${pieceNames[piece.type]} on ${notation}` : `Empty square ${notation}`);

        if (piece) {
          const glyph = document.createElement("span");
          glyph.className = "piece-glyph";
          glyph.textContent = pieceSymbols[piece.type];
          glyph.setAttribute("aria-hidden", "true");
          square.append(glyph);
        }

        board.append(square);
        squares.set(squareKey(row, col), square);
      }
    }

    updateHighlights();
  }

  function isInside(row, col) {
    return row >= 0 && row < 8 && col >= 0 && col < 8;
  }

  function isPathClear(piece, targetRow, targetCol) {
    const rowStep = Math.sign(targetRow - piece.row);
    const colStep = Math.sign(targetCol - piece.col);
    let row = piece.row + rowStep;
    let col = piece.col + colStep;

    while (row !== targetRow || col !== targetCol) {
      if (pieceAt(row, col)) return false;
      row += rowStep;
      col += colStep;
    }
    return true;
  }

  function canMove(piece, targetRow, targetCol) {
    const rowDelta = targetRow - piece.row;
    const colDelta = targetCol - piece.col;
    const absRow = Math.abs(rowDelta);
    const absCol = Math.abs(colDelta);

    if (!isInside(targetRow, targetCol) || pieceAt(targetRow, targetCol)) return false;

    switch (piece.type) {
      case "pawn":
        if (colDelta !== 0 || rowDelta >= 0) return false;
        if (rowDelta === -1) return true;
        return piece.row === 6 && rowDelta === -2 && !pieceAt(piece.row - 1, piece.col);
      case "knight":
        return (absRow === 2 && absCol === 1) || (absRow === 1 && absCol === 2);
      case "bishop":
        return absRow === absCol && isPathClear(piece, targetRow, targetCol);
      case "rook":
        return (rowDelta === 0 || colDelta === 0) && isPathClear(piece, targetRow, targetCol);
      case "queen":
        return (rowDelta === 0 || colDelta === 0 || absRow === absCol) && isPathClear(piece, targetRow, targetCol);
      case "king":
        return Math.max(absRow, absCol) === 1;
      default:
        return false;
    }
  }

  function legalTargets(piece) {
    const targets = [];
    for (let row = 0; row < 8; row += 1) {
      for (let col = 0; col < 8; col += 1) {
        if (canMove(piece, row, col)) targets.push(squareKey(row, col));
      }
    }
    return targets;
  }

  function updateHighlights() {
    board.querySelectorAll(".square").forEach((square) => {
      square.classList.remove("selected", "legal-target");
      const row = Number(square.dataset.row);
      const col = Number(square.dataset.col);
      if (selectedPiece && selectedPiece.row === row && selectedPiece.col === col) {
        square.classList.add("selected");
      }
    });

    if (selectedPiece) {
      legalTargets(selectedPiece).forEach((key) => squares.get(key).classList.add("legal-target"));
    }
  }

  function playSound(type) {
    if (!soundEnabled) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;

    if (!audioContext) audioContext = new AudioContext();
    const context = audioContext;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const isUnlock = type === "unlock";
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(isUnlock ? 660 : 430, context.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(isUnlock ? 990 : 540, context.currentTime + (isUnlock ? 0.12 : 0.08));
    gain.gain.setValueAtTime(isUnlock ? 0.07 : 0.035, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + (isUnlock ? 0.2 : 0.13));
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + (isUnlock ? 0.2 : 0.13));
  }

  function celebrateCompletion() {
    if (completed) return;
    completed = true;
    grandmasterBadge.hidden = false;
    message.textContent = "Grandmaster rank unlocked! Every profile milestone is revealed.";
    if (confettiLayer) {
      confettiLayer.replaceChildren();
      for (let index = 0; index < 48; index += 1) {
        const particle = document.createElement("span");
        particle.className = "confetti-particle";
        particle.style.setProperty("--particle-size", `${4 + Math.random() * 5}px`);
        particle.style.setProperty("--particle-x", `${Math.round((Math.random() - 0.5) * 380)}px`);
        particle.style.setProperty("--particle-y", `${Math.round((Math.random() - 0.55) * 290)}px`);
        particle.style.setProperty("--particle-rotation", `${Math.round(Math.random() * 720 - 360)}deg`);
        particle.style.setProperty("--particle-delay", `${Math.random() * 160}ms`);
        confettiLayer.append(particle);
      }
      window.clearTimeout(celebrationTimer);
      celebrationTimer = window.setTimeout(() => confettiLayer.replaceChildren(), 2200);
    }
  }

  function resetGame() {
    pieces.forEach((piece, index) => {
      piece.row = initialPositions[index].row;
      piece.col = initialPositions[index].col;
    });
    selectedPiece = null;
    completed = false;
    unlocked.clear();
    grandmasterBadge.hidden = true;
    document.querySelectorAll(".milestone-card").forEach((card) => {
      card.hidden = true;
      card.classList.remove("is-unlocked");
      const lock = card.querySelector(".milestone-lock");
      if (lock) {
        lock.textContent = "◇";
        lock.setAttribute("aria-label", "Locked");
      }
    });
    document.querySelector("#milestone-empty").hidden = false;
    progress.setAttribute("aria-valuenow", "0");
    progressFill.style.width = "0%";
    progressPercent.textContent = "0%";
    unlockCount.textContent = "00 / 06";
    if (confettiLayer) {
      window.clearTimeout(celebrationTimer);
      celebrationTimer = 0;
      confettiLayer.replaceChildren();
    }
    message.textContent = "Choose a piece to make your first move.";
    renderBoard();
  }

  function unlockMilestone(piece) {
    if (unlocked.has(piece.milestone)) return false;

    unlocked.add(piece.milestone);
    const card = document.querySelector(`[data-milestone="${piece.milestone}"]`);
    if (card) {
      card.hidden = false;
      card.classList.add("is-unlocked");
      const lock = card.querySelector(".milestone-lock");
      if (lock) {
        lock.textContent = "✓";
        lock.setAttribute("aria-label", "Unlocked");
      }
    }
    const emptyState = document.querySelector("#milestone-empty");
    if (emptyState) emptyState.hidden = true;

    const count = unlocked.size;
    const percentage = Math.round((count / pieces.length) * 100);
    progress.setAttribute("aria-valuenow", String(count));
    progressFill.style.width = `${percentage}%`;
    progressPercent.textContent = `${percentage}%`;
    unlockCount.textContent = `${String(count).padStart(2, "0")} / 06`;
    playSound("unlock");
    if (count === pieces.length) celebrateCompletion();
    return true;
  }

  if (soundToggle) {
    soundToggle.addEventListener("click", () => {
      soundEnabled = !soundEnabled;
      soundToggle.setAttribute("aria-pressed", String(soundEnabled));
      soundToggle.setAttribute("aria-label", soundEnabled ? "Mute sound effects" : "Unmute sound effects");
      soundToggle.textContent = soundEnabled ? "SOUND ON" : "SOUND OFF";
    });
  }
  if (replayButton) replayButton.addEventListener("click", resetGame);

  board.addEventListener("click", (event) => {
    const square = event.target.closest(".square");
    if (!square) return;

    const row = Number(square.dataset.row);
    const col = Number(square.dataset.col);
    const piece = pieceAt(row, col);

    if (piece) {
      selectedPiece = piece;
      const wasNew = unlockMilestone(piece);
      message.textContent = completed
        ? "Grandmaster rank unlocked! Every profile milestone is revealed."
        : wasNew
          ? `${pieceNames[piece.type]} milestone unlocked. Choose a highlighted square to move.`
          : `${pieceNames[piece.type]} selected. Choose a highlighted square to move.`;
      updateHighlights();
      return;
    }

    if (!selectedPiece) {
      message.textContent = "Choose one of the pieces to unlock its profile milestone.";
      return;
    }

    if (!canMove(selectedPiece, row, col)) {
      message.textContent = "That square isn’t a legal move for this piece. Try a highlighted square.";
      return;
    }

    const pieceName = pieceNames[selectedPiece.type];
    selectedPiece.row = row;
    selectedPiece.col = col;
    selectedPiece = null;
    playSound("move");
    renderBoard();
    message.textContent = unlocked.size === pieces.length
      ? "Profile complete—every milestone is unlocked. Well played."
      : `${pieceName} moved to ${files[col]}${8 - row}. Pick another piece to keep exploring.`;
  });

  renderBoard();
})();
