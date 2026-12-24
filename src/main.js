// game-dev-portfolio: interactions. GSAP drives the scroll motion; the 3D hero loads on demand.
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrambleTextPlugin } from "gsap/ScrambleTextPlugin";

gsap.registerPlugin(ScrollTrigger, ScrambleTextPlugin);
gsap.ticker.lagSmoothing(0); // keep animations on real time, so text never sits half-faded in a slow tab
window.__ready = true;

const root = document.documentElement;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = matchMedia("(pointer: fine)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* ---------- boot screen ---------- */
function boot() {
  const box = $("#boot");
  if (!root.classList.contains("booting") || !box) return Promise.resolve();
  const pre = $(".boot-lines", box), bar = $(".boot-bar", box);
  const lines = JSON.parse(pre.dataset.lines || "[]");
  return new Promise((done) => {
    let finished = false;
    const finish = () => {
      if (finished) return; finished = true;
      try { sessionStorage.setItem("booted", "1"); } catch {}
      box.classList.add("done");
      setTimeout(() => { root.classList.remove("booting"); box.remove(); done(); }, 520);
    };
    addEventListener("keydown", finish, { once: true });
    box.addEventListener("pointerdown", finish, { once: true });
    const tl = gsap.timeline({ onComplete: () => setTimeout(finish, 250) });
    lines.forEach((line, i) => {
      tl.call(() => { pre.textContent += (i ? "\n" : "") + line; }, null, i * 0.32);
    });
    tl.to(bar, { "--boot": "100%", duration: lines.length * 0.32 + 0.1, ease: "power2.inOut" }, 0);
  });
}

/* ---------- typed role line ---------- */
function typed() {
  const el = $(".typed");
  if (!el || reduceMotion) return;
  const words = JSON.parse(el.dataset.words);
  let wi = 0, ci = words[0].length, deleting = true;
  const tick = () => {
    const word = words[wi];
    ci += deleting ? -1 : 1;
    el.textContent = word.slice(0, ci);
    let delay = deleting ? 32 : 65;
    if (!deleting && ci === word.length) { deleting = true; delay = 1900; }
    else if (deleting && ci === 0) { deleting = false; wi = (wi + 1) % words.length; delay = 280; }
    setTimeout(tick, delay);
  };
  setTimeout(tick, 2400);
}

/* ---------- hero intro ---------- */
function heroIntro() {
  if (reduceMotion) return;
  const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
  tl.from(".hero .status", { y: 16, opacity: 0, stagger: 0.1, duration: 0.6 })
    .from(".hero h1 .hi", { opacity: 0, x: -20, duration: 0.5 }, "-=0.3")
    .from(".hero h1 .glitch, .hero h1 .grad", { yPercent: 60, opacity: 0, skewY: 6, stagger: 0.12, duration: 0.9 }, "-=0.3")
    .from(".hero .role, .hero .lede", { y: 20, opacity: 0, stagger: 0.12, duration: 0.7 }, "-=0.5")
    .from(".hero .cta .btn", { y: 20, opacity: 0, stagger: 0.1, duration: 0.6 }, "-=0.4")
    .from(".hero .stats li", { y: 30, opacity: 0, stagger: 0.08, duration: 0.6 }, "-=0.3");
  const name = $(".hero .glitch");
  if (name) setInterval(() => { name.classList.add("glitching"); setTimeout(() => name.classList.remove("glitching"), 720); }, 5200);
}

/* ---------- counters ---------- */
function counters() {
  $$("[data-count]").forEach((el) => {
    const target = +el.dataset.count;
    if (reduceMotion || Number.isNaN(target)) return;
    const o = { v: 0 };
    el.textContent = "0";
    ScrollTrigger.create({ trigger: el, start: "top bottom", once: true,
      onEnter: () => gsap.to(o, { v: target, duration: 1.6, ease: "power2.out", onUpdate: () => { el.textContent = Math.round(o.v).toLocaleString("en-US"); } }) });
  });
}

/* ---------- scroll reveals, scrambled headings, pipeline + timeline lines ---------- */
function scrollFx() {
  if (reduceMotion) { $$(".reveal").forEach((r) => (r.style.opacity = 1)); return; }
  gsap.set(".reveal", { y: 40 });
  ScrollTrigger.batch(".reveal", {
    start: "top 90%", once: true,
    onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.8, ease: "power3.out", stagger: 0.08, overwrite: true }),
  });

  $$(".scramble").forEach((h) => {
    if (h.children.length) return; // keep titles with inner markup as they are
    const text = h.textContent;
    ScrollTrigger.create({ trigger: h, start: "top 88%", once: true,
      onEnter: () => gsap.to(h, { duration: 1.1, scrambleText: { text, chars: "01<>/#_▮▯", speed: 0.6, revealDelay: 0.2 } }) });
  });

  $$(".pipeline").forEach((pipe) => {
    const steps = $$("li", pipe);
    ScrollTrigger.create({ trigger: pipe, start: "top 80%", end: "bottom 45%", scrub: true,
      onUpdate: (st) => {
        pipe.style.setProperty("--fill", st.progress.toFixed(3));
        steps.forEach((li, i) => li.classList.toggle("lit", st.progress >= i / (steps.length - 1) - 0.02));
      } });
    pipe.style.setProperty("--fill", 0);
  });
  $$(".timeline").forEach((tl) => {
    tl.style.setProperty("--fill", 0);
    ScrollTrigger.create({ trigger: tl, start: "top 75%", end: "bottom 60%", scrub: true,
      onUpdate: (st) => tl.style.setProperty("--fill", st.progress.toFixed(3)) });
  });
  $$(".loadout .chips span").forEach((chip, i) => gsap.from(chip, {
    scrollTrigger: { trigger: ".loadout", start: "top 85%", once: true }, opacity: 0, scale: 0.6, duration: 0.4, delay: i * 0.025, ease: "back.out(2)" }));
}

