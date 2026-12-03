/* BasePV Work section. Layout from Animus Studios (one project at a time: media left, details
   right), pinned WebGL panels and thumbnail rail from RAYRAYlab, "Depth deck" motion (variation 01).
   Phones, reduced motion and browsers without WebGL keep the plain list already in the HTML. */
import * as THREE from "./three.module.min.js";

const root = document.getElementById("work");
const items = [...root.querySelectorAll(".item")];

// Plain list: each project fades up as it arrives (Animus); videos play while on screen.
function wireList() {
  if (!("IntersectionObserver" in window)) { document.documentElement.classList.add("no-io"); return; }
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    const v = e.target.querySelector("video");
    if (e.isIntersecting) { e.target.classList.add("in"); if (v) v.play().catch(() => {}); }
    else if (v) v.pause();
  }), { threshold: 0.2 });
  items.forEach((it) => io.observe(it));
  root.querySelectorAll(".item .sound").forEach((b) => b.addEventListener("click", () => {
    const v = b.parentElement.querySelector("video");
    root.querySelectorAll(".item video").forEach((o) => { if (o !== v && !o.muted) { o.muted = true; const ob = o.parentElement.querySelector(".sound"); ob.setAttribute("aria-pressed", "false"); ob.textContent = "Sound off"; } });
    v.muted = !v.muted; if (!v.muted) v.play().catch(() => {});
    b.setAttribute("aria-pressed", String(!v.muted)); b.textContent = v.muted ? "Sound off" : "Sound on";
  }));
}
wireList();

const motion = !matchMedia("(prefers-reduced-motion: reduce)").matches;
const desktop = matchMedia("(min-width: 901px)").matches;
let gl = null;
try { const c = document.createElement("canvas"); gl = c.getContext("webgl2") || c.getContext("webgl"); } catch (e) {}
if (motion && desktop && gl && window.gsap && window.ScrollTrigger) startStage();

