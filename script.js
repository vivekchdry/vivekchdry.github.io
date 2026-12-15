// Small, dependency-free interactions for the portfolio.
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- background particle field ---------- */
(() => {
  const canvas = document.getElementById("field");
  const ctx = canvas.getContext("2d");
  let w, h, dots = [];
  const mouse = { x: -9999, y: -9999 };

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = canvas.width = innerWidth * dpr;
    h = canvas.height = innerHeight * dpr;
    ctx.scale(1, 1);
    const count = Math.min(90, Math.floor((innerWidth * innerHeight) / 16000));
    dots = Array.from({ length: count }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.25 * dpr, vy: (Math.random() - 0.5) * 0.25 * dpr,
      r: (Math.random() * 1.4 + 0.4) * dpr,
    }));
  }

  function frame() {
    ctx.clearRect(0, 0, w, h);
    const linkDist = 140 * (w / innerWidth);
    for (const d of dots) {
      d.x += d.vx; d.y += d.vy;
      if (d.x < 0 || d.x > w) d.vx *= -1;
      if (d.y < 0 || d.y > h) d.vy *= -1;
      const mx = mouse.x * (w / innerWidth), my = mouse.y * (h / innerHeight);
      const md = Math.hypot(d.x - mx, d.y - my);
      if (md < linkDist * 1.2) { d.x += (d.x - mx) / md; d.y += (d.y - my) / md; }
      ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(140, 220, 255, .55)"; ctx.fill();
    }
    for (let i = 0; i < dots.length; i++) {
      for (let j = i + 1; j < dots.length; j++) {
        const a = dots[i], b = dots[j];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        if (dist < linkDist) {
          ctx.strokeStyle = `rgba(124, 92, 255, ${0.22 * (1 - dist / linkDist)})`;
          ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        }
      }
    }
    if (!reduceMotion) requestAnimationFrame(frame);
  }

  addEventListener("resize", resize);
  addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
  resize(); frame();
})();

/* ---------- typed role line ---------- */
(() => {
  const el = document.querySelector(".typed");
  if (!el || reduceMotion) return;
  const words = JSON.parse(el.dataset.words);
  let wi = 0, ci = words[0].length, deleting = true;
  function tick() {
    const word = words[wi];
    ci += deleting ? -1 : 1;
    el.textContent = word.slice(0, ci);
    let delay = deleting ? 35 : 70;
    if (!deleting && ci === word.length) { deleting = true; delay = 1800; }
    else if (deleting && ci === 0) { deleting = false; wi = (wi + 1) % words.length; delay = 300; }
    setTimeout(tick, delay);
  }
  setTimeout(tick, 2200);
})();

/* ---------- count-up stats + reveal fallback ---------- */
(() => {
  const counters = document.querySelectorAll("[data-count]");
  const run = (el) => {
    const target = +el.dataset.count;
    if (reduceMotion) { el.textContent = target; return; }
    const t0 = performance.now(), dur = 1400;
    const step = (t) => {
      const p = Math.min((t - t0) / dur, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      if (e.target.dataset.count) run(e.target); else e.target.classList.add("in");
      io.unobserve(e.target);
    }
  }, { threshold: 0.2 });
  counters.forEach((c) => io.observe(c));
  if (!CSS.supports("animation-timeline: view()")) document.querySelectorAll(".reveal").forEach((r) => io.observe(r));
})();

/* ---------- tilt + spotlight on tiles ---------- */
document.querySelectorAll("[data-tilt]").forEach((tile) => {
  if (reduceMotion) return;
  tile.addEventListener("pointermove", (e) => {
    const r = tile.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    tile.style.setProperty("--mx", `${x * 100}%`);
    tile.style.setProperty("--my", `${y * 100}%`);
    tile.style.setProperty("--ry", `${(x - 0.5) * 6}deg`);
    tile.style.setProperty("--rx", `${(0.5 - y) * 6}deg`);
  });
  tile.addEventListener("pointerleave", () => { tile.style.setProperty("--rx", "0deg"); tile.style.setProperty("--ry", "0deg"); });
});

/* ---------- video dialog (loads YouTube only on click) ---------- */
(() => {
  const dlg = document.getElementById("player");
  const frame = dlg.querySelector(".frame");
  document.querySelectorAll("[data-yt]").forEach((btn) => {
    btn.addEventListener("click", () => {
      frame.classList.remove("photo");
      frame.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${btn.dataset.yt}?autoplay=1&rel=0" title="Video" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
      dlg.showModal();
    });
  });
  document.querySelectorAll("[data-img]").forEach((btn) => {
    btn.addEventListener("click", () => {
      frame.classList.add("photo");
      const img = document.createElement("img");
      img.src = btn.dataset.img;
      img.alt = btn.querySelector("img")?.alt || "";
      frame.replaceChildren(img);
      dlg.showModal();
    });
  });
  const close = () => dlg.close();
  dlg.querySelector(".close").addEventListener("click", close);
  dlg.addEventListener("click", (e) => { if (e.target === dlg) close(); });
  dlg.addEventListener("close", () => { if (!dlg.open) frame.replaceChildren(); });
})();

/* ---------- mobile menu + active section ---------- */
(() => {
  const btn = document.querySelector(".menu-btn");
  btn.addEventListener("click", () => btn.setAttribute("aria-expanded", btn.getAttribute("aria-expanded") !== "true"));
  document.querySelectorAll(".nav ul a").forEach((a) => a.addEventListener("click", () => btn.setAttribute("aria-expanded", "false")));

  const links = new Map([...document.querySelectorAll(".nav ul a")].map((a) => [a.getAttribute("href").slice(1), a]));
  const spy = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        links.forEach((a) => a.classList.remove("active"));
        links.get(e.target.id)?.classList.add("active");
      }
    }
  }, { rootMargin: "-45% 0px -50% 0px" });
  links.forEach((_, id) => { const s = document.getElementById(id); if (s) spy.observe(s); });
})();

/* ---------- looping clips: play only while visible; none for reduced motion ---------- */
(() => {
  const vids = document.querySelectorAll("video[autoplay]");
  vids.forEach((v) => { v.removeAttribute("autoplay"); v.pause(); });
  if (reduceMotion) return;
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause();
  }, { threshold: 0.25 });
  vids.forEach((v) => { v.preload = "metadata"; io.observe(v); });
})();