/* ---------- nav: progress bar, mobile menu, active link ---------- */
function nav() {
  const navEl = $(".nav");
  const setProgress = () => navEl?.style.setProperty("--progress", (scrollY / Math.max(1, document.body.scrollHeight - innerHeight)).toFixed(4));
  addEventListener("scroll", setProgress, { passive: true }); setProgress();

  const btn = $(".menu-btn");
  btn?.addEventListener("click", () => btn.setAttribute("aria-expanded", btn.getAttribute("aria-expanded") !== "true"));
  $$(".nav ul a").forEach((a) => a.addEventListener("click", () => btn?.setAttribute("aria-expanded", "false")));

  const links = new Map($$(".nav ul a").map((a) => [a.getAttribute("href").slice(1), a]));
  const spy = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { links.forEach((a) => a.classList.remove("active")); links.get(e.target.id)?.classList.add("active"); }
  }, { rootMargin: "-45% 0px -50% 0px" });
  links.forEach((_, id) => { const s = document.getElementById(id); if (s) spy.observe(s); });
}

/* ---------- spotlight + tilt on panels, magnetic buttons ---------- */
function pointerFx() {
  if (reduceMotion || !finePointer) return;
  $$(".tile, .quest").forEach((el) => el.addEventListener("pointermove", (e) => {
    const r = el.getBoundingClientRect();
    el.style.setProperty("--x", `${e.clientX - r.left}px`);
    el.style.setProperty("--y", `${e.clientY - r.top}px`);
  }));
  $$("[data-tilt]").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      el.style.setProperty("--ry", `${(x - 0.5) * 6}deg`);
      el.style.setProperty("--rx", `${(0.5 - y) * 6}deg`);
    });
    el.addEventListener("pointerleave", () => { el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); });
  });
  $$(".btn").forEach((b) => {
    b.addEventListener("pointermove", (e) => {
      const r = b.getBoundingClientRect();
      b.style.setProperty("--mx", `${(e.clientX - r.left - r.width / 2) * 0.18}px`);
      b.style.setProperty("--my", `${(e.clientY - r.top - r.height / 2) * 0.3}px`);
    });
    b.addEventListener("pointerleave", () => { b.style.setProperty("--mx", "0px"); b.style.setProperty("--my", "0px"); });
  });
}