function startStage() {
  document.documentElement.classList.add("work-gl");
  gsap.registerPlugin(ScrollTrigger);
  const lenis = window.basepvLenis || null;
  const P = items.map((it) => {
    const v = it.querySelector("video"), img = it.querySelector(".media img");
    const [w, h] = it.dataset.size.split("x").map(Number);
    return { el: null, src: v ? v.getAttribute("src") : null, poster: v ? v.getAttribute("poster") : null, image: img ? img.getAttribute("src") : null, url: it.dataset.url || null,
      size: [w, h], kind: it.querySelector(".kind").textContent, name: it.querySelector("h3").textContent,
      desc: it.querySelector("p.desc").textContent, specs: [...it.querySelectorAll(".specs li")].map((l) => l.textContent) };
  });
  const N = P.length;
  const stage = root.querySelector(".stage"), inner = root.querySelector(".panel-inner");
  const count = root.querySelector(".count .n"), rail = root.querySelector(".rail"), box = rail.querySelector(".box");
  const thumbs = [...rail.querySelectorAll("button")], hit = root.querySelector(".hit");
  const videos = [...stage.querySelectorAll("video.sr")];
  stage.removeAttribute("aria-hidden");

  const VERT = `varying vec2 vUv; uniform float uScrollVelocity;
void main(){ vUv = uv; vec3 p = position; float angle = (vUv.x - 0.5) * 3.141 / 2.;
  p.z = mix(800., 800. + cos(angle) * 200. - 200., smoothstep(0.001, 25., abs(uScrollVelocity)));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`;
  const FRAG = `varying vec2 vUv; uniform sampler2D uBackground; uniform float uHoverActive; uniform vec2 uPlaneSize; uniform vec2 uImageSize; uniform float uOpacity;
void main(){ float z = 1. / (1.0 + uHoverActive * 0.15);
  vec2 r = vec2(min((uPlaneSize.x / uPlaneSize.y) / (uImageSize.x / uImageSize.y), 1.0), min((uPlaneSize.y / uPlaneSize.x) / (uImageSize.y / uImageSize.x), 1.0));
  vec2 c = vec2((vUv.x - 0.5) * z + 0.5, (vUv.y - 0.5) * z + 0.5);
  vec4 t = texture2D(uBackground, vec2(c.x * r.x + (1.0 - r.x) * 0.5, c.y * r.y + (1.0 - r.y) * 0.5));
  gl_FragColor = vec4(gl_FrontFacing ? t.rgb : t.rgb * 0.5, uOpacity); }`;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  stage.prepend(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(45, 1, 1, 5000);
  const S = { y: 0, idx: 0, offset: { value: 0 }, bias: { value: 0 }, hover: { value: 0 }, vel: 0, W: 0, H: 0, planes: [] };
  let vi = 0;
  S.planes = P.map((p) => {
    let tex, mat;
    const prep = (t) => { t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return t; };
    if (p.src) {
      // Show the ad's still frame until the video has frames, then switch to the live video.
      const v = videos[vi++]; v.preload = "auto"; p.el = v;
      tex = prep(new THREE.TextureLoader().load(p.poster));
      const live = () => { if (mat.uniforms.uBackground.value.isVideoTexture) return; mat.uniforms.uBackground.value = prep(new THREE.VideoTexture(v)); };
      v.addEventListener("playing", live);
    } else tex = prep(new THREE.TextureLoader().load(p.image));
    mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, transparent: true,
      uniforms: { uBackground: { value: tex }, uPlaneSize: { value: new THREE.Vector2(1, 1) }, uImageSize: { value: new THREE.Vector2(p.size[0], p.size[1]) },
        uHoverActive: { value: 0 }, uScrollVelocity: { value: 0 }, uOpacity: { value: 1 } } });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 40, 40), mat);
    scene.add(mesh);
    return { p, mesh, u: mat.uniforms, w: 1, h: 1 };
  });

  function layout() {
    const W = stage.clientWidth, H = stage.clientHeight; S.W = W; S.H = H;
    renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.fov = 2 * Math.atan(H / 2 / 600) * 180 / Math.PI;
    camera.position.set(0, 0, 600); camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
    S.planes.forEach((o) => {
      const a = o.p.size[0] / o.p.size[1]; let h = H * 0.62, w = h * a;
      if (w > W * 0.4) { w = W * 0.4; h = w / a; }
      o.w = w; o.h = h; o.mesh.geometry.dispose(); o.mesh.geometry = new THREE.PlaneGeometry(w, h, 40, 40); o.u.uPlaneSize.value.set(w, h);
    });
    S.colX = -W * 0.2;
  }
  layout();

  const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let shown = -1, swapT = 0, panelReady = false, inView = false;
  function toggleSound(p, b) {
    p.el.muted = !p.el.muted; if (!p.el.muted) p.el.play().catch(() => {});
    b.setAttribute("aria-pressed", String(!p.el.muted)); b.textContent = p.el.muted ? "Sound off" : "Sound on";
  }
  // Details for the project in front stay up; on change they switch straight over (short fade).
  function showPanel(i, immediate) {
    if (i === shown) return;
    shown = i;
    const quick = panelReady;
    if (quick) inner.classList.add("fade"); else inner.classList.remove("in");
    clearTimeout(swapT);
    swapT = setTimeout(() => {
      const p = P[i];
      inner.innerHTML = `<p class="kind">${esc(p.kind)}</p><h3>${esc(p.name)}</h3><p class="desc">${esc(p.desc)}</p>
        <ul class="specs">${p.specs.map((s) => `<li>${esc(s)}</li>`).join("")}</ul><div class="acts">
        ${p.el ? `<button class="act snd" type="button" aria-pressed="${!p.el.muted}">${p.el.muted ? "Sound off" : "Sound on"}</button>` : ""}
        ${p.url ? `<a class="act" href="${p.url}" target="_blank" rel="noopener">Visit site ↗</a>` : ""}</div>`;
      const b = inner.querySelector(".snd"); if (b) b.addEventListener("click", () => toggleSound(p, b));
      if (quick) requestAnimationFrame(() => inner.classList.remove("fade"));
      else if (panelReady) requestAnimationFrame(() => inner.classList.add("in"));
    }, immediate ? 0 : quick ? 120 : 300);
    count.textContent = i + 1;
    thumbs.forEach((t, k) => t.classList.toggle("active", k === i));
    P.forEach((p, k) => { if (p.el) { if (k === i && inView) p.el.play().catch(() => {}); else { p.el.pause(); p.el.muted = true; } } });
  }

  const st = ScrollTrigger.create({
    trigger: stage, start: "top top", end: () => "+=" + (N - 1) * innerHeight, pin: true, scrub: true,
    onUpdate: (t) => {
      S.y = (N - 1) * t.progress;
      // The passed panel is fully faded by 0.38 of the way to the next, so the details switch there too.
      const i = Math.min(N - 1, Math.floor(S.y + 0.62));
      if (i !== S.idx) { S.idx = i; showPanel(i); }
      gsap.set(box, { x: 30 * (N - 1) * t.progress });
    }
  });
  ScrollTrigger.create({ trigger: stage, start: "top bottom", end: () => "bottom+=" + (N - 1) * innerHeight + " top",
    onToggle: (t) => { inView = t.isActive; P.forEach((p, k) => { if (p.el) { if (inView && k === S.idx) p.el.play().catch(() => {}); else p.el.pause(); } }); } });

  // Snap to the nearest project once scrolling settles inside the pinned range.
  let snapT = 0;
  if (lenis) lenis.on("scroll", () => {
    clearTimeout(snapT);
    snapT = setTimeout(() => {
      if (!st.isActive || Math.abs(lenis.velocity) >= 1) return;
      const target = st.start + innerHeight * S.idx;
      if (Math.abs(lenis.scroll - target) > 2) lenis.scrollTo(target, { duration: 0.45 });
    }, 90);
  });

  thumbs.forEach((t, k) => {
    t.addEventListener("mouseenter", () => gsap.to(box, { x: 30 * k, duration: 0.3, overwrite: true }));
    t.addEventListener("click", () => {
      gsap.from(box, { scale: 1.5, opacity: 0, duration: 0.3 });
      const y = st.start + innerHeight * k; lenis ? lenis.scrollTo(y) : scrollTo(0, y);
    });
  });
  rail.addEventListener("mouseleave", () => gsap.to(box, { x: 30 * S.idx, duration: 0.3, overwrite: true }));
  hit.addEventListener("mouseenter", () => gsap.to(S.hover, { value: 1, duration: 0.4 }));
  hit.addEventListener("mouseleave", () => gsap.to(S.hover, { value: 0, duration: 0.4 }));
  hit.addEventListener("click", () => {
    const p = P[S.idx];
    if (p.el) { const b = inner.querySelector(".snd"); if (b) toggleSound(p, b); }
    else if (p.url) window.open(p.url, "_blank", "noopener");
  });

  // RAYRAY entrance (panels arrive from deep, then details, counter and rail). Mid-page it can't hold the
  // scroll the way the reference's page-load entrance does, so it starts as soon as the stage peeks in,
  // runs faster (1.2s instead of 2.5s), and jumps to its end if you reach the pinned stage first.
  S.offset.value = -8 * innerHeight; S.bias.value = 10;
  showPanel(0, true);
  let intro = null;
  const enter = () => {
    if (intro) return intro;
    intro = gsap.timeline()
      .to(S.offset, { value: 0, duration: 1, ease: "power2.out" }, 0)
      .to(S.bias, { value: 0, duration: 0.5 }, 0.6)
      .add(() => { panelReady = true; inner.classList.add("in"); }, 0.7)
      .to(root.querySelector(".count"), { opacity: 1, duration: 0.3 }, 0.8)
      .to(rail, { y: 0, duration: 0.4 }, 0.8);
    return intro;
  };
  ScrollTrigger.create({ trigger: stage, start: "top bottom", once: true, onEnter: enter });
  ScrollTrigger.create({ trigger: stage, start: "top top", onEnter: () => enter().progress(1), onEnterBack: () => enter().progress(1) });
  if (stage.getBoundingClientRect().top < innerHeight) enter();

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  gsap.ticker.add(() => {
    S.vel = lenis ? lenis.velocity : 0;
    const enter = -S.offset.value / S.H;
    // Depth deck: waiting panels sit behind and to the right; the passed one slides forward and fades fast.
    S.planes.forEach((o, e) => {
      const d = e - S.y; let z, x = S.colX, y = 0, op = 1;
      if (d >= 0) { z = -d * 450 - enter * 500; x += d * 70; y = d * 40; op = clamp(1.6 - d * 0.6, 0, 1); }
      else { z = -d * 320; y = d * 60; op = clamp(1 + d * 2.6, 0, 1); }
      o.mesh.position.set(x, y, -800 + z);
      o.mesh.renderOrder = 10 - e;
      o.u.uOpacity.value = op;
      o.u.uScrollVelocity.value = S.vel + 2 * S.bias.value;
      o.u.uHoverActive.value = e === S.idx ? S.hover.value : 0;
    });
    const o = S.planes[S.idx];
    Object.assign(hit.style, { left: S.W / 2 + S.colX - o.w / 2 + "px", top: S.H / 2 - o.h / 2 + "px", width: o.w + "px", height: o.h + "px" });
    renderer.render(scene, camera);
  });
  addEventListener("resize", () => { layout(); ScrollTrigger.refresh(); });
}
