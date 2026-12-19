/* EQ wordmark: vertical bars whose heights trace the word "latte",
   animated like a live audio equalizer. */
(function () {
  var canvas = document.querySelector("canvas.wordmark");
  if (!canvas) return;

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ctx = canvas.getContext("2d");
  var word = canvas.getAttribute("data-word") || "latte";
  var bars = [];
  var W = 0;
  var H = 0;
  var dpr = 1;
  var t = 0;
  var mouse = { x: -9999 };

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

    var off = document.createElement("canvas");
    off.width = W;
    off.height = H;
    var octx = off.getContext("2d");
    var size = Math.min(H * 1.05, W / (word.length * 0.62));
    octx.font = "700 " + size + "px Inter, system-ui, sans-serif";
    octx.textAlign = "center";
    octx.textBaseline = "alphabetic";
    octx.fillStyle = "#000";
    octx.fillText(word, W / 2, H * 0.92);

    var data = octx.getImageData(0, 0, W, H).data;
    var step = Math.max(4, Math.round(W / 220));
    var barW = step * 0.62;
    bars = [];
    for (var x = 0; x < W; x += step) {
      var top = -1;
      var bottom = -1;
      for (var y = 0; y < H; y++) {
        if (data[(y * W + x) * 4 + 3] > 110) {
          if (top < 0) top = y;
          bottom = y;
        }
      }
      if (top < 0) continue;
      var h = bottom - top;
      bars.push({
        x: x + step / 2,
        baseH: h,
        y0: bottom,
        phase: Math.random() * Math.PI * 2,
        speed: 1.6 + Math.random() * 2.4,
      });
    }
    draw();
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = color();
    var influence = 130;
    for (var i = 0; i < bars.length; i++) {
      var b = bars[i];
      var dx = Math.abs(b.x - mouse.x);
      var glow = 0;
      if (dx < influence) glow = 1 - dx / influence;
      var bounce = reduce ? 1 : 0.82 + 0.18 * Math.sin(t * b.speed + b.phase + b.x * 0.045);
      var h = b.baseH * bounce * (1 + glow * 0.55);
      var a = Math.min(1, 0.88 + glow * 0.12);
      ctx.globalAlpha = a;
      ctx.fillRect(b.x - barW / 2, b.y0 - h, barW, h);
    }
    ctx.globalAlpha = 1;
  }

  var barW = 6;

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
