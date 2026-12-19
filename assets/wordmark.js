/* Dot/ASCII-matrix wordmark banner (othocs.com + spidey.day style):
   samples the word on an offscreen canvas, then renders it as animated
   dots that react to the pointer, some drawn as ASCII glyphs. */
(function () {
  var canvas = document.querySelector("canvas.wordmark");
  if (!canvas) return;

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ctx = canvas.getContext("2d");
  var word = canvas.getAttribute("data-word") || "latte";
  var GLYPHS = ".·:;+ matr*ox#%@".split("");
  var dots = [];
  var W = 0;
  var H = 0;
  var dpr = 1;
  var t = 0;
  var mouse = { x: -9999, y: -9999 };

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
    var size = Math.min(H * 0.82, W / (word.length * 0.74));
    octx.font = "600 " + size + "px Inter, system-ui, sans-serif";
    octx.textAlign = "center";
    octx.textBaseline = "middle";
    octx.fillStyle = "#000";
    octx.fillText(word, W / 2, H / 2 + size * 0.04);

    var data = octx.getImageData(0, 0, W, H).data;
    var gap = Math.max(5, Math.round(size / 13));
    lastGap = gap;
    dots = [];
    for (var y = 0; y < H; y += gap) {
      for (var x = 0; x < W; x += gap) {
        if (data[(y * W + x) * 4 + 3] > 110) {
          dots.push({
            x: x + gap / 2,
            y: y + gap / 2,
            r: gap * (0.14 + Math.random() * 0.12),
            phase: Math.random() * Math.PI * 2,
            speed: 0.6 + Math.random() * 1.2,
            glyph: Math.random() < 0.16 ? GLYPHS[(Math.random() * GLYPHS.length) | 0] : null,
          });
        }
      }
    }
    draw();
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = color();
    ctx.strokeStyle = color();
    var influence = 110;
    for (var i = 0; i < dots.length; i++) {
      var d = dots[i];
      var dx = d.x - mouse.x;
      var dy = d.y - mouse.y;
      var dist = Math.sqrt(dx * dx + dy * dy) || 1;
      var push = 0;
      var glow = 0;
      if (dist < influence) {
        var f = 1 - dist / influence;
        push = f * f * 14;
        glow = f;
      }
      var px = d.x + (dx / dist) * push;
      var py = d.y + (dy / dist) * push;
      var pulse = reduce ? 1 : 0.75 + 0.25 * Math.sin(t * d.speed + d.phase);
      var a = Math.min(1, (0.4 + 0.35 * pulse) + glow * 0.6);
      ctx.globalAlpha = a;
      if (d.glyph && !reduce) {
        ctx.font = Math.round(dotGapSize() * 1.05) + "px ui-monospace, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(d.glyph, px, py);
      } else {
        ctx.beginPath();
        ctx.arc(px, py, d.r * (1 + glow * 0.9) * pulse, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  var lastGap = 6;
  function dotGapSize() {
    return lastGap;
  }

  function frame() {
    t += 0.02;
    draw();
    if (!reduce) window.requestAnimationFrame(frame);
  }

  canvas.addEventListener("pointermove", function (e) {
    var rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
  });
  canvas.addEventListener("pointerleave", function () {
    mouse.x = -9999;
    mouse.y = -9999;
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
