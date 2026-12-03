/* BasePV hero. Load entrance and parallax frame from Tengile MalaMala, the pop-in pieces
   from Sundrop, and the "depth push" scroll motion (variation 01). Smooth scroll: Lenis. */
(function () {
  var root = document.documentElement;
  var motion = root.classList.contains("motion");
  var hero = document.querySelector(".hero");
  if (!hero) return;

  // Sundrop: release each photo's pop once it has decoded.
  hero.querySelectorAll(".hero-wall .pop.pending").forEach(function (piece) {
    var release = function () { piece.classList.remove("pending"); };
    var decoded = function () { piece.decode ? piece.decode().then(release, release) : release(); };
    if (piece.complete && piece.naturalWidth > 0) decoded();
    else { piece.addEventListener("load", decoded, { once: true }); piece.addEventListener("error", release, { once: true }); }
    setTimeout(release, 2000);
  });
  if (!motion || !window.gsap || !window.SplitText || !window.ScrollTrigger) { root.classList.remove("motion"); return; }

  gsap.registerPlugin(ScrollTrigger, SplitText);

  // Tengile: Lenis smooth scrolling with the reference's settings; in-page links glide too.
  if (window.Lenis) {
    var lenis = new Lenis({
      easing: function (e) { return Math.min(1, 1.001 - Math.pow(2, -10 * e)); },
      autoRaf: true, duration: 1.2, smoothWheel: true, smoothTouch: false, touchMultiplier: 2,
      anchors: { offset: -72 }
    });
    lenis.on("scroll", ScrollTrigger.update);
    window.basepvLenis = lenis;
  }

  var title = hero.querySelector("h1");
  var seats = [].slice.call(hero.querySelectorAll(".hero-wall .seat"));
  var clamp = function (v, lo, hi) { return Math.min(hi, Math.max(lo, v)); };
  var smoothstep = function (a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  document.fonts.ready.then(function () {
    // Tengile: split into lines/words/chars; each char rises out of a blur, 50ms apart within its word.
    var split = SplitText.create(title, { type: "lines, words, chars", aria: "none", linesClass: "line", wordsClass: "word", charsClass: "char" });
    split.words.forEach(function (w) {
      [].forEach.call(w.querySelectorAll(".char"), function (c, i) { c.style.setProperty("--ci", i); });
    });
    title.classList.add("split");
    requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add("ready"); }); });

    // Depth push (variation 01): the photo pushes in, the headline and copy sink back and fade,
    // and the pieces fly toward you along their rays from the centre.
    var img = hero.querySelector(".hero-cover-img");
    var content = hero.querySelector(".hero-content");
    var pieces = [];
    var measure = function () {
      var w = hero.clientWidth, h = hero.clientHeight, reach = Math.hypot(w, h) * 0.5;
      pieces = seats.filter(function (s) { return s.offsetParent !== null; }).map(function (seat) {
        var x = seat.offsetLeft - w / 2, y = seat.offsetTop - h / 2, len = Math.hypot(x, y) || 1;
        return { seat: seat, ux: x / len, uy: y / len, travel: reach * 0.45 };
      });
    };
    measure();
    window.addEventListener("resize", measure);
    ScrollTrigger.create({
      trigger: hero, start: "top top", end: "bottom top", scrub: true,
      onUpdate: function (t) {
        var p = t.progress, h = hero.offsetHeight;
        if (p > 0) gsap.set(img, { scale: 1 + 0.25 * p, transition: "none" });
        else gsap.set(img, { clearProps: "transform,transition" }); // keep the load zoom-in intact
        gsap.set(content, { y: 0.5 * p * h, scale: 1 - 0.18 * p, opacity: 1 - smoothstep(0.35, 0.85, p), transformOrigin: "50% 40%" });
        var q = clamp(window.scrollY / (h * 0.55), 0, 1), d = Math.pow(q, 1.5), fade = 1 - smoothstep(0.55, 1, q);
        pieces.forEach(function (o) {
          var s = o.seat.style;
          if (q === 0) { ["--sx", "--sy", "--so", "scale"].forEach(function (k) { s.removeProperty(k); }); return; }
          s.setProperty("--sx", (o.ux * o.travel * d).toFixed(1) + "px");
          s.setProperty("--sy", (o.uy * o.travel * d).toFixed(1) + "px");
          s.setProperty("--so", fade.toFixed(3));
          s.scale = (1 + 1.6 * d).toFixed(3);
        });
      }
    });
  });
})();
