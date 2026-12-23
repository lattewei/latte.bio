// Click plop: tiny cartoon burst of white strokes on empty space, with a soft plop sound.
(() => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const NON_EMPTY =
    "a, button, input, textarea, select, option, label, summary, img, video, audio, canvas, iframe, [role='button'], [role='link'], [contenteditable='true']";
  const TAU = Math.PI * 2;
  let audioCtx = null;

  function playPlop() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      if (!audioCtx) audioCtx = new AudioCtx();
      if (audioCtx.state === "suspended") audioCtx.resume();

      const t = audioCtx.currentTime;
      const master = audioCtx.createGain();
      master.gain.value = 0.55;
      master.connect(audioCtx.destination);

      // Low body: quick downward pitch bend.
      const body = audioCtx.createOscillator();
      const bodyGain = audioCtx.createGain();
      body.type = "sine";
      body.frequency.setValueAtTime(330, t);
      body.frequency.exponentialRampToValueAtTime(105, t + 0.12);
      bodyGain.gain.setValueAtTime(0.0001, t);
      bodyGain.gain.exponentialRampToValueAtTime(0.17, t + 0.006);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.21);
      body.connect(bodyGain).connect(master);
      body.start(t);
      body.stop(t + 0.24);

      // Small bubble chirp on top.
      const chirp = audioCtx.createOscillator();
      const chirpGain = audioCtx.createGain();
      chirp.type = "sine";
      chirp.frequency.setValueAtTime(540, t + 0.012);
      chirp.frequency.exponentialRampToValueAtTime(920, t + 0.075);
      chirpGain.gain.setValueAtTime(0.0001, t + 0.012);
      chirpGain.gain.exponentialRampToValueAtTime(0.055, t + 0.02);
      chirpGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.135);
      chirp.connect(chirpGain).connect(master);
      chirp.start(t + 0.012);
      chirp.stop(t + 0.16);

      window.setTimeout(() => master.disconnect(), 400);
    } catch (error) {
      // Audio is a bonus; the visual still works.
    }
  }

  function createPlop(x, y) {
    const plop = document.createElement("span");
    plop.className = "plop";
    plop.setAttribute("aria-hidden", "true");
    plop.style.left = x + "px";
    plop.style.top = y + "px";

    const count = 9 + Math.floor(Math.random() * 3);
    const baseAngle = Math.random() * TAU;
    const particles = [];

    for (let i = 0; i < count; i += 1) {
      const streak = document.createElement("i");
      streak.className = "plop-streak";

      const angle = baseAngle + (i / count) * TAU + (Math.random() - 0.5) * 0.5;
      const speed = 100 + Math.random() * 80;
      const length = 5 + Math.random() * 3;
      streak.style.width = length.toFixed(1) + "px";
      streak.style.left = (-length / 2).toFixed(1) + "px";
      streak.style.opacity = "0.9";
      streak.style.transform = `translate(0px, 0px) rotate(${angle.toFixed(2)}rad)`;
      plop.appendChild(streak);

      particles.push({
        el: streak,
        x: 0,
        y: 0,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        duration: 0.45 + Math.random() * 0.18,
        age: 0,
      });
    }

    document.body.appendChild(plop);
    const removeTimer = window.setTimeout(() => plop.remove(), 900);

    let last = performance.now();
    function frame(now) {
      if (!plop.isConnected) {
        window.clearTimeout(removeTimer);
        return;
      }

      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      const drag = Math.exp(-3.4 * dt);
      let alive = false;

      for (const p of particles) {
        p.age += dt;
        if (p.age >= p.duration) {
          if (p.el.style.opacity !== "0") p.el.style.opacity = "0";
          continue;
        }

        alive = true;
        p.vx *= drag;
        p.vy = p.vy * drag + 560 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        const progress = p.age / p.duration;
        const opacity = progress < 0.5 ? 0.9 : Math.max(0, 0.9 * (1 - (progress - 0.5) / 0.5));
        const angle = Math.atan2(p.vy, p.vx);
        p.el.style.opacity = opacity.toFixed(2);
        p.el.style.transform =
          `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) rotate(${angle.toFixed(2)}rad)`;
      }

      if (alive) {
        window.requestAnimationFrame(frame);
      } else {
        window.clearTimeout(removeTimer);
        plop.remove();
      }
    }

    window.requestAnimationFrame(frame);
  }

  document.addEventListener("click", (event) => {
    if (event.button !== 0 || event.defaultPrevented) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (reducedMotion.matches) return;

    const target = event.target instanceof Element ? event.target : null;
    if (target && target.closest(NON_EMPTY)) return;
    if (window.getSelection() && window.getSelection().toString()) return;

    createPlop(event.clientX, event.clientY);
    playPlop();
  });
})();
