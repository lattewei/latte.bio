// Bottom-of-page shore: perspective ASCII sea.
// ?t=N freezes a single frame at simulated time N seconds (for screenshots).
(() => {
  const root = document.querySelector(".shore");
  if (!root) return;
  const pre = root.querySelector(".shore-ascii");
  if (!pre) return;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const RAMP = " .:~=+*#%@";
  const FRAME_MS = 70;
  const TAU = Math.PI * 2;

  // Depth range of the water plane, from the bottom edge (near) to the top
  // edge (far). Rows are spaced in screen space, which maps to 1/z on the sea.
  const Z_NEAR = 0.82;
  const Z_FAR = 7.5;
  const INV_NEAR = 1 / Z_NEAR;
  const INV_FAR = 1 / Z_FAR;
  const SPREAD = 3;
  const CAM_HEIGHT = 1.5;

  // Directional wave trains (angle from the view axis, wavelength, amplitude,
  // phase speed, phase offset). Mostly moving toward the viewer.
  const WAVE_DEFS = [
    { ang: 0.18, len: 4.6, amp: 0.36, spd: 0.9, ph: 0.0 },
    { ang: -0.5, len: 3.1, amp: 0.22, spd: 0.8, ph: 2.1 },
    { ang: 0.55, len: 2.1, amp: 0.13, spd: 0.7, ph: 4.0 },
    { ang: -1.05, len: 1.4, amp: 0.075, spd: 0.55, ph: 1.2 },
    { ang: 1.7, len: 0.9, amp: 0.042, spd: 0.45, ph: 3.3 },
    { ang: -2.1, len: 0.58, amp: 0.022, spd: 0.38, ph: 5.0 },
  ];
  const WAVES = WAVE_DEFS.map((w) => {
    const k = TAU / w.len;
    return {
      kx: k * Math.sin(w.ang),
      kz: k * Math.cos(w.ang),
      amp: w.amp,
      omega: k * w.spd,
      ph: w.ph,
    };
  });
  const TOTAL_AMP = WAVES.reduce((sum, w) => sum + w.amp, 0);

  // Light from behind and above the viewer, like a moonlit night sky.
  const LLEN = Math.hypot(-0.25, 0.8, -0.55);
  const LX = -0.25 / LLEN;
  const LY = 0.8 / LLEN;
  const LZ = -0.55 / LLEN;

  const seekParam = new URLSearchParams(location.search).get("t");
  const seek = seekParam !== null && Number.isFinite(Number(seekParam)) ? Number(seekParam) : null;

  let cols = 0;
  let rows = 0;
  let cw = 6;
  let lh = 10;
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
    cw = probe.getBoundingClientRect().width / 64 || fontSize * 0.6;
    lh = parseFloat(style.lineHeight) || fontSize;
    cols = Math.max(1, Math.floor(root.clientWidth / cw));
    rows = Math.max(1, Math.floor(root.clientHeight / lh));
    if (grid.length !== rows || (grid[0] && grid[0].length !== cols)) {
      grid = Array.from({ length: rows }, () => new Array(cols).fill(" "));
    }
    for (let r = 0; r < rows; r++) grid[r].fill(" ");
  }

  function glyph(lum) {
    if (lum <= 0.04) return " ";
    const idx = Math.floor(lum * (RAMP.length - 1) + 0.5);
    return RAMP[Math.min(RAMP.length - 1, Math.max(0, idx))];
  }

  // Fade wave components out before they get smaller than the cell grid can
  // resolve, which keeps the horizon calm instead of aliased.
  function lod(step) {
    if (step <= 0.8) return 1;
    if (step >= 2.2) return 0;
    const k = (step - 0.8) / 1.4;
    return 1 - k * k * (3 - 2 * k);
  }

  function render(time) {
    if (cols < 1 || rows < 1) return;
    const invSpan = INV_NEAR - INV_FAR;

    for (let r = 0; r < rows; r++) {
      const t = (r + 0.5) / rows;
      const z = 1 / (INV_FAR + t * invSpan);
      const dzPerRow = (z * z * invSpan) / rows;
      const dxPerCol = (z * SPREAD) / cols;
      const tone = 0.72 + 0.28 * t;

      // Per-row component attenuation against the sampling footprint.
      const waveLod = new Array(WAVES.length);
      for (let i = 0; i < WAVES.length; i++) {
        const w = WAVES[i];
        const step = Math.hypot(w.kx * dxPerCol, w.kz * dzPerRow);
        waveLod[i] = lod(step);
      }

      let line = "";
      for (let c = 0; c < cols; c++) {
        const u = (c + 0.5) / cols - 0.5;
        const x = u * z * SPREAD;

        let h = 0;
        let hx = 0;
        let hz = 0;
        for (let i = 0; i < WAVES.length; i++) {
          const fade = waveLod[i];
          if (fade <= 0) continue;
          const w = WAVES[i];
          const phase = w.kx * x + w.kz * z - w.omega * time + w.ph;
          const s = Math.sin(phase);
          const cs = Math.cos(phase);
          const a = w.amp * fade;
          // Slightly peaked crests and flatter troughs.
          h += a * (s + 0.18 * s * s);
          hx += a * w.kx * (cs + 0.36 * s * cs);
          hz += a * w.kz * (cs + 0.36 * s * cs);
        }

        // Surface normal from wave slopes.
        const nInv = 1 / Math.sqrt(hx * hx + 1 + hz * hz);
        const nx = -hx * nInv;
        const ny = nInv;
        const nz = -hz * nInv;

        // Diffuse light and view-dependent sheen.
        const diff = Math.max(0, nx * LX + ny * LY + nz * LZ);

        const vLen = Math.sqrt(x * x + CAM_HEIGHT * CAM_HEIGHT + z * z);
        const vx = -x / vLen;
        const vy = CAM_HEIGHT / vLen;
        const vz = -z / vLen;
        const ndv = Math.max(0, nx * vx + ny * vy + nz * vz);
        const fres = Math.pow(1 - ndv, 4);

        // Specular glints from facets angled toward the light.
        let hxH = LX + vx;
        let hyH = LY + vy;
        let hzH = LZ + vz;
        const hInv = 1 / Math.sqrt(hxH * hxH + hyH * hyH + hzH * hzH);
        const ndh = Math.max(0, (nx * hxH + ny * hyH + nz * hzH) * hInv);
        const spec = Math.pow(ndh, 44);

        // Foam on the highest crests.
        const crest = Math.max(0, h / TOTAL_AMP);
        const foam = Math.pow(crest, 2.8);

        let lum = (0.78 * diff + 0.22 * fres - 0.47) * 1.9;
        lum += 1.3 * spec + 0.55 * foam;
        lum *= tone;
        line += glyph(lum);
      }
      grid[r] = line.replace(/\s+$/, "");
    }
    pre.textContent = grid.join("\n");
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