/* ---------- custom cursor ---------- */
function cursor() {
  if (reduceMotion || !finePointer) return;
  const c = $(".cursor"); if (!c) return;
  root.classList.add("has-cursor");
  const ring = $(".cursor-ring", c), dot = $(".cursor-dot", c);
  gsap.set(c, { opacity: 0 }); // hidden until the pointer first moves
  addEventListener("pointermove", () => gsap.to(c, { opacity: 1, duration: .3 }), { once: true });
  const rx = gsap.quickTo(ring, "x", { duration: 0.35, ease: "power3" }), ry = gsap.quickTo(ring, "y", { duration: 0.35, ease: "power3" });
  addEventListener("pointermove", (e) => {
    gsap.set(dot, { x: e.clientX, y: e.clientY }); rx(e.clientX); ry(e.clientY);
    c.classList.toggle("hot", !!e.target.closest?.("a, button, summary, [data-tilt], .hero-stage"));
  }, { passive: true });
  document.addEventListener("pointerleave", () => gsap.set(c, { opacity: 0 }));
  document.addEventListener("pointerenter", () => gsap.set(c, { opacity: 1 }));
}

/* ---------- achievement toasts ---------- */
function achievements() {
  const host = $(".toasts"); if (!host) return;
  const list = JSON.parse(host.dataset.achievements || "[]");
  let queue = Promise.resolve();
  const show = (a) => (queue = queue.then(() => new Promise((res) => {
    const t = document.createElement("div");
    t.className = "toast";
    t.innerHTML = `<i>${a.icon || "★"}</i><small>ACHIEVEMENT UNLOCKED</small><b></b>`;
    t.querySelector("b").textContent = a.title;
    host.append(t);
    if (reduceMotion) { setTimeout(() => { t.remove(); res(); }, 3000); return; }
    gsap.timeline({ onComplete: () => { t.remove(); res(); } })
      .from(t, { x: 60, opacity: 0, duration: 0.45, ease: "back.out(1.6)" })
      .to(t, { x: 60, opacity: 0, duration: 0.35, ease: "power2.in" }, "+=2.6");
  })));
  list.forEach((a) => {
    const trigger = a.trigger && $(a.trigger);
    if (trigger) ScrollTrigger.create({ trigger, start: "top 70%", once: true, onEnter: () => show(a) });
  });
}

/* ---------- media dialog: YouTube on click, screenshots full size ---------- */
function media() {
  const dlg = $("#player"); if (!dlg) return;
  const frame = $(".frame", dlg);
  $$("[data-yt]").forEach((btn) => btn.addEventListener("click", () => {
    frame.classList.remove("photo");
    frame.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(btn.dataset.yt)}?autoplay=1&rel=0" title="Video" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
    dlg.showModal();
  }));
  $$("[data-img]").forEach((btn) => btn.addEventListener("click", () => {
    frame.classList.add("photo");
    const img = document.createElement("img");
    img.src = btn.dataset.img; img.alt = btn.querySelector("img")?.alt || "";
    frame.replaceChildren(img);
    dlg.showModal();
  }));
  $(".close", dlg).addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener("close", () => { if (!dlg.open) frame.replaceChildren(); });
}

/* ---------- looping clips play only while visible ---------- */
function clips() {
  const vids = $$("video");
  if (reduceMotion) { vids.forEach((v) => { if (!v.closest("button")) v.controls = true; }); return; }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause();
  }, { threshold: 0.25 });
  vids.forEach((v) => { v.preload = "metadata"; io.observe(v); });
}

/* ---------- 3D hero (Three.js, loaded only when it can run) ---------- */
function hero3d() {
  if (reduceMotion) return;
  const canvas = $("#hero3d"), stage = $(".hero-stage");
  if (!canvas || !stage) return;
  const gl = document.createElement("canvas").getContext("webgl2");
  if (!gl) return;
  import("./hero3d.js").then((m) => m.start({ canvas, stage, hero: $(".hero") })).then((ok) => { if (ok) root.classList.add("has-3d"); })
    .catch((e) => console.warn("3D hero disabled:", e));
}

nav(); media(); clips(); typed(); counters(); pointerFx(); cursor();
boot().then(() => { heroIntro(); scrollFx(); achievements(); hero3d(); ScrollTrigger.refresh(); });
