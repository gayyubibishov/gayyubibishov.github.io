(() => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const menuToggle = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".primary-nav");
  let logicLabController = null;

  function initThemeSwitcher() {
    const storageKey = "gayyub-site-theme";
    const toggle = document.querySelector("[data-theme-toggle]");
    const icon = toggle?.querySelector(".theme-toggle-icon");
    const label = toggle?.querySelector(".theme-toggle-label");
    let savedTheme = null;

    try {
      savedTheme = window.localStorage.getItem(storageKey);
    } catch (error) {
      console.error("Could not read the saved site theme.", error);
    }

    document.body.classList.toggle("blueprint-theme", savedTheme === "blueprint");
    if (!toggle || !icon || !label) return;

    function updateToggle(isBlueprint) {
      toggle.setAttribute("aria-pressed", String(isBlueprint));
      toggle.setAttribute(
        "aria-label",
        isBlueprint
          ? "Theme: Engineering Blueprint. Switch to Obsidian Night"
          : "Theme: Obsidian Night. Switch to Engineering Blueprint"
      );
      icon.textContent = isBlueprint ? "📐" : "🌙";
      label.textContent = isBlueprint ? "Blueprint" : "Obsidian";
    }

    updateToggle(savedTheme === "blueprint");
    toggle.addEventListener("click", () => {
      const isBlueprint = !document.body.classList.contains("blueprint-theme");
      document.body.classList.toggle("blueprint-theme", isBlueprint);
      updateToggle(isBlueprint);
      try {
        window.localStorage.setItem(storageKey, isBlueprint ? "blueprint" : "obsidian");
      } catch (error) {
        console.error("Could not save the selected site theme.", error);
      }
      window.dispatchEvent(new Event("portfolio-theme-change"));
    });
  }

  function initPCBCanvas() {
    const canvas = document.querySelector("#pcb-canvas");
    const ctx = canvas?.getContext("2d", { alpha: true });
    if (!canvas || !ctx) return;

    const directions = [
      [1, 0], [Math.SQRT1_2, Math.SQRT1_2], [0, 1], [-Math.SQRT1_2, Math.SQRT1_2],
      [-1, 0], [-Math.SQRT1_2, -Math.SQRT1_2], [0, -1], [Math.SQRT1_2, -Math.SQRT1_2]
    ];
    const mouse = { x: 0, y: 0, active: false };
    let width = 0;
    let height = 0;
    let pixelRatio = 1;
    let routes = [];
    let segments = [];
    let nodes = [];
    let pulses = [];
    let ripples = [];
    let sparks = [];
    let animationFrame = 0;
    let resizeFrame = 0;
    let lastFrameTime = 0;
    let lastSparkTime = 0;
    let lastMouseX = 0;
    let lastMouseY = 0;
    const staticCanvas = document.createElement("canvas");
    const staticCtx = staticCanvas.getContext("2d", { alpha: true });
    if (!staticCtx) return;

    function randomBetween(min, max) {
      return min + Math.random() * (max - min);
    }

    function clamp(value, min, max) {
      return Math.max(min, Math.min(max, value));
    }

    function getCanvasPalette() {
      if (document.body.classList.contains("blueprint-theme")) {
        return {
          accentRgb: "56, 189, 248",
          secondaryRgb: "186, 230, 253",
          accent: "#38bdf8",
          secondary: "#bae6fd",
          traceAccent: "rgba(56, 189, 248, 0.18)",
          traceSecondary: "rgba(186, 230, 253, 0.14)",
          center: "#081b33"
        };
      }
      return {
        accentRgb: "212, 175, 55",
        secondaryRgb: "16, 185, 129",
        accent: "#d4af37",
        secondary: "#10b981",
        traceAccent: "rgba(212, 175, 55, 0.16)",
        traceSecondary: "rgba(16, 185, 129, 0.12)",
        center: "#101311"
      };
    }

    let palette = getCanvasPalette();

    function createGlowSprite(coreColor, accentRgb) {
      const sprite = document.createElement("canvas");
      sprite.width = 48;
      sprite.height = 48;
      const spriteCtx = sprite.getContext("2d");
      if (!spriteCtx) return sprite;
      const gradient = spriteCtx.createRadialGradient(24, 24, 0, 24, 24, 24);
      gradient.addColorStop(0, coreColor);
      gradient.addColorStop(.18, `rgba(${accentRgb}, .8)`);
      gradient.addColorStop(.52, `rgba(${accentRgb}, .2)`);
      gradient.addColorStop(1, `rgba(${accentRgb}, 0)`);
      spriteCtx.fillStyle = gradient;
      spriteCtx.fillRect(0, 0, 48, 48);
      return sprite;
    }

    const glowSprites = {
      obsidian: createGlowSprite("rgba(255, 248, 220, .98)", "212, 175, 55"),
      blueprint: createGlowSprite("rgba(240, 249, 255, .98)", "56, 189, 248")
    };

    function getGlowSprite() {
      return document.body.classList.contains("blueprint-theme") ? glowSprites.blueprint : glowSprites.obsidian;
    }

    function registerNode(x, y, tone, buckets) {
      const cellSize = 10;
      const cellX = Math.floor(x / cellSize);
      const cellY = Math.floor(y / cellSize);
      for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
        for (let offsetY = -1; offsetY <= 1; offsetY += 1) {
          const nearby = buckets.get(`${cellX + offsetX}:${cellY + offsetY}`) || [];
          const existing = nearby.find((node) => (node.x - x) ** 2 + (node.y - y) ** 2 < 25);
          if (existing) return existing;
        }
      }

      const node = { x, y, radius: randomBetween(3, 4.5), tone, ripple: 0 };
      const key = `${cellX}:${cellY}`;
      const bucket = buckets.get(key) || [];
      bucket.push(node);
      buckets.set(key, bucket);
      nodes.push(node);
      return node;
    }

    function buildNetwork() {
      routes = [];
      segments = [];
      nodes = [];
      pulses = [];
      ripples = [];
      sparks = [];
      const nodeBuckets = new Map();
      const routeCount = Math.max(14, Math.min(36, Math.round((width * height) / 55000)));
      const maxStep = Math.max(30, Math.min(92, Math.min(width, height) * .16));

      for (let routeIndex = 0; routeIndex < routeCount; routeIndex += 1) {
        const tone = Math.random() < .44 ? "gold" : "emerald";
        const margin = 12;
        let x = randomBetween(margin, Math.max(margin + 1, width - margin));
        let y = randomBetween(margin, Math.max(margin + 1, height - margin));
        const route = {
          tone,
          color: tone === "gold" ? palette.traceAccent : palette.traceSecondary,
          points: [{ x, y }],
          pointNodes: [],
          nodeDistances: [0],
          segments: [],
          totalLength: 0
        };
        const pointCount = 6 + Math.floor(Math.random() * 5);

        for (let pointIndex = 0; pointIndex < pointCount; pointIndex += 1) {
          const direction = directions[Math.floor(Math.random() * directions.length)];
          const stepLength = randomBetween(Math.min(29, maxStep), maxStep);
          let dx = direction[0];
          let dy = direction[1];
          let nextX = x + dx * stepLength;
          let nextY = y + dy * stepLength;
          if (nextX < margin || nextX > width - margin) {
            dx *= -1;
            nextX = x + dx * stepLength;
          }
          if (nextY < margin || nextY > height - margin) {
            dy *= -1;
            nextY = y + dy * stepLength;
          }
          x = clamp(nextX, margin, Math.max(margin, width - margin));
          y = clamp(nextY, margin, Math.max(margin, height - margin));
          route.points.push({ x, y });
        }

        route.points.forEach((point) => {
          route.pointNodes.push(registerNode(point.x, point.y, tone, nodeBuckets));
        });
        for (let pointIndex = 0; pointIndex < route.points.length - 1; pointIndex += 1) {
          const start = route.points[pointIndex];
          const end = route.points[pointIndex + 1];
          const length = Math.hypot(end.x - start.x, end.y - start.y);
          const segment = { route, start, end, length, startDistance: route.totalLength };
          route.segments.push(segment);
          segments.push(segment);
          route.totalLength += length;
          route.nodeDistances.push(route.totalLength);
        }
        routes.push(route);
      }

      const pulseCount = 30;
      pulses = Array.from({ length: pulseCount }, () => {
        const route = routes[Math.floor(Math.random() * routes.length)];
        const distance = Math.random() * route.totalLength;
        let nextNode = 1;
        while (nextNode < route.nodeDistances.length - 1 && route.nodeDistances[nextNode] <= distance) {
          nextNode += 1;
        }
        return {
          route,
          distance,
          segmentIndex: segmentIndexAtDistance(route, distance),
          nextNode,
          speed: randomBetween(28, 76),
        };
      });
    }

    function addRipple(node) {
      ripples.push({ node, age: 0, duration: .58 });
      if (ripples.length > 70) ripples.shift();
    }

    function segmentIndexAtDistance(route, distance) {
      const target = clamp(distance, 0, route.totalLength);
      let low = 0;
      let high = route.segments.length - 1;
      while (low < high) {
        const middle = Math.floor((low + high) / 2);
        const segmentEnd = route.segments[middle].startDistance + route.segments[middle].length;
        if (target <= segmentEnd) high = middle;
        else low = middle + 1;
      }
      return low;
    }

    function pointOnSegment(route, segmentIndex, distance) {
      const segment = route.segments[segmentIndex];
      const progress = clamp((distance - segment.startDistance) / segment.length, 0, 1);
      return {
        x: segment.start.x + (segment.end.x - segment.start.x) * progress,
        y: segment.start.y + (segment.end.y - segment.start.y) * progress
      };
    }

    function pointAtDistance(route, distance) {
      return pointOnSegment(route, segmentIndexAtDistance(route, distance), distance);
    }

    function cacheStaticNetwork() {
      staticCanvas.width = canvas.width;
      staticCanvas.height = canvas.height;
      staticCtx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      staticCtx.clearRect(0, 0, width, height);
      staticCtx.lineWidth = 1.15;
      staticCtx.lineCap = "round";
      staticCtx.lineJoin = "round";
      routes.forEach((route) => {
        staticCtx.beginPath();
        staticCtx.moveTo(route.points[0].x, route.points[0].y);
        route.points.slice(1).forEach((point) => staticCtx.lineTo(point.x, point.y));
        staticCtx.strokeStyle = route.color;
        staticCtx.stroke();
      });
      nodes.forEach((node) => {
        staticCtx.beginPath();
        staticCtx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
        staticCtx.fillStyle = node.tone === "gold"
          ? `rgba(${palette.accentRgb}, 0.13)`
          : `rgba(${palette.secondaryRgb}, 0.11)`;
        staticCtx.strokeStyle = node.tone === "gold"
          ? `rgba(${palette.accentRgb}, 0.32)`
          : `rgba(${palette.secondaryRgb}, 0.27)`;
        staticCtx.lineWidth = .8;
        staticCtx.fill();
        staticCtx.stroke();
        staticCtx.beginPath();
        staticCtx.arc(node.x, node.y, 1.15, 0, Math.PI * 2);
        staticCtx.fillStyle = palette.center;
        staticCtx.fill();
      });
    }

    function drawMouseField() {
      if (!mouse.active || reducedMotion) return;
      const nearby = [];
      const radiusSquared = 150 * 150;
      nodes.forEach((node) => {
        const dx = node.x - mouse.x;
        const dy = node.y - mouse.y;
        const distanceSquared = dx * dx + dy * dy;
        if (distanceSquared < radiusSquared) nearby.push({ node, distanceSquared });
      });
      nearby.sort((a, b) => a.distanceSquared - b.distanceSquared);
      ctx.save();
      ctx.lineWidth = .65;
      nearby.slice(0, 8).forEach(({ node, distanceSquared }) => {
        const alpha = .25 * (1 - distanceSquared / radiusSquared);
        ctx.strokeStyle = `rgba(${palette.accentRgb}, ${alpha})`;
        ctx.beginPath();
        ctx.moveTo(node.x, node.y);
        ctx.lineTo(mouse.x, mouse.y);
        ctx.stroke();
      });
      ctx.restore();

      const glowSprite = getGlowSprite();
      nearby.forEach(({ node, distanceSquared }) => {
        const energy = 1 - distanceSquared / radiusSquared;
        ctx.drawImage(glowSprite, node.x - 8, node.y - 8, 16, 16);
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius + energy * 2, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${palette.accentRgb}, ${.3 + energy * .55})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      });
    }

    function drawRipples(delta) {
      ripples.forEach((ripple) => {
        ripple.age += delta;
        const progress = ripple.age / ripple.duration;
        if (progress >= 1) return;
        ctx.beginPath();
        ctx.arc(ripple.node.x, ripple.node.y, ripple.node.radius + progress * 12, 0, Math.PI * 2);
        const color = ripple.node.tone === "gold" ? palette.accentRgb : palette.secondaryRgb;
        const opacity = ripple.node.tone === "gold" ? .55 : .42;
        ctx.strokeStyle = `rgba(${color}, ${opacity * (1 - progress)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      });
      ripples = ripples.filter((ripple) => ripple.age < ripple.duration);
    }

    function drawSparks(delta) {
      if (!sparks.length) return;
      const glowSprite = getGlowSprite();
      sparks.forEach((spark) => {
        spark.age += delta;
        spark.distance += spark.speed * delta * spark.direction;
        if (spark.age >= spark.lifetime || spark.distance < 0 || spark.distance > spark.route.totalLength) return;
        const point = pointAtDistance(spark.route, spark.distance);
        const alpha = 1 - spark.age / spark.lifetime;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.drawImage(glowSprite, point.x - 6, point.y - 6, 12, 12);
        ctx.restore();
      });
      sparks = sparks.filter((spark) => spark.age < spark.lifetime
        && spark.distance >= 0 && spark.distance <= spark.route.totalLength);
    }

    function drawPulses(delta) {
      const glowSprite = getGlowSprite();
      pulses.forEach((pulse) => {
        pulse.distance += pulse.speed * delta;
        while (pulse.nextNode < pulse.route.nodeDistances.length
          && pulse.distance >= pulse.route.nodeDistances[pulse.nextNode]) {
          addRipple(pulse.route.pointNodes[pulse.nextNode]);
          pulse.nextNode += 1;
        }
        if (pulse.distance >= pulse.route.totalLength) {
          pulse.route = routes[Math.floor(Math.random() * routes.length)];
          pulse.distance = 0;
          pulse.segmentIndex = 0;
          pulse.nextNode = 1;
          return;
        }

        while (pulse.segmentIndex < pulse.route.segments.length - 1
          && pulse.distance > pulse.route.segments[pulse.segmentIndex].startDistance
            + pulse.route.segments[pulse.segmentIndex].length) {
          pulse.segmentIndex += 1;
        }
        const head = pointOnSegment(pulse.route, pulse.segmentIndex, pulse.distance);
        ctx.drawImage(glowSprite, head.x - 12, head.y - 12, 24, 24);
      });
    }

    function render(delta, animate) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(staticCanvas, 0, 0);
      ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      drawMouseField();
      if (animate) {
        drawRipples(delta);
        drawSparks(delta);
        drawPulses(delta);
      }
    }

    function resize() {
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      buildNetwork();
      cacheStaticNetwork();
      render(0, false);
    }

    function spawnMouseSparks() {
      const candidates = [];
      segments.forEach((segment) => {
        const dx = segment.end.x - segment.start.x;
        const dy = segment.end.y - segment.start.y;
        const amount = clamp(((mouse.x - segment.start.x) * dx + (mouse.y - segment.start.y) * dy)
          / (segment.length * segment.length), 0, 1);
        const x = segment.start.x + dx * amount;
        const y = segment.start.y + dy * amount;
        const mouseDx = mouse.x - x;
        const mouseDy = mouse.y - y;
        const distanceSquared = mouseDx * mouseDx + mouseDy * mouseDy;
        if (distanceSquared < 135 * 135) {
          candidates.push({ segment, distanceSquared, routeDistance: segment.startDistance + segment.length * amount });
        }
      });
      candidates.sort((a, b) => a.distanceSquared - b.distanceSquared);
      candidates.slice(0, 2).forEach(({ segment, routeDistance }) => {
        if (sparks.length >= 70) return;
        sparks.push({
          route: segment.route,
          distance: routeDistance,
          direction: Math.random() < .5 ? -1 : 1,
          speed: randomBetween(38, 90),
          age: 0,
          lifetime: randomBetween(.35, .72)
        });
      });
    }

    function frame(time) {
      animationFrame = 0;
      if (document.hidden) return;
      const delta = lastFrameTime ? (time - lastFrameTime) / 1000 : 0;
      lastFrameTime = time;
      render(delta, true);
      animationFrame = window.requestAnimationFrame(frame);
    }

    function startAnimation() {
      if (!reducedMotion && !document.hidden && !animationFrame) {
        lastFrameTime = 0;
        animationFrame = window.requestAnimationFrame(frame);
      }
    }

    window.addEventListener("resize", () => {
      if (resizeFrame) return;
      resizeFrame = window.requestAnimationFrame(() => {
        resizeFrame = 0;
        resize();
      });
    }, { passive: true });
    window.addEventListener("portfolio-theme-change", () => {
      palette = getCanvasPalette();
      buildNetwork();
      cacheStaticNetwork();
      render(0, false);
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        window.cancelAnimationFrame(animationFrame);
        animationFrame = 0;
        lastFrameTime = 0;
      } else {
        startAnimation();
      }
    });
    if (!reducedMotion) {
      window.addEventListener("mousemove", (event) => {
        const now = performance.now();
        mouse.x = event.clientX;
        mouse.y = event.clientY;
        mouse.active = true;
        const dx = mouse.x - lastMouseX;
        const dy = mouse.y - lastMouseY;
        if (now - lastSparkTime > 85 && dx * dx + dy * dy > 64) {
          spawnMouseSparks();
          lastSparkTime = now;
          lastMouseX = mouse.x;
          lastMouseY = mouse.y;
        }
      }, { passive: true });
      document.addEventListener("mouseleave", () => { mouse.active = false; });
    }

    resize();
    startAnimation();
  }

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

  function ensureLogicGateModal() {
    let dialog = document.querySelector("#logicGateModal");
    if (dialog) return dialog;

    const template = document.querySelector("#logicGateModalTemplate");
    const source = template?.content.querySelector("#logicGateModal");
    if (!(source instanceof HTMLDialogElement)) {
      console.error("Logic Gate Simulator modal template is missing or invalid.");
      return null;
    }

    dialog = source.cloneNode(true);
    document.body.append(dialog);
    return dialog;
  }

  function initLogicLab(dialog = ensureLogicGateModal()) {
    if (!dialog) return;

    const closeButton = dialog.querySelector("[data-logic-close]");
    const modeButtons = [...dialog.querySelectorAll("[data-logic-mode]")];
    const inputButtons = [...dialog.querySelectorAll("[data-logic-input]")];
    const slotButtons = [...dialog.querySelectorAll("button[data-logic-slot]")];
    const gateButtons = [...dialog.querySelectorAll("[data-logic-gate]")];
    const circuit = dialog.querySelector("#logic-circuit-svg");
    const truthBody = dialog.querySelector("#logic-truth-body");
    const formula = dialog.querySelector("#logic-formula");
    const explanation = dialog.querySelector("#logic-explanation");
    const outputLed = dialog.querySelector("#logic-output-led");
    const outputValue = dialog.querySelector("#logic-output-value");
    const status = dialog.querySelector("#logic-status");
    const challengeCard = dialog.querySelector("[data-logic-challenge-card]");
    const challengeTitle = dialog.querySelector("#logic-challenge-title");
    const challengeHint = dialog.querySelector("#logic-challenge-hint");
    const levelIndicator = dialog.querySelector("[data-logic-level]");
    const levelLabel = dialog.querySelector("#logic-level-label");
    const levelFill = dialog.querySelector("#logic-level-fill");
    const resetButton = dialog.querySelector("[data-logic-reset]");
    const nextButton = dialog.querySelector("[data-logic-next]");
    if (!closeButton || !circuit || !truthBody || !formula || !explanation || !outputLed
      || !outputValue || !status || !challengeCard || !challengeTitle || !challengeHint
      || !levelIndicator || !levelLabel || !levelFill || !resetButton || !nextButton
      || !modeButtons.length || inputButtons.length !== 3 || slotButtons.length !== 2
      || gateButtons.length !== 5) {
      console.error("Logic Gate Simulator modal is missing required controls.");
      return null;
    }

    const challenges = [
      {
        title: "CHALLENGE 01 · DOUBLE HIGH",
        hint: "Keep Gate 1 on AND and Gate 2 on OR. Raise A and B to 1 to drive the output HIGH.",
        gateOne: "AND",
        gateTwo: "OR"
      },
      {
        title: "CHALLENGE 02 · LOW-ACTIVE",
        hint: "Swap Gate 1 to NAND. With A and B both LOW, its inverted output lights the OR stage.",
        gateOne: "NAND",
        gateTwo: "OR"
      },
      {
        title: "CHALLENGE 03 · EXCLUSIVE ROUTE",
        hint: "Set Gate 2 to XOR. Make Gate 1 HIGH and leave C LOW so the two XOR inputs differ.",
        gateOne: "OR",
        gateTwo: "XOR"
      },
      {
        title: "CHALLENGE 04 · INVERT & ENABLE",
        hint: "Set Gate 1 to NOT and Gate 2 to AND. A LOW and C HIGH should complete the path.",
        gateOne: "NOT",
        gateTwo: "AND"
      }
    ];
    const values = { A: 0, B: 0, C: 0 };
    let gateOne = "AND";
    let gateTwo = "OR";
    let activeSlot = 1;
    let mode = "sandbox";
    let challengeIndex = 0;

    function evaluateGate(gate, first, second) {
      switch (gate) {
        case "AND": return first && second;
        case "OR": return first || second;
        case "NOT": return !first;
        case "NAND": return !(first && second);
        case "XOR": return first !== second;
        default: return false;
      }
    }

    function evaluateCircuit(inputValues) {
      const intermediate = evaluateGate(gateOne, inputValues.A, inputValues.B);
      return {
        intermediate,
        output: evaluateGate(gateTwo, intermediate, inputValues.C)
      };
    }

    function expressionFor(gate, first, second) {
      return gate === "NOT" ? `NOT(${first})` : `${gate}(${first}, ${second})`;
    }

    function gateOutputX(gate, x, width) {
      if (gate === "NAND") return x + width + 11;
      if (gate === "NOT") return x + width + 1;
      return x + width;
    }

    function gateNode(gate, x, y, slot) {
      const width = 100;
      const height = 120;
      const mid = y + height / 2;
      let shape = "";
      let extras = "";
      if (gate === "AND" || gate === "NAND") {
        shape = `<path class="gate-surface" d="M${x} ${y} H${x + 50} A50 60 0 0 1 ${x + 50} ${y + height} H${x} Z"/>`;
        if (gate === "NAND") extras = `<circle class="gate-bubble" cx="${x + width + 3}" cy="${mid}" r="7"/>`;
      } else if (gate === "OR" || gate === "XOR") {
        shape = `<path class="gate-surface" d="M${x} ${y} Q${x + 44} ${y + 22} ${x + width} ${mid} Q${x + 44} ${y + height - 22} ${x} ${y + height} Q${x + 18} ${mid} ${x} ${y} Z"/>`;
        if (gate === "XOR") extras = `<path class="gate-extra-curve" d="M${x - 9} ${y + 2} Q${x + 9} ${mid} ${x - 9} ${y + height - 2}"/>`;
      } else {
        shape = `<path class="gate-surface" d="M${x} ${y} L${x + width - 18} ${mid} L${x} ${y + height} Z"/>`;
        extras = `<circle class="gate-bubble" cx="${x + width - 7}" cy="${mid}" r="7"/>`;
      }
      const bubble = gate === "NOT" ? extras : gate === "NAND" ? extras : "";
      const prefix = gate === "XOR" ? extras : "";
      const selected = activeSlot === slot ? " is-selected" : "";
      return `<g class="logic-gate-node gate-${gate.toLowerCase()}${selected}" data-logic-slot="${slot}" role="button" tabindex="0" aria-label="Select Gate ${slot}, currently ${gate}">${prefix}${shape}${bubble}<ellipse class="gate-gloss" cx="${x + 40}" cy="${y + 12}" rx="27" ry="5"/><text class="gate-label" x="${x + 48}" y="${mid}">${gate}</text><text class="gate-slot-label" x="${x + 50}" y="${y + height + 15}">GATE ${slot}</text></g>`;
    }

    function wire(path, value, badgeX, badgeY) {
      const signal = value ? "signal-one" : "signal-zero";
      const bit = Number(Boolean(value));
      return `<path class="logic-wire ${signal}" d="${path}"/><g class="logic-wire-badge ${signal}" transform="translate(${badgeX} ${badgeY})" aria-hidden="true"><rect x="-11" y="-9" width="22" height="18" rx="6"/><text x="0" y="1">${bit}</text></g>`;
    }

    function renderCircuit(signals) {
      const firstOutputX = gateOutputX(gateOne, 150, 100);
      const secondOutputX = gateOutputX(gateTwo, 350, 100);
      const wires = [
        wire("M46 95 H110 V105 H150", Boolean(values.A), 82, 95),
        wire("M46 185 H118 V165 H150", Boolean(values.B), 84, 185),
        wire(`M${firstOutputX} 135 H300 V110 H350`, Boolean(signals.intermediate), 300, 135),
        wire("M46 255 H320 V165 H350", Boolean(values.C), 190, 255),
        wire(`M${secondOutputX} 135 H516`, Boolean(signals.output), 487, 135)
      ].join("");
      circuit.innerHTML = `<defs>
        <linearGradient id="logic-grad-and" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#4ade80"/><stop offset="1" stop-color="#047857"/></linearGradient>
        <linearGradient id="logic-grad-or" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#67e8f9"/><stop offset="1" stop-color="#0369a1"/></linearGradient>
        <linearGradient id="logic-grad-not" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#e9d5ff"/><stop offset="1" stop-color="#7e22ce"/></linearGradient>
        <linearGradient id="logic-grad-nand" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fde68a"/><stop offset="1" stop-color="#c2410c"/></linearGradient>
        <linearGradient id="logic-grad-xor" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#93c5fd"/><stop offset="1" stop-color="#1d4ed8"/></linearGradient>
        <filter id="logic-gate-shadow" x="-30%" y="-30%" width="170%" height="180%"><feDropShadow dx="0" dy="5" stdDeviation="4" flood-color="#020617" flood-opacity=".65"/></filter>
        <filter id="logic-gate-glow" x="-30%" y="-30%" width="170%" height="180%"><feDropShadow dx="0" dy="0" stdDeviation="4" flood-color="#e0f2fe" flood-opacity=".9"/></filter>
      </defs>
      <text class="logic-node-label" x="28" y="74">INPUT A</text><circle class="logic-output-node ${values.A ? "signal-one" : ""}" cx="36" cy="95" r="7"/>
      <text class="logic-node-label" x="28" y="164">INPUT B</text><circle class="logic-output-node ${values.B ? "signal-one" : ""}" cx="36" cy="185" r="7"/>
      <text class="logic-node-label" x="28" y="234">INPUT C</text><circle class="logic-output-node ${values.C ? "signal-one" : ""}" cx="36" cy="255" r="7"/>
      ${wires}
      ${gateNode(gateOne, 150, 75, 1)}
      ${gateNode(gateTwo, 350, 75, 2)}
      <text class="logic-node-label" x="300" y="99" text-anchor="middle">X</text>
      <circle class="logic-output-node ${signals.output ? "signal-one" : ""}" cx="526" cy="135" r="10"/>
      <text class="logic-output-label" x="526" y="116">OUT</text>`;
      circuit.setAttribute("aria-label", `Circuit with ${gateOne} in gate slot one and ${gateTwo} in gate slot two. Output is ${Number(Boolean(signals.output))}.`);
    }

    function renderTruthTable() {
      const rows = [];
      for (let a = 0; a <= 1; a += 1) {
        for (let b = 0; b <= 1; b += 1) {
          for (let c = 0; c <= 1; c += 1) {
            const result = evaluateCircuit({ A: Boolean(a), B: Boolean(b), C: Boolean(c) });
            const output = Number(Boolean(result.output));
            const current = a === values.A && b === values.B && c === values.C;
            rows.push(`<tr data-output="${output}"${current ? ' class="is-current" aria-current="true"' : ""}><td>${a}</td><td>${b}</td><td>${c}</td><td>${output}</td></tr>`);
          }
        }
      }
      truthBody.innerHTML = rows.join("");
    }

    function challengeIsSolved(output) {
      const challenge = challenges[challengeIndex];
      return mode === "challenge" && Boolean(output)
        && gateOne === challenge.gateOne && gateTwo === challenge.gateTwo;
    }

    function render() {
      const signals = evaluateCircuit(values);
      const solved = challengeIsSolved(signals.output);
      inputButtons.forEach((button) => {
        const key = button.dataset.logicInput;
        const high = Boolean(values[key]);
        button.setAttribute("aria-pressed", String(high));
        button.setAttribute("aria-label", `Input ${key}, ${high ? "high" : "low"}, ${Number(high)}`);
        dialog.querySelector(`[data-logic-value="${key}"]`).textContent = String(Number(high));
        dialog.querySelector(`[data-logic-state="${key}"]`).textContent = high ? "HIGH" : "LOW";
      });
      slotButtons.forEach((button) => {
        const slot = Number(button.dataset.logicSlot);
        const active = slot === activeSlot;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
        dialog.querySelector(`[data-logic-slot-value="${slot}"]`).textContent = slot === 1 ? gateOne : gateTwo;
      });
      gateButtons.forEach((button) => {
        const selected = button.dataset.logicGate === (activeSlot === 1 ? gateOne : gateTwo);
        button.classList.toggle("is-active", selected);
        button.setAttribute("aria-pressed", String(selected));
      });

      const firstExpression = expressionFor(gateOne, "A", "B");
      const finalExpression = expressionFor(gateTwo, firstExpression, "C");
      formula.textContent = `OUT = ${finalExpression}`;
      explanation.textContent = `Gate 1 ${gateOne}: A and B → X=${Number(Boolean(signals.intermediate))}. Gate 2 ${gateTwo}: X and C → OUT=${Number(Boolean(signals.output))}.`;
      outputValue.textContent = `OUT · ${Number(Boolean(signals.output))}`;
      outputLed.classList.toggle("is-on", Boolean(signals.output));
      outputLed.setAttribute("aria-label", `Output ${Number(Boolean(signals.output))}`);
      renderCircuit(signals);
      renderTruthTable();

      const challenge = challenges[challengeIndex];
      const gateMatch = gateOne === challenge.gateOne && gateTwo === challenge.gateTwo;
      challengeCard.hidden = mode !== "challenge";
      levelIndicator.hidden = mode !== "challenge";
      if (mode === "challenge") {
        challengeTitle.textContent = challenge.title;
        challengeHint.textContent = challenge.hint;
        levelLabel.textContent = `CHALLENGE ${String(challengeIndex + 1).padStart(2, "0")} / ${challenges.length}`;
        levelFill.style.width = `${((challengeIndex + 1) / challenges.length) * 100}%`;
      }
      nextButton.hidden = !solved;
      nextButton.textContent = challengeIndex === challenges.length - 1
        ? "Restart Puzzle Lab →"
        : "Next Challenge →";
      status.classList.toggle("is-high", Boolean(signals.output));
      status.classList.toggle("is-solved", solved);
      if (solved) {
        status.textContent = "Challenge solved — the selected gates and HIGH signal match.";
      } else if (mode === "challenge" && signals.output && !gateMatch) {
        status.textContent = `Output is HIGH. Select ${challenge.gateOne} for Gate 1 and ${challenge.gateTwo} for Gate 2 to solve this challenge.`;
      } else if (mode === "challenge") {
        status.textContent = signals.output ? "Output HIGH — challenge configuration complete." : "Output LOW — adjust the gates or input switches.";
      } else {
        status.textContent = signals.output ? "Output HIGH — the LED is energized." : "Output LOW — try another gate combination.";
      }
    }

    function resetCircuit() {
      values.A = 0;
      values.B = 0;
      values.C = 0;
      gateOne = "AND";
      gateTwo = "OR";
      activeSlot = 1;
      render();
    }

    closeButton.addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => dialog.classList.remove("active"));
    dialog.addEventListener("cancel", (event) => {
      event.preventDefault();
      dialog.close();
    });
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
    modeButtons.forEach((button) => {
      button.addEventListener("click", () => {
        mode = button.dataset.logicMode;
        modeButtons.forEach((modeButton) => {
          const active = modeButton === button;
          modeButton.classList.toggle("is-active", active);
          modeButton.setAttribute("aria-pressed", String(active));
        });
        render();
      });
    });
    inputButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const key = button.dataset.logicInput;
        values[key] = values[key] ? 0 : 1;
        render();
      });
    });
    slotButtons.forEach((button) => {
      button.addEventListener("click", () => {
        activeSlot = Number(button.dataset.logicSlot);
        render();
      });
    });
    gateButtons.forEach((button) => {
      button.addEventListener("click", () => {
        if (activeSlot === 1) gateOne = button.dataset.logicGate;
        else gateTwo = button.dataset.logicGate;
        render();
      });
    });
    circuit.addEventListener("click", (event) => {
      const node = event.target.closest("[data-logic-slot]");
      if (!node) return;
      activeSlot = Number(node.dataset.logicSlot);
      render();
      slotButtons.find((button) => Number(button.dataset.logicSlot) === activeSlot).focus();
    });
    circuit.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      const node = event.target.closest("[data-logic-slot]");
      if (!node) return;
      event.preventDefault();
      activeSlot = Number(node.dataset.logicSlot);
      render();
      slotButtons.find((button) => Number(button.dataset.logicSlot) === activeSlot).focus();
    });
    resetButton.addEventListener("click", resetCircuit);
    nextButton.addEventListener("click", () => {
      if (!challengeIsSolved(evaluateCircuit(values).output)) return;
      challengeIndex = (challengeIndex + 1) % challenges.length;
      resetCircuit();
    });

    const cursorNodes = [...document.querySelectorAll(".custom-cursor-ring, .custom-cursor-follower")];
    let dialogObserver = null;
    if (cursorNodes.length) {
      dialogObserver = new MutationObserver(() => {
        const openDialog = document.querySelector("dialog[open]");
        const parent = openDialog || document.body;
        if (cursorNodes.some((node) => node.parentElement !== parent)) parent.append(...cursorNodes);
      });
      dialogObserver.observe(document.body, { attributes: true, attributeFilter: ["open"], childList: true, subtree: true });
    }
    render();
    return {
      dialog,
      open() {
        if (!dialog.open) dialog.showModal();
        dialog.classList.add("active");
        render();
        closeButton.focus({ preventScroll: true });
      },
      close() {
        if (dialog.open) dialog.close();
        else dialog.classList.remove("active");
      },
      dispose() {
        dialogObserver?.disconnect();
      }
    };
  }

  function getLogicLabController() {
    const dialog = ensureLogicGateModal();
    if (!dialog) return null;
    if (!logicLabController || logicLabController.dialog !== dialog) {
      logicLabController?.dispose();
      logicLabController = initLogicLab(dialog);
    }
    return logicLabController;
  }

  window.openLogicGateSim = function openLogicGateSim() {
    getLogicLabController()?.open();
  };

  window.closeLogicGateSim = function closeLogicGateSim() {
    getLogicLabController()?.close();
  };

  document.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)
      || !event.target.closest("[data-open-logic-sim], .open-logic-sim-btn, [data-logic-lab-open]")) return;
    const dialog = document.querySelector("#logicGateModal");
    if (!dialog?.open || !dialog.classList.contains("active")) window.openLogicGateSim();
  });

  document.addEventListener("keydown", (event) => {
    const dialog = document.querySelector("#logicGateModal");
    if (event.key === "Escape" && dialog?.open) {
      event.preventDefault();
      window.closeLogicGateSim();
    }
  });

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

  initThemeSwitcher();
  initPCBCanvas();
  initCursor();
  initCardEffects();
  initScrollReveal();
  initTypingEffect();
  logicLabController = initLogicLab();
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
    programming: 3,
    robotics: 3,
    community: 5,
    measurements: 2,
    modeling: 1,
    chess: 4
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
  let audioContext = null;
  let noiseBuffer = null;
  let botTimer = 0;
  let confettiTimer = 0;
  let dragState = null;
  let suppressClickUntil = 0;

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
      const level = Number(card.dataset.level);
      card.querySelectorAll(".skill-level-segment").forEach((segment, index) => {
        segment.classList.toggle("is-filled", index < level);
      });
      const lock = card.querySelector(".skill-lock");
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

  function unlockRandomMilestone() {
    const remaining = Object.keys(milestones).filter((key) => !unlockedMilestones.has(key));
    if (!remaining.length) return;
    const key = remaining[Math.floor(Math.random() * remaining.length)];
    unlockMilestone(key);
  }

  function ensureAudioContext() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    if (!audioContext) audioContext = new AudioContext();
    if (audioContext.state === "suspended") {
      audioContext.resume().catch((error) => {
        console.error("Could not unlock the chess audio context.", error);
      });
    }
    return audioContext;
  }

  function unlockAudio() {
    ensureAudioContext();
    document.removeEventListener("pointerdown", unlockAudio, true);
    document.removeEventListener("keydown", unlockAudio, true);
  }

  function getNoiseBuffer(context) {
    if (noiseBuffer) return noiseBuffer;
    const frameCount = Math.floor(context.sampleRate * 0.12);
    noiseBuffer = context.createBuffer(1, frameCount, context.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let index = 0; index < frameCount; index += 1) {
      data[index] = Math.random() * 2 - 1;
    }
    return noiseBuffer;
  }

  function playNoise(context, start, duration, gainLevel, filterFrequency) {
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = getNoiseBuffer(context);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(filterFrequency, start);
    filter.Q.setValueAtTime(0.8, start);
    gain.gain.setValueAtTime(gainLevel, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(context.destination);
    source.start(start);
    source.stop(start + duration);
  }

  function playTone(context, start, frequency, duration, gainLevel, type = "sine") {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(gainLevel, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration);
  }

  function playSound(type) {
    if (!soundEnabled) return;
    const context = ensureAudioContext();
    if (!context) return;

    const synthesize = () => {
      const start = context.currentTime;
      if (type === "move") {
        playNoise(context, start, 0.075, 0.18, 950);
        playTone(context, start, 145, 0.09, 0.12, "triangle");
      } else if (type === "capture") {
        playNoise(context, start, 0.055, 0.27, 1250);
        playNoise(context, start + 0.048, 0.07, 0.22, 1050);
        playTone(context, start, 120, 0.11, 0.16, "square");
      } else if (type === "check" || type === "checkmate") {
        const frequencies = type === "checkmate" ? [880, 1320, 1760, 2200] : [880, 1320, 1760];
        frequencies.forEach((frequency, index) => {
          playTone(context, start + index * 0.075, frequency, 0.32, 0.065, "sine");
          playTone(context, start + index * 0.075, frequency * 1.003, 0.28, 0.025, "triangle");
        });
      } else if (type === "unlock") {
        [660, 990].forEach((frequency, index) => {
          playTone(context, start + index * 0.09, frequency, 0.22, 0.045, "sine");
        });
      } else {
        [520, 390].forEach((frequency, index) => {
          playTone(context, start + index * 0.12, frequency, 0.25, 0.045, "triangle");
        });
      }
    };

    if (context.state === "suspended") {
      context.resume().then(synthesize).catch((error) => {
        console.error("Could not resume the chess audio context.", error);
      });
    } else {
      synthesize();
    }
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

  function updatePlayerMilestones() {
    if (game.in_checkmate()) return;
    if (game.in_check() && game.turn() === "b") unlockRandomMilestone();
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
      playSound("checkmate");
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
      const unavailable = isThinking || game.turn() !== "w" || game.game_over();
      square.disabled = false;
      square.tabIndex = unavailable ? -1 : 0;
      square.setAttribute("aria-disabled", String(unavailable));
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
    if (playerMove) updatePlayerMilestones();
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
    if (performance.now() < suppressClickUntil) return;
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

    attemptMove(selectedSquare, target);
  }

  function attemptMove(from, to) {
    const move = game.move({ from, to, promotion: "q" });
    if (!move) {
      message.textContent = "That is not a legal move.";
      selectedSquare = from;
      renderBoard();
      return false;
    }
    playSound(move.captured ? "capture" : "move");
    finishMove(move, true);
    return true;
  }

  function getSquareElement(squareName) {
    return board.querySelector(`[data-square="${squareName}"]`);
  }

  function createDragGhost(sourceSquare, clientX, clientY) {
    if (!sourceSquare) return null;
    const glyph = sourceSquare.querySelector(".piece-glyph");
    if (!glyph) return null;
    const ghost = glyph.cloneNode(true);
    ghost.className = "piece-glyph drag-ghost";
    ghost.style.left = `${clientX}px`;
    ghost.style.top = `${clientY}px`;
    document.body.append(ghost);
    return ghost;
  }

  function clearDragHover() {
    if (!dragState?.hoverSquare) return;
    dragState.hoverSquare.classList.remove("drop-hover");
    dragState.hoverSquare = null;
  }

  function cleanupDrag(resetSelection = false) {
    if (dragState?.ghost) dragState.ghost.remove();
    clearDragHover();
    board.classList.remove("is-dragging");
    dragState = null;
    if (resetSelection) {
      selectedSquare = null;
      renderBoard();
    }
  }

  function handlePointerDown(event) {
    if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;
    if (isThinking || game.game_over() || game.turn() !== "w") return;
    const sourceSquare = event.target.closest(".square");
    if (!sourceSquare) return;
    const source = sourceSquare.dataset.square;
    const piece = game.get(source);
    if (!piece || piece.color !== "w" || !legalMovesFrom(source).length) return;
    dragState = {
      pointerId: event.pointerId,
      source,
      startX: event.clientX,
      startY: event.clientY,
      dragging: false,
      ghost: null,
      hoverSquare: null
    };
  }

  function handlePointerMove(event) {
    if (!dragState || event.pointerId !== dragState.pointerId) return;
    if (!dragState.dragging) {
      if (Math.hypot(event.clientX - dragState.startX, event.clientY - dragState.startY) < 6) return;
      dragState.dragging = true;
      const sourceSquare = getSquareElement(dragState.source);
      dragState.ghost = createDragGhost(sourceSquare, event.clientX, event.clientY);
      selectedSquare = dragState.source;
      renderBoard();
      board.classList.add("is-dragging");
      getSquareElement(dragState.source)?.classList.add("drag-source");
    }
    event.preventDefault();
    if (dragState.ghost) {
      dragState.ghost.style.left = `${event.clientX}px`;
      dragState.ghost.style.top = `${event.clientY}px`;
    }
    clearDragHover();
    const hovered = document.elementFromPoint(event.clientX, event.clientY)?.closest(".square");
    if (hovered && board.contains(hovered)) {
      const legal = legalMovesFrom(dragState.source).some((move) => move.to === hovered.dataset.square);
      if (legal) {
        hovered.classList.add("drop-hover");
        dragState.hoverSquare = hovered;
      }
    }
  }

  function handlePointerUp(event) {
    if (!dragState || event.pointerId !== dragState.pointerId) return;
    if (!dragState.dragging) {
      cleanupDrag();
      return;
    }
    const source = dragState.source;
    const targetSquare = document.elementFromPoint(event.clientX, event.clientY)?.closest(".square");
    const target = targetSquare && board.contains(targetSquare) ? targetSquare.dataset.square : null;
    suppressClickUntil = performance.now() + 500;
    cleanupDrag();
    if (!target) {
      selectedSquare = source;
      renderBoard();
      message.textContent = "Drop on a valid highlighted square.";
      return;
    }
    if (target === source) {
      selectedSquare = null;
      renderBoard();
      return;
    }
    attemptMove(source, target);
  }

  function handlePointerCancel(event) {
    if (!dragState || event.pointerId !== dragState.pointerId) return;
    cleanupDrag(true);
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
    game.reset();
    grandmasterBadge.hidden = true;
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
  board.addEventListener("pointerdown", handlePointerDown);
  document.addEventListener("pointermove", handlePointerMove, { passive: false });
  document.addEventListener("pointerup", handlePointerUp);
  document.addEventListener("pointercancel", handlePointerCancel);
  document.addEventListener("pointerdown", unlockAudio, { capture: true, once: true });
  document.addEventListener("keydown", unlockAudio, { capture: true, once: true });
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
