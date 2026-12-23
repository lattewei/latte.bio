// Click plop: subtle ripple and synthesized water-drop sound on empty space.
(() => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const NON_EMPTY =
    "a, button, input, textarea, select, option, label, summary, img, video, audio, canvas, iframe, [role='button'], [role='link'], [contenteditable='true']";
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
    plop.innerHTML =
      '<span class="plop-ring"></span><span class="plop-ring plop-ring--late"></span><span class="plop-core"></span>';
    document.body.appendChild(plop);
    window.setTimeout(() => plop.remove(), 760);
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
