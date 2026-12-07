(() => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const menuToggle = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".primary-nav");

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

    let activeDialog = [...document.querySelectorAll("dialog[open]")].pop() || null;
    let pointerX = -100;
    let pointerY = -100;
    let followerX = pointerX;
    let followerY = pointerY;
    let animationFrame = 0;

    function syncCursorLayer() {
      if (!activeDialog || !activeDialog.open) {
        activeDialog = [...document.querySelectorAll("dialog[open]")].pop() || null;
      }
      const parent = activeDialog || document.body;
      if (ring.parentElement !== parent || follower.parentElement !== parent) {
        parent.append(ring, follower);
      }
    }

    const dialogObserver = new MutationObserver((records) => {
      const newlyOpened = records
        .filter((record) => record.target instanceof HTMLDialogElement && record.target.open)
        .map((record) => record.target)
        .pop();
      if (newlyOpened) activeDialog = newlyOpened;
      if (activeDialog && !activeDialog.open) activeDialog = null;
      syncCursorLayer();
    });
    dialogObserver.observe(document.body, { attributes: true, attributeFilter: ["open"], childList: true, subtree: true });
    syncCursorLayer();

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

  function initCircuitLab() {
    const dialog = document.querySelector("#circuit-modal");
    const bugDialog = document.querySelector("#bug-arena-modal");
    const openButton = document.querySelector("[data-circuit-open]");
    if (!dialog || !openButton) return;

    const closeButton = dialog.querySelector("[data-circuit-close]");
    const resetButton = dialog.querySelector("[data-circuit-reset]");
    const nextButton = dialog.querySelector("[data-circuit-next]");
    const levelLabel = dialog.querySelector("#circuit-level-label");
    const progress = dialog.querySelector("#circuit-progress");
    const progressFill = dialog.querySelector("#circuit-progress-fill");
    const hint = dialog.querySelector("#circuit-hint");
    const expression = dialog.querySelector("#circuit-expression");
    const diagram = dialog.querySelector("#circuit-diagram");
    const led = dialog.querySelector("[data-circuit-led]");
    const outputLabel = dialog.querySelector("#circuit-output-label");
    const status = dialog.querySelector("#circuit-status");
    const inputButtons = [...dialog.querySelectorAll("[data-circuit-input]")];
    if (!closeButton || !resetButton || !nextButton || !levelLabel || !progress || !progressFill
      || !hint || !expression || !diagram || !led || !outputLabel || !status || !inputButtons.length) return;

    const levels = [
      {
        hint: "AND: both inputs must be HIGH (1) for the LED to turn on.",
        expression: "Y = A AND B",
        inputs: ["A", "B"],
        diagram: '<text class="circuit-svg-label" x="14" y="52">A</text><path class="circuit-wire" data-wire="A" d="M30 52 H120"/><text class="circuit-svg-label" x="14" y="112">B</text><path class="circuit-wire" data-wire="B" d="M30 112 H120"/><rect class="circuit-gate" x="120" y="34" width="92" height="96" rx="8"/><text class="circuit-gate-label" x="166" y="82">AND</text><path class="circuit-wire" data-wire="OUT" d="M212 82 H348"/><circle class="circuit-node" data-wire="OUT" cx="348" cy="82" r="4"/><text class="circuit-svg-label" x="354" y="82">Y</text>',
        signals: ({ A, B }) => ({ A, B, OUT: A && B })
      },
      {
        hint: "XOR: the output is HIGH only when the two inputs differ.",
        expression: "Y = A XOR B",
        inputs: ["A", "B"],
        diagram: '<text class="circuit-svg-label" x="14" y="52">A</text><path class="circuit-wire" data-wire="A" d="M30 52 H120"/><text class="circuit-svg-label" x="14" y="112">B</text><path class="circuit-wire" data-wire="B" d="M30 112 H120"/><rect class="circuit-gate" x="120" y="34" width="92" height="96" rx="8"/><text class="circuit-gate-label" x="166" y="82">XOR</text><path class="circuit-wire" data-wire="OUT" d="M212 82 H348"/><circle class="circuit-node" data-wire="OUT" cx="348" cy="82" r="4"/><text class="circuit-svg-label" x="354" y="82">Y</text>',
        signals: ({ A, B }) => ({ A, B, OUT: A !== B })
      },
      {
        hint: "(A AND B) OR C: turn on both A and B, or turn on C.",
        expression: "Y = (A AND B) OR C",
        inputs: ["A", "B", "C"],
        diagram: '<text class="circuit-svg-label" x="8" y="43">A</text><path class="circuit-wire" data-wire="A" d="M24 43 H108"/><text class="circuit-svg-label" x="8" y="69">B</text><path class="circuit-wire" data-wire="B" d="M24 69 H108"/><rect class="circuit-gate" x="108" y="24" width="80" height="62" rx="8"/><text class="circuit-gate-label" x="148" y="55">AND</text><path class="circuit-wire" data-wire="AB" d="M188 55 H207 V72 H224"/><text class="circuit-svg-label" x="8" y="140">C</text><path class="circuit-wire" data-wire="C" d="M24 136 H207 V100 H224"/><rect class="circuit-gate" x="224" y="48" width="76" height="76" rx="8"/><text class="circuit-gate-label" x="262" y="86">OR</text><path class="circuit-wire" data-wire="OUT" d="M300 86 H350"/><circle class="circuit-node" data-wire="OUT" cx="350" cy="86" r="4"/><text class="circuit-svg-label" x="356" y="86">Y</text>',
        signals: ({ A, B, C }) => {
          const AB = A && B;
          return { A, B, C, AB, OUT: AB || C };
        }
      },
      {
        hint: "A AND (NOT B): A must be HIGH while B is LOW.",
        expression: "Y = A AND (NOT B)",
        inputs: ["A", "B"],
        diagram: '<text class="circuit-svg-label" x="8" y="66">A</text><path class="circuit-wire" data-wire="A" d="M24 66 H218"/><text class="circuit-svg-label" x="8" y="139">B</text><path class="circuit-wire" data-wire="B" d="M24 136 H110"/><rect class="circuit-gate" x="110" y="115" width="62" height="42" rx="7"/><text class="circuit-gate-label" x="141" y="136">NOT</text><circle class="circuit-node" data-wire="NB" cx="178" cy="136" r="4"/><path class="circuit-wire" data-wire="NB" d="M182 136 H198 V100 H218"/><rect class="circuit-gate" x="218" y="42" width="86" height="82" rx="8"/><text class="circuit-gate-label" x="261" y="83">AND</text><path class="circuit-wire" data-wire="OUT" d="M304 83 H350"/><circle class="circuit-node" data-wire="OUT" cx="350" cy="83" r="4"/><text class="circuit-svg-label" x="356" y="83">Y</text>',
        signals: ({ A, B }) => {
          const NB = !B;
          return { A, B, NB, OUT: A && NB };
        }
      },
      {
        hint: "(A XOR B) AND (NOT C): A and B must differ, while C is LOW.",
        expression: "Y = (A XOR B) AND (NOT C)",
        inputs: ["A", "B", "C"],
        diagram: '<text class="circuit-svg-label" x="8" y="42">A</text><path class="circuit-wire" data-wire="A" d="M24 42 H100"/><text class="circuit-svg-label" x="8" y="66">B</text><path class="circuit-wire" data-wire="B" d="M24 66 H100"/><rect class="circuit-gate" x="100" y="22" width="82" height="64" rx="8"/><text class="circuit-gate-label" x="141" y="54">XOR</text><path class="circuit-wire" data-wire="X" d="M182 54 H200 V75 H220"/><text class="circuit-svg-label" x="8" y="143">C</text><path class="circuit-wire" data-wire="C" d="M24 138 H100"/><rect class="circuit-gate" x="100" y="116" width="65" height="44" rx="7"/><text class="circuit-gate-label" x="132" y="138">NOT</text><circle class="circuit-node" data-wire="NC" cx="171" cy="138" r="4"/><path class="circuit-wire" data-wire="NC" d="M175 138 H198 V106 H220"/><rect class="circuit-gate" x="220" y="56" width="84" height="76" rx="8"/><text class="circuit-gate-label" x="262" y="94">AND</text><path class="circuit-wire" data-wire="OUT" d="M304 94 H350"/><circle class="circuit-node" data-wire="OUT" cx="350" cy="94" r="4"/><text class="circuit-svg-label" x="356" y="94">Y</text>',
        signals: ({ A, B, C }) => {
          const X = A !== B;
          const NC = !C;
          return { A, B, C, X, NC, OUT: X && NC };
        }
      }
    ];
    const values = { A: 0, B: 0, C: 0 };
    let levelIndex = 0;

    function renderLevel() {
      const level = levels[levelIndex];
      const signals = level.signals(values);
      const isSolved = Boolean(signals.OUT);
      levelLabel.textContent = `LEVEL ${levelIndex + 1} / ${levels.length}`;
      progress.setAttribute("aria-valuenow", String(levelIndex + 1));
      progressFill.style.width = `${((levelIndex + 1) / levels.length) * 100}%`;
      hint.textContent = level.hint;
      expression.textContent = level.expression;
      diagram.innerHTML = level.diagram;
      diagram.setAttribute("aria-label", `${level.expression} circuit diagram`);
      inputButtons.forEach((button) => {
        const key = button.dataset.circuitInput;
        const value = values[key];
        button.hidden = !level.inputs.includes(key);
        button.setAttribute("aria-checked", String(Boolean(value)));
        button.setAttribute("aria-label", `Input ${key}: ${value}`);
        const valueLabel = dialog.querySelector(`[data-circuit-value="${key}"]`);
        if (valueLabel) valueLabel.textContent = String(value);
      });
      diagram.querySelectorAll("[data-wire]").forEach((wire) => {
        const isOn = Boolean(signals[wire.dataset.wire]);
        wire.classList.toggle("signal-on", isOn);
        wire.classList.toggle("signal-off", !isOn);
      });
      led.classList.toggle("is-lit", isSolved);
      outputLabel.textContent = `OUTPUT ${Number(isSolved)}`;
      status.textContent = isSolved
        ? "Circuit solved — the target LED is on."
        : "Adjust the switches until the output reaches 1.";
      status.classList.toggle("is-solved", isSolved);
      nextButton.hidden = !isSolved;
      nextButton.textContent = levelIndex === levels.length - 1 ? "Play Again" : "Next Level →";
    }

    function resetInputs() {
      values.A = 0;
      values.B = 0;
      values.C = 0;
      renderLevel();
    }

    inputButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const key = button.dataset.circuitInput;
        values[key] = values[key] ? 0 : 1;
        renderLevel();
      });
    });
    resetButton.addEventListener("click", resetInputs);
    nextButton.addEventListener("click", () => {
      levelIndex = levelIndex === levels.length - 1 ? 0 : levelIndex + 1;
      resetInputs();
    });
    openButton.addEventListener("click", () => {
      if (dialog.open) return;
      if (bugDialog?.open) bugDialog.close();
      dialog.showModal();
      closeButton.focus({ preventScroll: true });
    });
    closeButton.addEventListener("click", () => dialog.close());
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && dialog.open) {
        event.preventDefault();
        dialog.close();
      }
    });
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
    renderLevel();
  }

  function initBugArena() {
    const dialog = document.querySelector("#bug-arena-modal");
    const openButton = document.querySelector("[data-bug-open]");
    if (!dialog || !openButton) return;

    const closeButton = dialog.querySelector("[data-bug-close]");
    const grid = dialog.querySelector("#bug-grid");
    const levelLabel = dialog.querySelector("#bug-level-label");
    const progress = dialog.querySelector("#bug-progress");
    const progressFill = dialog.querySelector("#bug-progress-fill");
    const hint = dialog.querySelector("#bug-hint");
    const directionLabel = dialog.querySelector("#bug-direction-label");
    const workspace = dialog.querySelector("#bug-workspace");
    const stepIndicator = dialog.querySelector("#bug-step-indicator");
    const status = dialog.querySelector("#bug-status");
    const runButton = dialog.querySelector("[data-bug-run]");
    const stepButton = dialog.querySelector("[data-bug-step]");
    const clearButton = dialog.querySelector("[data-bug-clear]");
    const nextButton = dialog.querySelector("[data-bug-next]");
    const blockButtons = [...dialog.querySelectorAll("[data-bug-command]")];
    if (!closeButton || !grid || !levelLabel || !progress || !progressFill || !hint
      || !directionLabel || !workspace || !stepIndicator || !status || !runButton
      || !stepButton || !clearButton || !nextButton || !blockButtons.length) return;

    const directions = ["NORTH", "EAST", "SOUTH", "WEST"];
    const directionArrows = ["↑", "→", "↓", "←"];
    const movement = [[-1, 0], [0, 1], [1, 0], [0, -1]];
    const commandLabels = {
      move: "MOVE FORWARD",
      left: "TURN LEFT",
      right: "TURN RIGHT",
      paint: "PAINT TILE",
      repeat: "REPEAT 3X"
    };
    const levels = [
      {
        hint: "Paint your starting tile, then move east and paint two more in a row.",
        start: { row: 4, column: 1, direction: 1 },
        targets: [[4, 1], [4, 2], [4, 3]]
      },
      {
        hint: "Build an L: paint three tiles across, turn left, move once, and paint.",
        start: { row: 3, column: 1, direction: 1 },
        targets: [[3, 1], [3, 2], [3, 3], [2, 3]]
      },
      {
        hint: "Trace a 2 × 2 square clockwise. Paint each tile and turn at the corners.",
        start: { row: 2, column: 2, direction: 1 },
        targets: [[2, 2], [2, 3], [3, 3], [3, 2]]
      },
      {
        hint: "Repeat 3x runs a move-and-paint cycle. Start just west of the target row.",
        start: { row: 1, column: 1, direction: 1 },
        targets: [[1, 2], [1, 3], [1, 4]]
      }
    ];
    let levelIndex = 0;
    let row = 0;
    let column = 0;
    let direction = 0;
    let program = [];
    let nextStep = 0;
    let runningIndex = -1;
    let painted = new Set();
    let targetCells = new Set();
    let statusMessage = "";
    let isRunning = false;
    let isSolved = false;
    let runVersion = 0;

    function currentLevel() {
      return levels[levelIndex];
    }

    function cellKey(cellRow, cellColumn) {
      return `${cellRow},${cellColumn}`;
    }

    function renderStatus() {
      status.textContent = statusMessage;
      status.classList.toggle("is-complete", isSolved);
    }

    function renderBoard() {
      const bugPosition = cellKey(row, column);
      grid.replaceChildren();
      for (let cellRow = 0; cellRow < 6; cellRow += 1) {
        for (let cellColumn = 0; cellColumn < 6; cellColumn += 1) {
          const key = cellKey(cellRow, cellColumn);
          const isTarget = targetCells.has(key);
          const isPainted = painted.has(key);
          const hasBug = key === bugPosition;
          const cell = document.createElement("div");
          cell.className = "bug-cell";
          cell.setAttribute("role", "gridcell");
          cell.dataset.row = String(cellRow);
          cell.dataset.column = String(cellColumn);
          if (isTarget) cell.classList.add("is-target");
          if (isPainted) cell.classList.add("is-painted");
          const state = [
            `row ${cellRow + 1}, column ${cellColumn + 1}`,
            isTarget ? "target tile" : "",
            isPainted ? "painted" : "",
            hasBug ? `bug facing ${directions[direction].toLowerCase()}` : ""
          ].filter(Boolean).join(", ");
          cell.setAttribute("aria-label", state);
          if (isTarget) {
            const targetDot = document.createElement("span");
            targetDot.className = "bug-target-dot";
            targetDot.setAttribute("aria-hidden", "true");
            cell.append(targetDot);
          }
          if (hasBug) {
            const bug = document.createElement("span");
            const glyph = document.createElement("span");
            const arrow = document.createElement("span");
            bug.className = "bug-sprite";
            bug.setAttribute("aria-hidden", "true");
            glyph.className = "bug-glyph";
            glyph.textContent = "🐞";
            arrow.className = "bug-direction";
            arrow.textContent = directionArrows[direction];
            bug.append(glyph, arrow);
            cell.append(bug);
          }
          grid.append(cell);
        }
      }
      directionLabel.textContent = `FACING ${directions[direction]}`;
    }

    function renderWorkspace() {
      workspace.replaceChildren();
      program.forEach((command, index) => {
        const item = document.createElement("li");
        const button = document.createElement("button");
        const number = document.createElement("span");
        const label = document.createElement("span");
        const remove = document.createElement("span");
        button.type = "button";
        button.className = "bug-queued-block";
        button.classList.toggle("is-current", index === runningIndex);
        button.setAttribute("aria-label", `Remove ${commandLabels[command]} block ${index + 1}`);
        number.className = "bug-queue-index";
        number.textContent = String(index + 1).padStart(2, "0");
        label.className = "bug-command-name";
        label.textContent = commandLabels[command];
        remove.className = "bug-remove-mark";
        remove.setAttribute("aria-hidden", "true");
        remove.textContent = "×";
        button.append(number, label, remove);
        button.addEventListener("click", () => {
          if (isRunning) return;
          program.splice(index, 1);
          resetBoard("Block removed. Run the program to try again.");
        });
        item.append(button);
        workspace.append(item);
      });
      stepIndicator.textContent = `${Math.min(nextStep, program.length)} / ${program.length}`;
    }

    function renderControls() {
      blockButtons.forEach((button) => {
        button.disabled = isRunning || isSolved || program.length >= 24;
      });
      runButton.disabled = isRunning || isSolved || nextStep >= program.length;
      runButton.textContent = isRunning ? "Running..." : "Run Code";
      stepButton.disabled = isRunning || isSolved || nextStep >= program.length;
      clearButton.disabled = isRunning;
      nextButton.hidden = !isSolved;
      nextButton.disabled = isRunning;
      nextButton.textContent = levelIndex === levels.length - 1 ? "Play Again" : "Next Level →";
    }

    function render() {
      const level = currentLevel();
      levelLabel.textContent = `LEVEL ${levelIndex + 1} / ${levels.length}`;
      progress.setAttribute("aria-valuenow", String(levelIndex + 1));
      progressFill.style.width = `${((levelIndex + 1) / levels.length) * 100}%`;
      hint.textContent = level.hint;
      renderBoard();
      renderWorkspace();
      renderControls();
      renderStatus();
    }

    function resetBoard(message) {
      const start = currentLevel().start;
      row = start.row;
      column = start.column;
      direction = start.direction;
      painted = new Set();
      nextStep = 0;
      runningIndex = -1;
      isSolved = false;
      statusMessage = message;
      render();
    }

    function loadLevel(index) {
      levelIndex = index;
      targetCells = new Set(currentLevel().targets.map(([cellRow, cellColumn]) => cellKey(cellRow, cellColumn)));
      program = [];
      resetBoard("Queue blocks, then run your code.");
    }

    function moveForward() {
      const [rowOffset, columnOffset] = movement[direction];
      const nextRow = row + rowOffset;
      const nextColumn = column + columnOffset;
      if (nextRow < 0 || nextRow >= 6 || nextColumn < 0 || nextColumn >= 6) {
        statusMessage = "The bug reached the arena edge. Clear and try a different sequence.";
        return false;
      }
      row = nextRow;
      column = nextColumn;
      return true;
    }

    function checkForCompletion() {
      if (painted.size !== targetCells.size || [...targetCells].some((target) => !painted.has(target))) return false;
      isSolved = true;
      statusMessage = levelIndex === levels.length - 1
        ? "Pattern complete! You cleared Bug Arena."
        : "Pattern complete! The target tiles are all painted.";
      return true;
    }

    async function executeNextInstruction(token) {
      if (token !== runVersion || nextStep >= program.length || isSolved) return false;
      const command = program[nextStep];
      runningIndex = nextStep;
      nextStep += 1;
      renderWorkspace();

      if (command === "repeat") {
        for (let cycle = 0; cycle < 3; cycle += 1) {
          if (token !== runVersion) return false;
          if (!moveForward()) {
            render();
            return false;
          }
          painted.add(cellKey(row, column));
          if (checkForCompletion()) break;
          renderBoard();
          await new Promise((resolve) => window.setTimeout(resolve, 120));
        }
      } else if (command === "move") {
        if (!moveForward()) {
          render();
          return false;
        }
      } else if (command === "left") {
        direction = (direction + 3) % 4;
      } else if (command === "right") {
        direction = (direction + 1) % 4;
      } else if (command === "paint") {
        painted.add(cellKey(row, column));
      }

      if (token !== runVersion) return false;
      checkForCompletion();
      if (!isSolved && nextStep >= program.length) {
        statusMessage = "Program ended. Clear or edit the sequence, then run it again.";
      } else if (!isSolved) {
        statusMessage = `Ran ${commandLabels[command].toLowerCase()}.`;
      }
      runningIndex = -1;
      render();
      return true;
    }

    async function runCode() {
      if (isRunning || isSolved || nextStep >= program.length) return;
      const token = ++runVersion;
      isRunning = true;
      renderControls();
      while (token === runVersion && nextStep < program.length && !isSolved) {
        const completed = await executeNextInstruction(token);
        if (!completed || isSolved) break;
        await new Promise((resolve) => window.setTimeout(resolve, 240));
      }
      if (token !== runVersion) return;
      isRunning = false;
      runningIndex = -1;
      render();
    }

    async function stepCode() {
      if (isRunning || isSolved || nextStep >= program.length) return;
      const token = ++runVersion;
      isRunning = true;
      renderControls();
      await executeNextInstruction(token);
      if (token !== runVersion) return;
      isRunning = false;
      runningIndex = -1;
      render();
    }

    function stopExecution() {
      runVersion += 1;
      isRunning = false;
      runningIndex = -1;
      renderWorkspace();
      renderControls();
    }

    blockButtons.forEach((button) => {
      button.addEventListener("click", () => {
        if (isRunning || isSolved || program.length >= 24) return;
        program.push(button.dataset.bugCommand);
        resetBoard("Block queued. Run the program or step through it.");
      });
    });
    runButton.addEventListener("click", runCode);
    stepButton.addEventListener("click", stepCode);
    clearButton.addEventListener("click", () => {
      if (isRunning) return;
      program = [];
      resetBoard("Program cleared. Queue blocks to try again.");
    });
    nextButton.addEventListener("click", () => {
      if (!isSolved || isRunning) return;
      loadLevel((levelIndex + 1) % levels.length);
    });
    openButton.addEventListener("click", () => {
      if (dialog.open) return;
      const circuitDialog = document.querySelector("#circuit-modal");
      if (circuitDialog?.open) circuitDialog.close();
      dialog.showModal();
      closeButton.focus({ preventScroll: true });
    });
    closeButton.addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", stopExecution);
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && dialog.open) {
        event.preventDefault();
        dialog.close();
      }
    });
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });

    loadLevel(0);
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

  initThemeSwitcher();
  initPCBCanvas();
  initCursor();
  initCardEffects();
  initScrollReveal();
  initTypingEffect();
  initCircuitLab();
  initBugArena();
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
