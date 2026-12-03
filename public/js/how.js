/* BasePV How it works: Vooban's dial (ported from ApproachVision). Scroll through the track draws the
   tick rings in over the first quarter, then sweeps an orange arc while the four steps swap in the
   middle and the counter moves 1/4 → 4/4. The panel opens from a rounded card as it arrives. */
(function () {
  var root = document.documentElement;
  var host = document.querySelector("#system .how-track");
  if (!host || !root.classList.contains("motion") || !window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  var panel = host.querySelector(".how-panel"), canvas = panel.querySelector("canvas"), ctx = canvas.getContext("2d");
  var counter = panel.querySelectorAll(".how-count span");
  var texts = [].map.call(panel.querySelectorAll(".how-text"), function (t, i) { return { title: t.querySelector("h3"), subtitle: t.querySelector("p"), active: i === 0 }; });
  var map = gsap.utils.mapRange, diameter = 0, progress = 0, dpr = 1;

  function resize() {
    var c = panel.querySelector("[data-size]").getBoundingClientRect();
    diameter = Math.max(c.width, c.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = canvas.offsetWidth * dpr; canvas.height = canvas.offsetHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(progress);
  }
  function W() { return canvas.width / dpr; } function H() { return canvas.height / dpr; }
  function draw(p) {
    ctx.clearRect(0, 0, W(), H());
    var intro = map(0, 0.25, 0, 1, p), intro2 = map(0.15, 0.25, 0, 1, p), total = map(0.25, 1, 0, 1, p);
    innerCircle(intro); outerCircle(intro); hours(intro2); arc(total); animateTexts(total);
  }
  function animateTexts(p) {
    if (p < 0 || p > 0.99) return;
    texts.forEach(function (t, i) {
      if (p > i * 0.25 && !t.active && p < (i + 1) * 0.25) {
        t.active = true; gsap.to([t.title, t.subtitle], { opacity: 1, duration: 0.5 }); gsap.to(counter, { yPercent: -i * 100, duration: 0.5 });
      } else if (p < i * 0.25 && t.active) {
        t.active = false; gsap.to([t.title, t.subtitle], { opacity: 0, duration: 0.5 });
      } else if (p > (i + 1) * 0.25 && t.active) {
        t.active = false; gsap.to([t.title, t.subtitle], { opacity: 0, duration: 0.5 }); gsap.to(counter, { yPercent: -i * 100, duration: 0.5 });
      }
    });
  }
  function line(a, r1, r2, style) {
    var cx = W() / 2, cy = H() / 2;
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
    ctx.strokeStyle = style; ctx.lineWidth = 1; ctx.stroke();
  }
  function arc(p) {
    if (p < 0) return;
    ctx.beginPath(); ctx.arc(W() / 2, H() / 2, diameter / 2 + 126, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * p);
    ctx.strokeStyle = "rgba(232, 98, 44, 1)"; ctx.lineWidth = 8; ctx.stroke();
  }
  function hours(p) { var r = diameter / 2 + 100 - 32.5; for (var i = 0; i < 12; i++) line((i / 12) * Math.PI * 2, r, r + 62, "rgba(255,255,255," + p + ")"); }
  function innerCircle(p) {
    var r = diameter / 2 + 100, n = r / 2.1, visible = Math.round(n * p);
    for (var i = 0; i < n; i++) line((i / n) * Math.PI * 2, r, r + 30, i < visible ? "rgba(77,74,74,1)" : "rgba(77,74,74,0)");
  }
  function outerCircle(p) {
    var r = (innerWidth < 1024 ? 200 : 150) + innerWidth * 0.3, n = Math.round(300 + innerWidth * 0.015);
    for (var i = 0; i < n; i++) line((i / n) * Math.PI * 2, r, r + 1000, "rgba(64,61,61," + p + ")");
  }
  // cubic-bezier(.35,0,0,1) for the panel's opening mask
  function ease(x) {
    var lo = 0, hi = 1, t = x;
    for (var k = 0; k < 20; k++) { t = (lo + hi) / 2; var bx = 3 * (1 - t) * (1 - t) * t * 0.35 + t * t * t; if (bx < x) lo = t; else hi = t; }
    return 3 * (1 - t) * t * t + t * t * t;
  }
  panel.style.setProperty("--m", 1);
  ScrollTrigger.create({ trigger: host, start: "top 30%", end: "bottom bottom", onUpdate: function (t) { progress = t.progress; draw(progress); } });
  ScrollTrigger.create({ trigger: host, start: "top bottom", end: "top top", onUpdate: function (t) { panel.style.setProperty("--m", (1 - ease(t.progress)).toFixed(4)); } });
  addEventListener("resize", resize);
  resize();
})();
