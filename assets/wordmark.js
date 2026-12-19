/* Full-width live EQ banner: animated bars, no text.
   Bars breathe with layered sines and swell near the pointer. */
(function () {
  var canvas = document.querySelector("canvas.wordmark");
  if (!canvas) return;

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ctx = canvas.getContext("2d");
  var bars = [];
  var W = 0;
  var H = 0;
  var dpr = 1;
  var t = 0;
  var mouse = { x: -9999 };
  var barW = 6;

  function color() {
    return getComputedStyle(canvas).color || "#000";
  }

  function build() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    if (!W || !H) return;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var step = Math.max(4, Math.round(W / 260));
    barW = step * 0.58;
    bars = [];
    for (var x = 0; x < W; x += step) {
      bars.push({
        x: x + step / 2,
        phase: Math.random() * Math.PI * 2,
        speed: 0.7 + Math.random() * 1.1,
        wobble: 0.5 + Math.random() * 0.5,
      });
    }
    draw();
  }

  function heightAt(b) {
    // layered sines -> organic waveform, not a plain sine
    var u = b.x / W;
    var n =
      0.55 * Math.sin(t * b.speed + b.phase + u * 9) +
      0.3 * Math.sin(t * b.speed * 1.7 + b.phase * 2 + u * 23) +
      0.15 * Math.sin(t * b.speed * 2.9 + u * 41);
    return H * (0.08 + 0.3 * (0.5 + 0.5 * n) * b.wobble);
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = color();
    var influence = 150;
    for (var i = 0; i < bars.length; i++) {
      var b = bars[i];
      var dx = Math.abs(b.x - mouse.x);
      var glow = 0;
      if (dx < influence) glow = 1 - dx / influence;
      var h = heightAt(b) * (1 + glow * 1.6);
      if (h > H) h = H;
      ctx.globalAlpha = Math.min(1, 0.55 + glow * 0.45);
      ctx.fillRect(b.x - barW / 2, H - h, barW, h);
    }
    ctx.globalAlpha = 1;
  }

  function frame() {
    t += 0.033;
    draw();
    if (!reduce) window.requestAnimationFrame(frame);
  }

  canvas.addEventListener("pointermove", function (e) {
    var rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
  });
  canvas.addEventListener("pointerleave", function () {
    mouse.x = -9999;
  });

  var resizeTimer = 0;
  window.addEventListener("resize", function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(build, 150);
  });

  function start() {
    build();
    if (!reduce) window.requestAnimationFrame(frame);
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(start);
  } else {
    start();
  }
})();
