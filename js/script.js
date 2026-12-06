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
        const target = event.target instanceof Element ? event.target : null;
        if (target && target.closest(".logic-lab")) {
          card.style.setProperty("--tilt-x", "0deg");
          card.style.setProperty("--tilt-y", "0deg");
          return;
        }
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

  function initLogicLab() {
    const lab = document.querySelector("[data-logic-lab]");
    if (!lab) return;

    const inputAButton = lab.querySelector('[data-input="A"]');
    const inputBButton = lab.querySelector('[data-input="B"]');
    const gateButtons = [...lab.querySelectorAll("[data-gate]")];
    const output = lab.querySelector(".logic-output");
    const outputValue = lab.querySelector(".logic-output-value");
    const gateSymbol = lab.querySelector(".logic-gate-symbol");
    const gateCaption = lab.querySelector(".logic-gate-caption");
    const challengeCount = lab.querySelector(".logic-challenge-count");
    const challengePrompt = lab.querySelector(".logic-challenge-prompt");
    const challengeFeedback = lab.querySelector(".logic-challenge-feedback");
    const verifiedBadge = lab.querySelector(".logic-verified-badge");
    const wireA = lab.querySelector(".logic-wire-a");
    const wireB = lab.querySelector(".logic-wire-b");
    const wireOutput = lab.querySelector(".logic-wire-output");

    if (!inputAButton || !inputBButton || !gateButtons.length || !output || !outputValue
      || !gateSymbol || !gateCaption || !challengeCount || !challengePrompt
      || !challengeFeedback || !verifiedBadge || !wireA || !wireB || !wireOutput) return;

    const gates = {
      AND: { symbol: "A ∧ B", evaluate: (a, b) => a && b },
      OR: { symbol: "A ∨ B", evaluate: (a, b) => a || b },
      XOR: { symbol: "A ⊕ B", evaluate: (a, b) => a !== b },
      NAND: { symbol: "¬(A∧B)", evaluate: (a, b) => !(a && b) },
      NOT: { symbol: "¬A", evaluate: (a) => !a }
    };
    const challenges = [
      { gate: "AND", a: 1, b: 1, result: 1, prompt: "Challenge 1: Use AND to light the LED only when both inputs are 1." },
      { gate: "XOR", a: 1, b: 0, result: 1, prompt: "Challenge 2: Use XOR to light the LED when inputs differ (A=1, B=0)." },
      { gate: "NAND", a: 1, b: 1, result: 0, prompt: "Challenge 3: Use NAND to keep the LED off when A=1 and B=1." }
    ];
    let inputA = 0;
    let inputB = 0;
    let selectedGate = "AND";
    let challengeIndex = 0;
    let pulseTimeout = 0;

    function renderInput(button, name, value, disabled) {
      button.disabled = disabled;
      button.classList.toggle("is-on", value === 1);
      button.classList.toggle("is-disabled", disabled);
      button.setAttribute("aria-pressed", String(value === 1));
      button.setAttribute("aria-label", `Input ${name}: ${value}${disabled ? ", disabled for NOT gate" : ""}`);
      button.querySelector(".logic-switch-readout").textContent = String(value);
    }

    function renderLab() {
      const gate = gates[selectedGate];
      const result = Number(gate.evaluate(Boolean(inputA), Boolean(inputB)));
      const solved = challenges[challengeIndex];

      renderInput(inputAButton, "A", inputA, false);
      renderInput(inputBButton, "B", inputB, selectedGate === "NOT");
      gateButtons.forEach((button) => {
        button.setAttribute("aria-pressed", String(button.dataset.gate === selectedGate));
      });
      gateSymbol.textContent = gate.symbol;
      gateCaption.textContent = `${selectedGate} GATE`;
      output.classList.toggle("is-on", result === 1);
      output.setAttribute("aria-label", `Output ${result}`);
      outputValue.textContent = String(result);
      wireA.classList.toggle("is-live", inputA === 1);
      wireB.classList.toggle("is-live", selectedGate !== "NOT" && inputB === 1);
      wireOutput.classList.toggle("is-live", result === 1);

      if (solved && selectedGate === solved.gate && inputA === solved.a
        && inputB === solved.b && result === solved.result) {
        challengeIndex += 1;
        clearTimeout(pulseTimeout);
        output.classList.remove("is-verified");
        void output.offsetWidth;
        output.classList.add("is-verified");
        pulseTimeout = window.setTimeout(() => output.classList.remove("is-verified"), 1400);
        verifiedBadge.hidden = false;
        verifiedBadge.textContent = `Circuit Verified! (${challengeIndex}/3)`;
        challengeFeedback.textContent = challengeIndex === challenges.length
          ? "Lab complete. All three circuits are verified."
          : "Correct. The next circuit challenge is unlocked.";
      }

      challengeCount.textContent = `${challengeIndex} / ${challenges.length}`;
      challengePrompt.textContent = challenges[challengeIndex]?.prompt ?? "All challenges complete. Keep experimenting with the gates.";
      if (challengeIndex === 0) challengeFeedback.textContent = "Set the gate and inputs to verify the circuit.";
    }

    inputAButton.addEventListener("click", () => {
      inputA = 1 - inputA;
      renderLab();
    });
    inputBButton.addEventListener("click", () => {
      inputB = 1 - inputB;
      renderLab();
    });
    gateButtons.forEach((button) => {
      button.addEventListener("click", () => {
        if (!gates[button.dataset.gate]) return;
        selectedGate = button.dataset.gate;
        renderLab();
      });
    });
    renderLab();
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
  initLogicLab();

  const board = document.querySelector("#chessboard");
  if (!board) return;

  const message = document.querySelector("#game-message");
  const game = typeof window.Chess === "function" ? new window.Chess() : null;
  const rankLabels = document.querySelector("#rank-labels");
  const fileLabels = document.querySelector("#file-labels");
  const historyList = document.querySelector("#move-history");
  const moveCount = document.querySelector("#move-count");
  const progress = document.querySelector("#progress-bar");
  const progressFill = document.querySelector("#progress-fill");
  const progressPercent = document.querySelector("#progress-percent");
  const unlockCount = document.querySelector("#unlock-count");
  const emptyState = document.querySelector("#milestone-empty");
  const confettiLayer = document.querySelector("#confetti-layer");
  const botThinking = document.querySelector("#bot-thinking");
  const turnIndicator = document.querySelector("#turn-indicator");
  const soundToggle = document.querySelector("#sound-toggle");
  const capturedPlayer = document.querySelector("#player-captured");
  const capturedBot = document.querySelector("#bot-captured");
  const playerAdvantage = document.querySelector("#player-advantage");
  const botAdvantage = document.querySelector("#bot-advantage");
  const undoButton = document.querySelector("#undo-move");
  const newGameButton = document.querySelector("#new-game");
  const flipButton = document.querySelector("#flip-board");
  const botName = document.querySelector("#bot-name");
  const botDescription = document.querySelector("#bot-description");
  const botRating = document.querySelector("#bot-rating");
  const botBarRating = document.querySelector("#bot-bar-rating");
  const grandmasterBadge = document.querySelector("#grandmaster-badge");
  const files = "abcdefgh";
  const glyphs = {
    w: { k: "♔", q: "♕", r: "♖", b: "♗", n: "♘", p: "♙" },
    b: { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" }
  };
  const pieceNames = { k: "King", q: "Queen", r: "Rook", b: "Bishop", n: "Knight", p: "Pawn" };
  const pieceValues = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
  const milestones = {
    pawn: "pawn",
    knight: "knight",
    bishop: "bishop",
    rook: "rook",
    queen: "queen",
    king: "king"
  };
  const difficultySettings = {
    easy: { name: "Beginner Bot", rating: "300", description: "Mostly random legal moves, with occasional blunders." },
    medium: { name: "Club Player Bot", rating: "1400", description: "A thoughtful club-level challenge with basic tactics." },
    difficult: { name: "Master Bot", rating: "2100", description: "A deeper search, sharper tactics, and book openings." }
  };
  const openingBook = [
    ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5"],
    ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6"],
    ["d4", "d5", "c4", "e6", "Nc3", "Nf6", "Bg5", "Be7"],
    ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4", "Nf6", "O-O", "Be7"]
  ];
  const unlockedMilestones = new Set();
  let selectedSquare = null;
  let lastMove = null;
  let difficulty = "medium";
  let flipped = false;
  let soundEnabled = true;
  let isThinking = false;
  let captureCount = 0;
  let audioContext = null;
  let botTimer = 0;
  let confettiTimer = 0;

  if (!game) {
    message.textContent = "The chess rules engine did not load. Check your connection and reload to play.";
    document.querySelectorAll(".difficulty-button, .game-control-button").forEach((button) => {
      button.disabled = true;
    });
    return;
  }

  function currentHistory() {
    return game.history({ verbose: true });
  }

  function renderCoordinates() {
    const ranks = flipped ? [1, 2, 3, 4, 5, 6, 7, 8] : [8, 7, 6, 5, 4, 3, 2, 1];
    const fileOrder = flipped ? [...files].reverse() : [...files];
    rankLabels.replaceChildren(...ranks.map((rank) => {
      const label = document.createElement("span");
      label.textContent = String(rank);
      return label;
    }));
    fileLabels.replaceChildren(...fileOrder.map((file) => {
      const label = document.createElement("span");
      label.textContent = file;
      return label;
    }));
  }

  function legalMovesFrom(square) {
    return game.moves({ square, verbose: true });
  }

  function renderBoard() {
    board.replaceChildren();
    const position = game.board();
    const selectedMoves = selectedSquare ? legalMovesFrom(selectedSquare) : [];
    const ranks = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
    const columns = flipped ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
    const checkedColor = game.in_check() ? game.turn() : null;

    ranks.forEach((row) => {
      columns.forEach((col) => {
        const squareName = `${files[col]}${8 - row}`;
        const piece = position[row][col];
        const square = document.createElement("button");
        const legalMove = selectedMoves.find((move) => move.to === squareName);
        const isLastMove = lastMove && (lastMove.from === squareName || lastMove.to === squareName);
        square.type = "button";
        square.className = `square ${(row + col) % 2 === 0 ? "light" : "dark"}`;
        square.dataset.square = squareName;
        square.setAttribute("aria-label", piece
          ? `${piece.color === "w" ? "White" : "Black"} ${pieceNames[piece.type]} on ${squareName}`
          : `Empty square ${squareName}`);

        if (piece && piece.color === "w" && game.turn() === "w" && !game.game_over()) {
          square.setAttribute("aria-label", `${square.getAttribute("aria-label")}. Select to show legal moves.`);
        }
        if (selectedSquare === squareName) square.classList.add("selected");
        if (legalMove) {
          square.classList.add("legal-target");
          if (legalMove.captured || legalMove.flags.includes("e")) square.classList.add("capture-target");
        }
        if (isLastMove) square.classList.add("last-move");
        if (piece && piece.type === "k" && piece.color === checkedColor) square.classList.add("in-check");
        square.disabled = isThinking || game.turn() !== "w" || game.game_over();

        if (piece) {
          const glyph = document.createElement("span");
          glyph.className = piece.color === "b" ? "piece-glyph black-piece" : "piece-glyph";
          glyph.textContent = glyphs[piece.color][piece.type];
          glyph.setAttribute("aria-hidden", "true");
          square.append(glyph);
        }
        board.append(square);
      });
    });

    renderCoordinates();
  }

  function renderMoveHistory() {
    const history = currentHistory();
    historyList.replaceChildren();
    const fullMoves = Math.ceil(history.length / 2);
    moveCount.textContent = `${fullMoves} ${fullMoves === 1 ? "MOVE" : "MOVES"}`;
    if (!history.length) {
      const empty = document.createElement("li");
      empty.className = "history-empty";
      empty.textContent = "Moves will appear here.";
      historyList.append(empty);
      return;
    }

    for (let index = 0; index < history.length; index += 2) {
      const row = document.createElement("li");
      const number = document.createElement("span");
      const whiteMove = document.createElement("span");
      const blackMove = document.createElement("span");
      number.className = "history-number";
      number.textContent = `${Math.floor(index / 2) + 1}.`;
      whiteMove.textContent = history[index].san;
      if (index + 1 < history.length) blackMove.textContent = history[index + 1].san;
      if (index + 2 >= history.length) row.classList.add("is-latest");
      row.append(number, whiteMove, blackMove);
      historyList.append(row);
    }
    historyList.scrollTop = historyList.scrollHeight;
  }

  function renderCapturedPieces() {
    const history = currentHistory();
    const whiteCaptured = history.filter((move) => move.color === "w" && move.captured);
    const blackCaptured = history.filter((move) => move.color === "b" && move.captured);
    capturedPlayer.textContent = whiteCaptured.map((move) => glyphs.b[move.captured]).join("");
    capturedBot.textContent = blackCaptured.map((move) => glyphs.w[move.captured]).join("");
    capturedPlayer.setAttribute("aria-label", `Your captured pieces: ${whiteCaptured.length}`);
    capturedBot.setAttribute("aria-label", `Bot captured pieces: ${blackCaptured.length}`);

    const whiteAdvantage = whiteCaptured.reduce((sum, move) => sum + pieceValues[move.captured], 0)
      - blackCaptured.reduce((sum, move) => sum + pieceValues[move.captured], 0);
    const blackAdvantage = -whiteAdvantage;
    playerAdvantage.hidden = whiteAdvantage < 100;
    botAdvantage.hidden = blackAdvantage < 100;
    if (whiteAdvantage > 0) playerAdvantage.textContent = `+${Math.floor(whiteAdvantage / 100)}`;
    if (blackAdvantage > 0) botAdvantage.textContent = `+${Math.floor(blackAdvantage / 100)}`;
  }

  function updateProgress() {
    const count = unlockedMilestones.size;
    const percent = Math.round((count / 6) * 100);
    progress.setAttribute("aria-valuenow", String(count));
    progressFill.style.width = `${percent}%`;
    progressPercent.textContent = `${percent}%`;
    unlockCount.textContent = `${String(count).padStart(2, "0")} / 06`;
    emptyState.hidden = count > 0;
  }

  function launchConfetti(count) {
    if (reducedMotion) return;
    confettiLayer.replaceChildren();
    for (let index = 0; index < count; index += 1) {
      const particle = document.createElement("span");
      particle.className = "confetti-particle";
      particle.style.setProperty("--particle-size", `${4 + Math.random() * 5}px`);
      particle.style.setProperty("--particle-x", `${Math.round((Math.random() - 0.5) * 400)}px`);
      particle.style.setProperty("--particle-y", `${Math.round((Math.random() - 0.55) * 320)}px`);
      particle.style.setProperty("--particle-rotation", `${Math.round(Math.random() * 720 - 360)}deg`);
      particle.style.setProperty("--particle-delay", `${Math.random() * 160}ms`);
      confettiLayer.append(particle);
    }
    window.clearTimeout(confettiTimer);
    confettiTimer = window.setTimeout(() => confettiLayer.replaceChildren(), 2200);
  }

  function unlockMilestone(key, withEffects = true) {
    if (unlockedMilestones.has(key)) return;
    unlockedMilestones.add(key);
    const card = document.querySelector(`[data-milestone="${key}"]`);
    if (card) {
      card.hidden = false;
      card.classList.add("is-unlocked");
      const lock = card.querySelector(".milestone-lock");
      lock.textContent = "✓";
      lock.setAttribute("aria-label", "Unlocked");
    }
    updateProgress();
    if (withEffects) {
      launchConfetti(18);
      playSound("unlock");
    }
  }

  function unlockAllMilestones() {
    Object.keys(milestones).forEach((key) => unlockMilestone(key, false));
  }

  function playSound(type) {
    if (!soundEnabled) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    if (!audioContext) audioContext = new AudioContext();

    const context = audioContext;
    const notes = {
      move: [430, 520],
      capture: [310, 620],
      check: [640, 860],
      gameover: [760, 580, 420],
      unlock: [660, 990]
    }[type];
    notes.forEach((frequency, index) => {
      const start = context.currentTime + index * 0.085;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = type === "capture" ? "triangle" : "sine";
      oscillator.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(type === "move" ? 0.025 : 0.045, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.12);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(start);
      oscillator.stop(start + 0.12);
    });
  }

  function evaluatePosition() {
    if (game.in_checkmate()) return game.turn() === "w" ? -100000 : 100000;
    if (game.in_draw()) return 0;

    const position = game.board();
    let score = 0;
    let nonPawnMaterial = 0;
    position.flat().forEach((piece) => {
      if (piece && piece.type !== "p" && piece.type !== "k") nonPawnMaterial += pieceValues[piece.type];
    });
    position.forEach((rank, row) => {
      rank.forEach((piece, col) => {
        if (!piece) return;
        const center = Math.max(0, 7 - Math.abs(3.5 - row) - Math.abs(3.5 - col));
        const advancement = piece.color === "w" ? 6 - row : row - 1;
        let positional = 0;
        if (piece.type === "p") positional = center * 3 + advancement * 5;
        if (piece.type === "n") positional = center * 10;
        if (piece.type === "b") positional = center * 5;
        if (piece.type === "r") positional = advancement * 2;
        if (piece.type === "q") positional = center * 2;
        if (piece.type === "k") positional = nonPawnMaterial < 2600 ? center * 10 : -center * 8;
        const value = pieceValues[piece.type] + positional;
        score += piece.color === "w" ? value : -value;
      });
    });
    return score;
  }

  function orderMoves(moves) {
    return moves.sort((a, b) => moveOrder(b) - moveOrder(a));
  }

  function moveOrder(move) {
    if (move.captured) return pieceValues[move.captured] * 10 - pieceValues[move.piece];
    if (move.promotion) return pieceValues[move.promotion] + 800;
    return 0;
  }

  function minimax(depth, alpha, beta) {
    if (depth === 0 || game.game_over()) return evaluatePosition();
    const moves = orderMoves(game.moves({ verbose: true }));
    const isWhite = game.turn() === "w";
    let best = isWhite ? -Infinity : Infinity;
    for (const move of moves) {
      game.move({ from: move.from, to: move.to, promotion: move.promotion || "q" });
      const score = minimax(depth - 1, alpha, beta);
      game.undo();
      if (isWhite) {
        best = Math.max(best, score);
        alpha = Math.max(alpha, best);
      } else {
        best = Math.min(best, score);
        beta = Math.min(beta, best);
      }
      if (beta <= alpha) break;
    }
    return best;
  }

  function easyBotMove(moves) {
    if (Math.random() >= 0.2) return moves[Math.floor(Math.random() * moves.length)];
    const safeMoves = [];
    moves.forEach((move) => {
      game.move({ from: move.from, to: move.to, promotion: move.promotion || "q" });
      const whiteReplies = game.moves({ verbose: true });
      const allowsMate = whiteReplies.some((reply) => {
        game.move({ from: reply.from, to: reply.to, promotion: reply.promotion || "q" });
        const isMate = game.in_checkmate();
        game.undo();
        return isMate;
      });
      game.undo();
      if (!allowsMate) safeMoves.push(move);
    });
    const pool = safeMoves.length ? safeMoves : moves;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function bookMove(moves) {
    const history = game.history();
    const candidates = openingBook
      .filter((line) => history.length < line.length && history.every((san, index) => san === line[index]))
      .map((line) => line[history.length]);
    const available = moves.filter((move) => candidates.includes(move.san));
    return available.length ? available[Math.floor(Math.random() * available.length)] : null;
  }

  function chooseBotMove() {
    const moves = game.moves({ verbose: true });
    if (!moves.length) return null;
    if (difficulty === "easy") return easyBotMove(moves);
    if (difficulty === "difficult") {
      const opening = bookMove(moves);
      if (opening) return opening;
    }

    const depth = difficulty === "medium" ? 2 : 3;
    let bestScore = Infinity;
    let beta = Infinity;
    let bestMoves = [];
    orderMoves(moves).forEach((move) => {
      game.move({ from: move.from, to: move.to, promotion: move.promotion || "q" });
      const score = minimax(depth - 1, -Infinity, beta);
      game.undo();
      if (score < bestScore) {
        bestScore = score;
        bestMoves = [move];
      } else if (score === bestScore) {
        bestMoves.push(move);
      }
      beta = Math.min(beta, bestScore);
    });
    return bestMoves[Math.floor(Math.random() * bestMoves.length)];
  }

  function updatePlayerMilestones(move) {
    if (move.captured) {
      captureCount += 1;
      unlockMilestone("bishop");
      if (captureCount >= 2) unlockMilestone("rook");
      if (captureCount >= 4) unlockMilestone("queen");
    }
    if (game.in_check() && game.turn() === "b") unlockMilestone("knight");
  }

  function updateStatus() {
    if (game.in_checkmate()) {
      const playerWon = game.turn() === "b";
      message.textContent = playerWon ? "Checkmate! You win—Grandmaster Rank unlocked." : "Checkmate. Gayyub Bot wins this game.";
      if (playerWon) {
        unlockAllMilestones();
        grandmasterBadge.hidden = false;
        launchConfetti(56);
      }
      playSound("gameover");
      return true;
    }
    if (game.in_stalemate()) {
      message.textContent = "Draw by stalemate.";
      playSound("gameover");
      return true;
    }
    if (game.in_threefold_repetition()) {
      message.textContent = "Draw by threefold repetition.";
      playSound("gameover");
      return true;
    }
    if (game.in_draw()) {
      message.textContent = "The game is drawn.";
      playSound("gameover");
      return true;
    }
    if (game.in_check()) {
      message.textContent = game.turn() === "b" ? "Check—Gayyub Bot is in check." : "Check—your king is under attack.";
      playSound("check");
      return false;
    }
    return false;
  }

  function updateTurnIndicator() {
    if (isThinking) {
      turnIndicator.innerHTML = '<span class="status-dot"></span> BOT THINKING';
    } else if (game.game_over()) {
      turnIndicator.innerHTML = '<span class="status-dot"></span> GAME OVER';
    } else {
      turnIndicator.innerHTML = game.turn() === "w"
        ? '<span class="status-dot"></span> YOUR MOVE'
        : '<span class="status-dot"></span> GAYYUB BOT';
    }
  }

  function updateControls() {
    undoButton.disabled = isThinking || currentHistory().length === 0;
    board.querySelectorAll(".square").forEach((square) => {
      square.disabled = isThinking || game.turn() !== "w" || game.game_over();
    });
    botThinking.hidden = !isThinking;
    updateTurnIndicator();
  }

  function renderGame() {
    renderBoard();
    renderMoveHistory();
    renderCapturedPieces();
    updateProgress();
    updateControls();
  }

  function finishMove(move, playerMove) {
    lastMove = move;
    selectedSquare = null;
    renderGame();
    if (playerMove) updatePlayerMilestones(move);
    const isOver = updateStatus();
    renderGame();
    if (isOver) return;
    if (game.turn() === "b") scheduleBotMove();
  }

  function scheduleBotMove() {
    isThinking = true;
    selectedSquare = null;
    message.textContent = "Gayyub Bot is considering its next move.";
    renderGame();
    botTimer = window.setTimeout(() => {
      if (game.game_over()) {
        isThinking = false;
        renderGame();
        return;
      }
      const move = chooseBotMove();
      isThinking = false;
      if (!move) {
        updateStatus();
        renderGame();
        return;
      }
      const playedMove = game.move({ from: move.from, to: move.to, promotion: move.promotion || "q" });
      playSound(playedMove.captured ? "capture" : "move");
      finishMove(playedMove, false);
      if (!game.game_over()) message.textContent = game.in_check() ? "Your king is in check." : "Your move.";
    }, 300 + Math.floor(Math.random() * 201));
  }

  function handleSquareClick(event) {
    const square = event.target.closest(".square");
    if (!square || isThinking || game.game_over() || game.turn() !== "w") return;
    const target = square.dataset.square;
    const piece = game.get(target);

    if (selectedSquare === target) {
      selectedSquare = null;
      renderBoard();
      return;
    }
    if (piece && piece.color === "w") {
      selectedSquare = target;
      renderBoard();
      return;
    }
    if (!selectedSquare) return;

    const move = game.move({ from: selectedSquare, to: target, promotion: "q" });
    if (!move) {
      message.textContent = "That is not a legal move.";
      return;
    }
    playSound(move.captured ? "capture" : "move");
    finishMove(move, true);
  }

  function setDifficulty(nextDifficulty) {
    difficulty = nextDifficulty;
    const setting = difficultySettings[difficulty];
    botName.textContent = setting.name;
    botDescription.textContent = setting.description;
    botRating.innerHTML = `${setting.rating} <small>ELO</small>`;
    botBarRating.textContent = `${setting.rating} ELO`;
    document.querySelectorAll(".difficulty-button").forEach((button) => {
      const isActive = button.dataset.difficulty === difficulty;
      button.classList.toggle("is-active", isActive);
      button.setAttribute("aria-pressed", String(isActive));
    });
  }

  function newGame() {
    window.clearTimeout(botTimer);
    isThinking = false;
    selectedSquare = null;
    lastMove = null;
    captureCount = 0;
    game.reset();
    grandmasterBadge.hidden = unlockedMilestones.size < 6;
    confettiLayer.replaceChildren();
    message.textContent = "New game ready. Your turn as White.";
    renderGame();
  }

  function undoMove() {
    if (isThinking || !currentHistory().length) return;
    game.undo();
    if (game.turn() === "b" && currentHistory().length) game.undo();
    selectedSquare = null;
    const history = currentHistory();
    lastMove = history.length ? history[history.length - 1] : null;
    message.textContent = "Move undone. Your turn.";
    renderGame();
  }

  board.addEventListener("click", handleSquareClick);
  newGameButton.addEventListener("click", newGame);
  undoButton.addEventListener("click", undoMove);
  flipButton.addEventListener("click", () => {
    flipped = !flipped;
    flipButton.setAttribute("aria-pressed", String(flipped));
    renderBoard();
  });
  document.querySelectorAll(".difficulty-button").forEach((button) => {
    button.addEventListener("click", () => setDifficulty(button.dataset.difficulty));
  });
  soundToggle.addEventListener("click", () => {
    soundEnabled = !soundEnabled;
    soundToggle.setAttribute("aria-pressed", String(soundEnabled));
    soundToggle.setAttribute("aria-label", soundEnabled ? "Mute sound effects" : "Unmute sound effects");
    soundToggle.textContent = soundEnabled ? "Sound on" : "Sound off";
  });

  renderGame();
})();
