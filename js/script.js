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

  function initAIChat() {
    const widget = document.querySelector("[data-ai-chat]");
    if (!widget) return;

    const launcher = widget.querySelector(".ai-chat-launcher");
    const panel = widget.querySelector(".ai-chat-panel");
    const closeButton = widget.querySelector(".ai-chat-close");
    const messages = widget.querySelector(".ai-chat-messages");
    const form = widget.querySelector(".ai-chat-form");
    const input = form?.querySelector("input");
    const sendButton = form?.querySelector('button[type="submit"]');
    const quickReplies = [...widget.querySelectorAll(".ai-chat-quick-replies button")];
    if (!launcher || !panel || !closeButton || !messages || !form || !input || !sendButton) return;

    const normalize = (value) => value.toLocaleLowerCase("az")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/ə/g, "e")
      .replace(/ı/g, "i")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
    const jokes = [
      "Dünyada 10 cür insan var: ikilik (binary) say sistemini bilənlər və bilməyənlər! 😄",
      "Şahmatçının ən pis kabusu nədir? Səhər durub vəzirini itirdiyini görmək! 👑",
      "Proqramçı niyə qaranlıq otaqda işləyir? Çünki işıqda bug-lar görünür! 🐛",
      "Elektrikçi niyə şahmatı sevir? Hər gedişdə dövrəni tamamlayır! ⚡♟️",
      "Robot niyə xəttdən çıxmadı? Çünki həyatında ilk dəfə hər şeyi sensorla ölçmüşdü! 🤖"
    ];
    const englishJokes = [
      "There are 10 kinds of people: those who understand binary and those who don't. 😄",
      "Why did the programmer go broke? They used up all their cache. 💸",
      "Why did the chess player bring a ladder? To reach the next level. ♟️",
      "A transistor walked into a bar. The bartender asked, “Are you positive or negative?” ⚡",
      "Why did the robot follow the line? It didn't want to lose its train of thought. 🤖"
    ];
    const fallbacks = [
      "Maraqlı mövzudur! 🤔 Bunu real Qəyyubla müzakirə etmək lazımdır, amma mən layihələrimdən, şahmatdan və ya ADA-dan danışa bilərəm. Hansından başlayaq? 😄",
      "Bu sualın cavabını tapmaq üçün bir çay və bir breadboard lazımdır. ☕⚡ İstəsən, layihələrimdən ya da şahmat botlarımdan danışım!",
      "Məni bir az fikirlətdin! 😄 Mənim ən güclü gedişim layihələr, ADA həyatı və şahmat mövzularındadır. Hansına keçək?"
    ];
    const englishFallbacks = [
      "That’s a fun one to think about! 🤔 I’m best at chatting about my projects, ADA, and chess. Which should we tackle first? 😄",
      "You’ve got me thinking! 😄 I can tell you about circuits, coding, or my chess bots—pick your next move. ♟️",
      "I may need a real cup of tea for that one. ☕ Ask me about engineering projects, university life, or chess!"
    ];
    let jokeIndex = 0;
    let isOpen = false;
    let isResponding = false;
    let closeTimer = 0;

    function includesTerm(text, terms) {
      const words = text.split(" ");
      return terms.some((term) => {
        const normalizedTerm = normalize(term);
        if (normalizedTerm.includes(" ")) return text.includes(normalizedTerm);
        return words.some((word) => word === normalizedTerm
          || (normalizedTerm.length >= 4 && word.startsWith(normalizedTerm)));
      });
    }

    function getReply(message) {
      const text = normalize(message);
      const english = (terms) => includesTerm(text, terms);
      if (includesTerm(text, ["elaqe", "email", "mail", "instagram", "linkedin", "yazmaq", "contact"])) {
        if (english(["contact", "email", "mail", "linkedin", "instagram", "write"])) {
          return "You can reach me at gibishov27205@ada.edu.az 📩 LinkedIn: linkedin.com/in/gayyubibishov/ · Instagram: @ibisovff. Say hi anytime! 😊";
        }
        return "Mənə yazmaq üçün: gibishov27205@ada.edu.az 📩 LinkedIn: linkedin.com/in/gayyubibishov/ · Instagram: @ibisovff. Gəl, söhbət edək! 😊";
      }
      if (includesTerm(text, ["zarafat", "gulmeli", "joke", "funny", "maraqli", "eylence"])) {
        const reply = english(["joke", "funny", "engineering", "coding"])
          ? englishJokes[jokeIndex]
          : jokes[jokeIndex];
        jokeIndex = (jokeIndex + 1) % jokes.length;
        return reply;
      }
      if (includesTerm(text, ["layihe", "project", "robot", "lego", "transistor", "gate", "hour of code"])) {
        if (english(["project", "robot", "lego", "transistor", "gate", "hour of code"])) {
          return "I’ve got three favorite builds: transistor logic gates on a breadboard, an Hour of Code session at Kalbajar School No. 21, and an autonomous line-following LEGO robot! 🔧🚀 Find their videos with the “Watch Video” buttons on projects.html.";
        }
        return "Üç sevimli layihəm var: breadboard-da Transistor Logic Gates, Kalbajar School No. 21-də Hour of Code dərsi və xətti izləyən LEGO robotu! 🔧🚀 Hamısının videosu projects.html səhifəsindəki “Watch Video” düymələrindədir.";
      }
      if (includesTerm(text, ["sahmat", "chess", "bot", "elo", "oyun"])) {
        if (english(["chess", "game", "play", "beat", "checkmate"])) {
          return "Ready for a match? ♟️ Challenge my 300, 1400, or 2100 ELO bots on about.html. Beat the 2100 bot and tea’s on me! ☕😄";
        }
        return "Şahmat meydanı hazırdır! ♟️ about.html-də 300, 1400 və 2100 ELO botları ilə oynaya bilərsən. 2100 ELO-lu botumu udsan, məndən sənə bir çay! ☕😄";
      }
      if (includesTerm(text, ["kim", "kimsen", "ada", "ixtisas", "oxuyur", "telebe", "who", "study", "student", "university"])) {
        if (english(["who", "study", "student", "university", "electrical", "engineering", "developer", "speaks"])) {
          return "I’m Gayyub — I study Electrical Engineering at ADA University in Baku. I code in C and Python, build breadboard circuits, and speak Azerbaijani, English, Turkish, and Russian. ⚡";
        }
        return "Mən Qəyyubam — Bakıda ADA Universitetində Elektrik mühəndisliyi oxuyuram. C və Python-da kod yazıram, breadboard-da sxemlər qururam. Azərbaycan, ingilis, türk və rus dillərində danışıram. ⚡";
      }
      if (includesTerm(text, ["salam", "salamaleykum", "necesen", "hi", "hello", "hey", "how are you", "how s it going"])) {
        if (english(["hi", "hello", "hey", "how are you", "hows it going"])) {
          return "Hey there, friend! 🙌 Circuits are behaving and the chessboard is looking good. How are you?";
        }
        return "Əleyküm salam, dostum! 🙌 Əla, dövrələr qısaqapanma vermir, şahmatda da vəziyyət stabildir. Sən necəsən?";
      }
      if (includesTerm(text, ["ela", "super", "sag ol", "sagol", "tesekkur", "thanks", "cool", "great", "awesome", "qeseng"])) {
        if (english(["thanks", "cool", "great", "awesome"])) {
          return "Thanks, friend! You’re bringing more power than a fresh battery. 🔥";
        }
        return "Çox sağ ol, dostum! Sənin enerjin də superdir 🔥";
      }
      if (english(["what", "why", "how", "please", "tell", "your", "you"])) {
        return englishFallbacks[Math.floor(Math.random() * englishFallbacks.length)];
      }
      return fallbacks[Math.floor(Math.random() * fallbacks.length)];
    }

    function scrollMessagesToBottom() {
      messages.scrollTop = messages.scrollHeight;
    }

    function appendMessage(text, sender) {
      const message = document.createElement("div");
      message.className = `ai-chat-message ai-chat-${sender}-message`;
      const bubble = document.createElement("p");
      bubble.className = "ai-chat-bubble";
      bubble.textContent = text;
      message.append(bubble);
      messages.append(message);
      scrollMessagesToBottom();
    }

    function appendTypingIndicator() {
      const message = document.createElement("div");
      message.className = "ai-chat-message ai-chat-bot-message";
      const indicator = document.createElement("div");
      indicator.className = "ai-chat-typing";
      indicator.setAttribute("role", "status");
      const dots = document.createElement("span");
      dots.className = "ai-chat-typing-dots";
      dots.setAttribute("aria-hidden", "true");
      for (let index = 0; index < 3; index += 1) {
        dots.append(document.createElement("i"));
      }
      const label = document.createElement("span");
      label.textContent = "Gayyub yazır...";
      indicator.append(dots, label);
      message.append(indicator);
      messages.append(message);
      scrollMessagesToBottom();
      return message;
    }

    function setResponding(responding) {
      isResponding = responding;
      input.disabled = responding;
      sendButton.disabled = responding;
      quickReplies.forEach((button) => { button.disabled = responding; });
    }

    function sendMessage(value) {
      const text = value.trim().slice(0, 500);
      if (!text || isResponding) return;
      appendMessage(text, "user");
      input.value = "";
      setResponding(true);
      const typingMessage = appendTypingIndicator();
      window.setTimeout(() => {
        typingMessage.remove();
        appendMessage(getReply(text), "bot");
        setResponding(false);
        if (isOpen) input.focus({ preventScroll: true });
      }, 250);
    }

    function setOpen(open) {
      if (isOpen === open) return;
      isOpen = open;
      launcher.setAttribute("aria-expanded", String(open));
      launcher.setAttribute("aria-label", `${open ? "Close" : "Open"} chat with Gayyub AI Twin`);
      panel.setAttribute("aria-hidden", String(!open));
      if (open) {
        window.clearTimeout(closeTimer);
        panel.hidden = false;
        window.requestAnimationFrame(() => {
          if (isOpen) panel.classList.add("is-open");
        });
        closeButton.focus({ preventScroll: true });
        scrollMessagesToBottom();
        return;
      }
      panel.classList.remove("is-open");
      closeTimer = window.setTimeout(() => {
        if (!isOpen) panel.hidden = true;
      }, 180);
      launcher.focus({ preventScroll: true });
    }

    launcher.addEventListener("click", () => setOpen(!isOpen));
    closeButton.addEventListener("click", () => setOpen(false));
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      sendMessage(input.value);
    });
    quickReplies.forEach((button) => {
      button.addEventListener("click", () => sendMessage(button.textContent));
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && isOpen) setOpen(false);
    });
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
  initAIChat();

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
