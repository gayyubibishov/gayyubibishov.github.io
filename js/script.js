(() => {
  const menuToggle = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".primary-nav");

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

  const board = document.querySelector("#chessboard");
  if (!board) return;

  const message = document.querySelector("#game-message");
  const progress = document.querySelector("#progress-bar");
  const progressFill = document.querySelector("#progress-fill");
  const progressPercent = document.querySelector("#progress-percent");
  const unlockCount = document.querySelector("#unlock-count");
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
  let selectedPiece = null;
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

  function playUnlockSound() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;

    const context = new AudioContext();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(660, context.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(990, context.currentTime + 0.12);
    gain.gain.setValueAtTime(0.08, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.2);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.2);
    oscillator.addEventListener("ended", () => context.close(), { once: true });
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
    playUnlockSound();
    return true;
  }

  board.addEventListener("click", (event) => {
    const square = event.target.closest(".square");
    if (!square) return;

    const row = Number(square.dataset.row);
    const col = Number(square.dataset.col);
    const piece = pieceAt(row, col);

    if (piece) {
      selectedPiece = piece;
      const wasNew = unlockMilestone(piece);
      message.textContent = wasNew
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
    renderBoard();
    message.textContent = unlocked.size === pieces.length
      ? "Profile complete—every milestone is unlocked. Well played."
      : `${pieceName} moved to ${files[col]}${8 - row}. Pick another piece to keep exploring.`;
  });

  renderBoard();
})();
