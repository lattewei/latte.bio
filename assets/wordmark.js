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
  var links = [];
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
    links = [];
    var grid = {};
    for (var y = 0; y < H; y += gap) {
      for (var x = 0; x < W; x += gap) {
        if (data[(y * W + x) * 4 + 3] > 110) {
          var idx = dots.length;
          dots.push({
            x: x + gap / 2,
            y: y + gap / 2,
            r: gap * (0.14 + Math.random() * 0.12),
            phase: Math.random() * Math.PI * 2,
            speed: 0.6 + Math.random() * 1.2,
            glyph: Math.random() < 0.16 ? GLYPHS[(Math.random() * GLYPHS.length) | 0] : null,
          });
          var key = x + ":" + y;
          grid[key] = idx;
          // faint mesh links to left/up neighbours -> graph / neural-net feel
          var neighbors = [key, x - gap + ":" + y, x + ":" + (y - gap), (x - gap) + ":" + (y - gap), (x + gap) + ":" + (y - gap)];
          for (var n = 1; n < neighbors.length; n++) {
            var other = grid[neighbors[n]];
            if (other !== undefined && other < idx) links.push([other, idx]);
          }
        }
      }
    }
    draw();
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = color();
    ctx.strokeStyle = color();

    // slow highlight wave sweeping across the word (token-stream feel)
    var sweepX = reduce ? W * 0.5 : ((t * 60) % (W + 320)) - 160;
    var sigma = 90;

    // faint mesh between close dots
    ctx.lineWidth = 1;
    for (var l = 0; l < links.length; l++) {
      var a = dots[links[l][0]];
      var b = dots[links[l][1]];
      var midX = (a.x + b.x) / 2;
      var wave = Math.exp(-((midX - sweepX) * (midX - sweepX)) / (2 * sigma * sigma));
      ctx.globalAlpha = 0.07 + wave * 0.22;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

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
      var wave2 = Math.exp(-((d.x - sweepX) * (d.x - sweepX)) / (2 * sigma * sigma));
      var px = d.x + (dx / dist) * push;
      var py = d.y + (dy / dist) * push;
      var pulse = reduce ? 1 : 0.75 + 0.25 * Math.sin(t * d.speed + d.phase);
      var a2 = Math.min(1, (0.4 + 0.35 * pulse) + glow * 0.6 + wave2 * 0.35);
      ctx.globalAlpha = a2;
      if (d.glyph && !reduce) {
        ctx.font = Math.round(dotGapSize() * 1.05) + "px ui-monospace, monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(d.glyph, px, py);
      } else {
        ctx.beginPath();
        ctx.arc(px, py, d.r * (1 + glow * 0.9 + wave2 * 0.5) * pulse, 0, Math.PI * 2);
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
