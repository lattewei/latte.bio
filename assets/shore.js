// Bottom-of-page shore: animated ASCII sea.
// ?t=N freezes a single frame at simulated time N seconds (for screenshots).
(() => {
  const root = document.querySelector(".shore");
  if (!root) return;
  const pre = root.querySelector(".shore-ascii");
  if (!pre) return;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const RAMP = " .:-=+*#%@";
  const FRAME_MS = 70;
  const TAU = Math.PI * 2;
  const WAVE_T = 1 / 9;
  const GLINT_T = 1 / 8;
  // Layers are tuned for a 6:1 width:height sea; amplitudes are corrected
  // against the measured cell aspect so waves keep their shape on any viewport.
  const DESIGN_ASPECT = 6;

  const seekParam = new URLSearchParams(location.search).get("t");
  const seek = seekParam !== null && Number.isFinite(Number(seekParam)) ? Number(seekParam) : null;

  // Swell crests, far (top) to near (bottom). k/k2 are cycles per width.
  const CRESTS = [
    { base: 0.16, amp: 0.008, k: 1.97, sp: 0.85, ph: 0.2, k2: 7.1, sp2: 1.25, ph2: 1.0, dim: 0.46 },
    { base: 0.24, amp: 0.014, k: 1.68, sp: 0.95, ph: 1.7, k2: 6.2, sp2: 1.4, ph2: 2.4, dim: 0.54 },
    { base: 0.34, amp: 0.023, k: 1.43, sp: 1.05, ph: 2.9, k2: 5.3, sp2: 1.55, ph2: 0.6, dim: 0.64 },
    { base: 0.46, amp: 0.036, k: 1.19, sp: 1.15, ph: 0.9, k2: 4.4, sp2: 1.7, ph2: 1.9, dim: 0.76 },
    { base: 0.61, amp: 0.055, k: 0.96, sp: 1.25, ph: 2.2, k2: 3.5, sp2: 1.9, ph2: 3.1, dim: 0.88 },
    { base: 0.8, amp: 0.082, k: 0.77, sp: 1.35, ph: 1.2, k2: 2.8, sp2: 2.1, ph2: 0.4, dim: 1.0 },
  ];

  // Fainter ripples between the crests.
  const RIPPLES = [
    { base: 0.2, amp: 0.009, k: 2.51, sp: 1.0, ph: 0.8, k2: 7.8, sp2: 1.6, ph2: 2.0, dim: 0.32 },
    { base: 0.29, amp: 0.013, k: 2.13, sp: 1.1, ph: 2.4, k2: 6.8, sp2: 1.8, ph2: 0.3, dim: 0.4 },
    { base: 0.4, amp: 0.019, k: 1.84, sp: 1.2, ph: 1.1, k2: 5.85, sp2: 2.0, ph2: 1.5, dim: 0.5 },
    { base: 0.535, amp: 0.028, k: 1.54, sp: 1.3, ph: 2.8, k2: 4.9, sp2: 2.2, ph2: 2.9, dim: 0.62 },
    { base: 0.705, amp: 0.04, k: 1.24, sp: 1.4, ph: 0.4, k2: 3.9, sp2: 2.4, ph2: 0.9, dim: 0.76 },
  ];

  let cols = 0;
  let rows = 0;
  let ampScale = 1;
  let probe = null;
  let grid = [];
  let ready = false;
  let visible = true;
  let raf = 0;
  let lastNow = 0;
  let lastDraw = 0;
  let simTime = seek !== null ? seek : 14;

  function measure() {
    const style = getComputedStyle(pre);
    if (!probe) {
      probe = document.createElement("span");
      probe.textContent = "0".repeat(64);
      probe.style.position = "absolute";
      probe.style.visibility = "hidden";
      probe.style.pointerEvents = "none";
      probe.style.whiteSpace = "pre";
      root.appendChild(probe);
    }
    probe.style.fontFamily = style.fontFamily;
    probe.style.fontSize = style.fontSize;
    probe.style.fontWeight = style.fontWeight;
    probe.style.fontStyle = style.fontStyle;
    probe.style.letterSpacing = style.letterSpacing;
    const fontSize = parseFloat(style.fontSize) || 12;
    const cw = probe.getBoundingClientRect().width / 64 || fontSize * 0.6;
    const lh = parseFloat(style.lineHeight) || fontSize;
    cols = Math.max(1, Math.floor(root.clientWidth / cw));
    rows = Math.max(1, Math.floor(root.clientHeight / lh));
    const aspect = (cols * cw) / (rows * lh);
    ampScale = Math.max(0.55, Math.min(1.6, aspect / DESIGN_ASPECT));
    if (grid.length !== rows || (grid[0] && grid[0].length !== cols)) {
      grid = Array.from({ length: rows }, () => new Array(cols).fill(" "));
    }
    for (let r = 0; r < rows; r++) grid[r].fill(" ");
  }

  function glyph(lum) {
    if (lum <= 0.02) return " ";
    const idx = Math.floor(lum * (RAMP.length - 1) + 0.5);
    return RAMP[Math.min(RAMP.length - 1, Math.max(0, idx))];
  }

  function plot(y, col, ch) {
    if (ch === " ") return;
    const r = Math.round(y * (rows - 1));
    if (r >= 0 && r < rows) grid[r][col] = ch;
  }

  function glintPair(layer, u, time) {
    const a =
      0.5 + 0.5 * Math.sin(TAU * (layer.k2 * u - layer.sp2 * time * GLINT_T) + layer.ph2);
    const b =
      0.5 +
      0.5 *
        Math.sin(
          TAU * ((layer.k2 * 1.87 + 0.6) * u + layer.sp2 * 1.31 * time * GLINT_T) +
            layer.ph2 * 2.3 +
            1.1
        );
    return [a, b];
  }

  function drawRipple(layer, col, u, time) {
    const phase = TAU * (layer.k * u + layer.sp * time * WAVE_T) + layer.ph;
    const ampMod = 1 + 0.14 * Math.sin(phase * 0.47 + 0.6);
    const y = layer.base + layer.amp * ampScale * ampMod * Math.sin(phase);
    const [a, b] = glintPair(layer, u, time);
    const g = Math.pow(a, 1.5) * (0.45 + 0.55 * b) + 0.12 * Math.pow(b, 2);
    const lum = layer.dim * 0.48 * Math.pow(Math.min(1, g), 2);
    plot(y, col, glyph(lum));
  }

  function drawCrest(layer, col, u, time) {
    const phase = TAU * (layer.k * u + layer.sp * time * WAVE_T) + layer.ph;
    const swell = Math.sin(phase);
    const wave =
      swell +
      0.35 *
        Math.sin(TAU * (layer.k * 2.13 * u - layer.sp * 0.52 * time * WAVE_T) + layer.ph * 1.7);
    const ampMod = 1 + 0.16 * Math.sin(phase * 0.53 + layer.ph * 1.3);
    const y = layer.base + layer.amp * ampScale * ampMod * wave;
    const [a, b] = glintPair(layer, u, time);
    const g = Math.pow(a, 1.45) * (0.42 + 0.58 * b) + 0.1 * Math.pow(b, 2.5);
    const peak = Math.max(0, wave / 1.35);
    const lum = layer.dim * Math.min(1, 0.78 * Math.min(1, g) + 0.3 * peak);
    const ch = glyph(lum);
    if (ch === " ") return;
    const r = Math.round(y * (rows - 1));
    if (r < 0 || r >= rows) return;
    grid[r][col] = ch;
    if (lum > 0.56 && r + 1 < rows) {
      const under = glyph(lum * 0.42);
      if (under !== " ") grid[r + 1][col] = under;
    }
  }

  function render(time) {
    if (cols < 1 || rows < 1) return;
    for (let r = 0; r < rows; r++) grid[r].fill(" ");
    for (let i = 0; i < RIPPLES.length; i++) {
      for (let c = 0; c < cols; c++) drawRipple(RIPPLES[i], c, c / cols, time);
    }
    for (let i = 0; i < CRESTS.length; i++) {
      for (let c = 0; c < cols; c++) drawCrest(CRESTS[i], c, c / cols, time);
    }
    const lines = new Array(rows);
    for (let r = 0; r < rows; r++) lines[r] = grid[r].join("").replace(/\s+$/, "");
    pre.textContent = lines.join("\n");
  }

  function tick(now) {
    raf = 0;
    const dt = Math.min(0.1, (now - lastNow) / 1000);
    lastNow = now;
    simTime += dt;
    if (now - lastDraw >= FRAME_MS) {
      render(simTime);
      lastDraw = now;
    }
    if (ready && visible && !reduced.matches) {
      raf = requestAnimationFrame(tick);
    }
  }

  function setAnimating() {
    if (seek !== null) return;
    const should = ready && visible && !reduced.matches;
    if (should && !raf) {
      lastNow = performance.now();
      lastDraw = 0;
      raf = requestAnimationFrame(tick);
    } else if (!should && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  function refresh() {
    measure();
    if (cols < 1 || rows < 1) return;
    render(simTime);
    if (!ready) {
      ready = true;
      root.classList.add("is-ready");
    }
    setAnimating();
  }

  reduced.addEventListener?.("change", setAnimating);

  if (seek === null && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0].isIntersecting;
        setAnimating();
      },
      { rootMargin: "120px 0px" }
    );
    io.observe(root);
  }

  let resizeRaf = 0;
  function queueResize() {
    if (resizeRaf) return;
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0;
      if (!ready) return;
      measure();
      render(simTime);
    });
  }

  if ("ResizeObserver" in window) {
    new ResizeObserver(queueResize).observe(root);
  } else {
    window.addEventListener("resize", queueResize);
  }

  refresh();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (seek !== null) {
        measure();
        render(seek);
      } else {
        refresh();
      }
    });
  }
})();
