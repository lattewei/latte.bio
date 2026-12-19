/* Dot-matrix wordmark banner (othocs.com-style): samples the text and
   renders it as animated dots on a canvas. */
(function () {
  var canvas = document.querySelector("canvas.wordmark");
  if (!canvas) return;

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ctx = canvas.getContext("2d");
  var word = canvas.getAttribute("data-word") || "latte";
  var dots = [];
  var W = 0;
  var H = 0;
  var dpr = 1;
  var t = 0;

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
    var gap = Math.max(4, Math.round(size / 16));
    dots = [];
    for (var y = 0; y < H; y += gap) {
      for (var x = 0; x < W; x += gap) {
        if (data[(y * W + x) * 4 + 3] > 110) {
          dots.push({
            x: x + gap / 2,
            y: y + gap / 2,
            r: gap * (0.16 + Math.random() * 0.1),
            phase: Math.random() * Math.PI * 2,
          });
        }
      }
    }
    draw();
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = color();
    for (var i = 0; i < dots.length; i++) {
      var d = dots[i];
      var a = reduce ? 0.85 : 0.45 + 0.4 * (0.5 + 0.5 * Math.sin(t + d.phase));
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function frame() {
    t += 0.02;
    draw();
    if (!reduce) window.requestAnimationFrame(frame);
  }

  var resizeTimer = 0;
  window.addEventListener("resize", function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(build, 150);
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      build();
      if (!reduce) window.requestAnimationFrame(frame);
    });
  } else {
    build();
    if (!reduce) window.requestAnimationFrame(frame);
  }
})();
