// Turns content/site.json into the finished index.html.
// Text fields may hold simple inline HTML (<strong>, <em>, <code>, <a>): it is your own content.
// Values that go into attributes are escaped.

const esc = (s = "") => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const strip = (s = "") => String(s).replace(/<[^>]*>/g, "");
const ext = (href = "") => /^https?:/.test(href) ? ' target="_blank" rel="noopener"' : "";
const when = (v, f) => (v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length) ? "" : f(v));
const ticks = (list) => when(list, (l) => `<ul class="ticks">${l.map((t) => `<li>${t}</li>`).join("")}</ul>`);
const link = (l, cls = "link") => when(l, (x) => `<a class="${cls}" href="${esc(x.href)}"${ext(x.href)}>${x.label}${/^https?:/.test(x.href) ? " ↗" : ""}</a>`);
const ytThumb = (id, q = "hqdefault") => `https://i.ytimg.com/vi/${esc(id)}/${q}.jpg`;

function head(c) {
  const s = c.site, p = c.person;
  const initials = esc(p.initials || p.name.split(" ").map((w) => w[0]).join("").slice(0, 2));
  const icon = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><rect width='64' height='64' rx='10' fill='%2305060d'/><path d='M4 4h14M4 4v14M60 60H46M60 60V46' stroke='%2300f0ff' stroke-width='4' fill='none'/><text x='50%' y='60%' text-anchor='middle' font-family='Arial' font-weight='700' font-size='26' fill='%2300f0ff'>${initials}</text></svg>`;
  return `<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(s.title)}</title>
  <meta name="description" content="${esc(s.description)}">
  <meta property="og:title" content="${esc(s.title)}">
  <meta property="og:description" content="${esc(s.ogDescription || s.description)}">
  <meta property="og:type" content="website">${when(s.url, (u) => `\n  <meta property="og:url" content="${esc(u)}">\n  <link rel="canonical" href="${esc(u)}">`)}${when(s.ogImage, (i) => `\n  <meta property="og:image" content="${esc(i)}">`)}
  <meta name="theme-color" content="#05060d">
  <link rel="icon" href="data:image/svg+xml,${icon}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="styles.css">
  <script>
    // Boot screen once per visit; never for people who turn motion off.
    document.documentElement.classList.add("js");
    // If the script bundle fails to load, show everything instead of leaving it hidden.
    setTimeout(() => { if (!window.__ready) document.documentElement.classList.remove("js", "booting"); }, 4000);
    try { if (!sessionStorage.getItem("booted") && !/[?&]noboot/.test(location.search) && !matchMedia("(prefers-reduced-motion: reduce)").matches) document.documentElement.classList.add("booting"); } catch (e) {}
  </script>
  <script type="module" src="js/main.js"></script>
</head>`;
}

function boot(c) {
  const lines = c.boot?.lines || [
    `> init player_profile --name "${strip(c.person.name)}"`,
    "> loading loadout ............ ok",
    "> syncing save data .......... ok",
    "> rendering world ............ ok",
  ];
  return `<div id="boot" aria-hidden="true">
    <div class="boot-box">
      <p class="boot-title">${esc(c.boot?.title || "SYSTEM BOOT")}</p>
      <pre class="boot-lines" data-lines='${esc(JSON.stringify(lines))}'></pre>
      <div class="boot-bar"><span></span></div>
      <p class="boot-skip">click or press any key to skip</p>
    </div>
  </div>`;
}

function nav(c) {
  const items = c.sections.filter((s) => s.nav).map((s) => `<li><a href="#${esc(s.id)}">${esc(s.nav)}</a></li>`).join("\n        ");
  const cv = c.person.cv?.pdf;
  return `<header class="nav" id="top">
    <a class="logo" href="#top" aria-label="Home">${esc(c.person.initials || "")}<span>.</span></a>
    <nav>
      <button class="menu-btn" aria-expanded="false" aria-controls="menu">Menu</button>
      <ul id="menu">
        ${items}
      </ul>
    </nav>
    ${when(cv, (h) => `<a class="btn btn-small" href="${esc(h)}" target="_blank" rel="noopener">${esc(c.person.cv.label || "CV ↓")}</a>`)}
    <span class="nav-progress" aria-hidden="true"></span>
  </header>`;
}

function hero(c) {
  const h = c.hero, p = c.person;
  const [first, ...rest] = p.name.split(" ");
  const card = h.card || {};
  return `<section class="hero">
      <div class="hero-grid">
        <div class="hero-text">
          ${when(h.status, (st) => `<div class="status-row">${st.map((s) => `<p class="status${s.live ? "" : " status-alt"}">${s.live ? '<span class="dot"></span>' : ""}${s.text}</p>`).join("")}</div>`)}
          <h1><span class="hi">${h.greeting || "Hi, I'm"} </span><span class="glitch" data-text="${esc(first)}">${esc(first)}</span> <span class="grad">${esc(rest.join(" "))}</span></h1>
          ${when(h.roles, (r) => `<p class="role">${h.rolePrefix || "I'm a"} <span class="typed" data-words='${esc(JSON.stringify(r))}'>${r[0]}</span><span class="caret" aria-hidden="true"></span></p>`)}
          ${when(h.lede, (l) => `<p class="lede">${l}</p>`)}
          ${when(h.ctas, (cs) => `<div class="cta">${cs.map((b) => `<a class="btn${b.style === "ghost" ? " btn-ghost" : ""}" href="${esc(b.href)}"${ext(b.href)}>${b.label}</a>`).join("")}</div>`)}
        </div>
        <div class="hero-stage" data-card='${esc(JSON.stringify({ photo: p.photo, name: p.name, title: card.title || "", badge: p.badge || "", lines: card.lines || [], back: card.back || p.initials || "" }))}'>
          <figure class="avatar">
            <img src="${esc(p.photo)}" alt="${esc(p.name)}" width="420" height="420">
            ${when(p.badge, (b) => `<figcaption><span class="dot"></span>${b}</figcaption>`)}
          </figure>
          <p class="stage-hint" aria-hidden="true">drag · click to flip</p>
        </div>
      </div>
      ${when(h.stats, (st) => `<ul class="stats" aria-label="Key numbers">${st.map((s) => `<li class="hud"><strong data-count="${esc(s.value)}"${s.suffix ? ` data-suffix="${esc(s.suffix)}"` : ""}>${esc(s.value)}</strong><span>${s.label}</span></li>`).join("")}</ul>`)}
      <a class="scroll-cue" href="#${esc(c.sections[0]?.id || "top")}" aria-label="Scroll down"><span></span></a>
    </section>`;
}

const secHead = (s, i) => `<header class="sec-head">
        <p class="kicker"><span class="idx">${String(i + 1).padStart(2, "0")}</span> // ${s.kicker || s.nav || ""}</p>
        <h2 class="scramble">${s.title}</h2>
        ${when(s.sub, (x) => `<p class="sub">${x}</p>`)}
      </header>`;

function tile(t) {
  const span = `${t.span > 1 ? ` span-${Math.min(+t.span, 3)}` : ""}${t.rows > 1 ? " rows-2" : ""}`;
  const top = `${when(t.tag, (x) => `<p class="tag">${x}</p>`)}${when(t.title, (x) => `<h3>${x}</h3>`)}`;
  switch (t.type) {
    case "video":
      return `<article class="tile hud tile-video reveal${span}">
          ${t.youtube ? `<button class="thumb yt" data-yt="${esc(t.youtube)}" aria-label="Play: ${esc(strip(t.title || "video"))}">
            <img src="${esc(t.cover || ytThumb(t.youtube, "maxresdefault"))}" alt="" loading="lazy"><span class="play"></span>
          </button>` : `<div class="thumb"><img src="${esc(t.cover || "")}" alt="" loading="lazy"></div>`}
          <div>${top}${when(t.text, (x) => `<p>${x}</p>`)}</div>
        </article>`;
    case "gallery":
      return `<article class="tile hud tile-gallery reveal${span}">
          ${top}${when(t.text, (x) => `<p>${x}</p>`)}
          <div class="shots"${t.images.length < 4 ? ` style="--shots:${t.images.length}"` : ""}>${t.images.map((im) => `<button data-img="${esc(im.src)}" aria-label="Open screenshot: ${esc(im.caption || im.alt)}"><img src="${esc(im.src)}" alt="${esc(im.alt || "")}" loading="lazy"${im.position ? ` style="object-position:${esc(im.position)}"` : ""}><span>${im.caption || ""}</span></button>`).join("")}</div>
        </article>`;
    case "quotes":
      return `<article class="tile hud tile-quotes reveal${span}">
          ${top}
          <div class="quotes" style="--cols:${Math.max(1, t.items.filter((q) => !q.big).length)}">${t.items.map((q) => `<blockquote${q.big ? ' class="big"' : ""}><p>“${q.quote}”</p><footer>${q.by}${when(q.link, (l) => `, <a href="${esc(l.href)}"${ext(l.href)}>${l.label}</a>`)}</footer></blockquote>`).join("")}</div>
          ${when(t.link, (l) => link(l))}
        </article>`;
    case "quote":
      return `<blockquote class="tile hud tile-quote reveal${span}">
          <p>“${t.quote}”</p>
          <footer>${t.by}${when(t.link, (l) => `, <a href="${esc(l.href)}"${ext(l.href)}>${l.label}</a>`)}</footer>
        </blockquote>`;
    default:
      return `<article class="tile hud reveal${span}" data-tilt>
          ${top}
          ${when(t.text, (x) => `<p>${x}</p>`)}
          ${ticks(t.ticks)}
          ${when(t.chips, (ch) => `<p class="${t.chipsStyle === "list" ? "lang-list" : "locales"}"${t.chipsLabel ? ` aria-label="${esc(t.chipsLabel)}"` : ""}>${ch.map((x) => `<span>${esc(x)}</span>`).join("")}</p>`)}
          ${when(t.mono, (x) => `<p class="mono">${x}</p>`)}
          ${when(t.link, (l) => link(l))}
        </article>`;
  }
}

function media(g) {
  const m = g.media || {};
  if (m.type === "clip" && !m.youtube) return `<div class="thumb"><video src="${esc(m.src)}" poster="${esc(m.poster || "")}" aria-label="${esc(m.alt || strip(g.title))}" muted loop playsinline preload="none"></video></div>`;
  if (m.type === "clip") return `<button class="thumb yt clip" data-yt="${esc(m.youtube)}" aria-label="Play the full ${esc(strip(g.title))} video"><video src="${esc(m.src)}" poster="${esc(m.poster || "")}" muted loop playsinline preload="none"></video><span class="play"></span></button>`;
  if (m.type === "youtube") return `<button class="thumb yt" data-yt="${esc(m.youtube)}" aria-label="Play the ${esc(strip(g.title))} video"><img src="${esc(m.cover || ytThumb(m.youtube))}" alt="" loading="lazy"><span class="play"></span></button>`;
  if (m.type === "image") return `<div class="thumb"><img src="${esc(m.src)}" alt="${esc(m.alt || "")}" loading="lazy"${m.width ? ` width="${+m.width}" height="${+m.height}"` : ""}></div>`;
  return `<div class="thumb poster" style="--p1:${esc(m.from || "#1a0b2e")};--p2:${esc(m.to || "#00b8d4")}"><span>${m.text || esc(g.title)}</span></div>`;
}

const gameCard = (g) => `<article class="game hud reveal">
          ${media(g)}
          <div class="body">
            ${when(g.meta, (x) => `<p class="meta">${x}</p>`)}
            <h3>${g.title}</h3>
            ${when(g.text, (x) => `<p>${x}</p>`)}
            ${link(g.link)}
          </div>
        </article>`;

const ytId = (u = "") => (u.match(/(?:v=|youtu\.be\/)([\w-]{11})/) || [])[1];
const labCard = (it) => {
  const id = ytId(it.href);
  const title = it.title || it.label;
  if (it.type !== "repo" && id) return gameCard({ title, meta: it.meta, text: it.text, media: { type: "clip", src: it.src, poster: it.poster, youtube: id } });
  return gameCard({ title, meta: it.meta, text: it.text, link: { href: it.href, label: it.type === "repo" ? "View repo" : "Watch" },
    media: it.src ? { type: "image", src: it.poster || it.src } : { type: "poster", text: it.type === "repo" ? "{ }" : esc(title), from: "#1a0b2e", to: "#6d28d9" } });
};

const sections = {
  featured: (s, i) => `${secHead(s, i)}
      ${when(s.proof, (pr) => `<ul class="proof">${pr.map((x) => `<li class="hud reveal"><strong>${x.value}</strong><span>${x.label}</span></li>`).join("")}</ul>`)}
      ${when(s.links, (ls) => `<p class="proof-links reveal">${ls.map((l) => link(l)).join("")}${when(s.note, (n) => `<small>${n}</small>`)}</p>`)}
      <div class="bento">
        ${s.tiles.map(tile).join("\n        ")}
      </div>`,

  games: (s, i) => `${secHead(s, i)}
      <div class="games">
        ${s.games.map(gameCard).join("\n        ")}
      </div>
      ${when(s.more, (m) => `<h3 class="subhead reveal">${m.title}</h3>
      <div class="games games-mini">${m.games.map(gameCard).join("")}</div>`)}
      ${when(s.lab, (lab) => `<h3 class="subhead reveal">${lab.summary}</h3>
      <div class="games games-mini">${lab.items.map(labCard).join("")}</div>`)}`,

  quests: (s, i) => `${secHead(s, i)}
      <div class="quests">
        ${s.items.map((q) => `<article class="quest hud reveal${q.media ? " wide" : ""}"${q.media ? "" : " data-tilt"}>
          ${q.media ? `${media(q)}
          <div class="body">` : ""}
          ${when(q.tag, (x) => `<p class="tag">${x}${when(q.badge, (b) => ` <span class="badge">${b}</span>`)}</p>`)}
          <h3>${q.title}</h3>
          ${when(q.text, (x) => `<p>${x}</p>`)}
          ${ticks(q.ticks)}
          ${when(q.stack, (x) => `<p class="stack">${x}</p>`)}
          ${[].concat(q.link || []).map((l) => link(l)).join(" ")}${when(q.soon, (x) => `<span class="soon">${x}</span>`)}${q.media ? "</div>" : ""}
        </article>`).join("\n        ")}
      </div>`,

  pipeline: (s, i) => `${secHead(s, i)}
      <ol class="pipeline reveal" style="--n:${s.steps.length}">
        <span class="pipe-line" aria-hidden="true"><span></span></span>
        ${s.steps.map((st, k) => `<li${st.highlight ? ' class="me"' : ""}><span class="step">${String(k + 1).padStart(2, "0")}</span><b>${st.title}</b><small>${st.text || ""}</small></li>`).join("\n        ")}
      </ol>
      ${when(s.cards, (cs) => `<div class="grid-3">${cs.map((cd) => `<article class="card hud reveal"><h3>${cd.title}</h3>${when(cd.text, (x) => `<p>${x}</p>`)}${ticks(cd.ticks)}</article>`).join("")}</div>`)}`,

  timeline: (s, i) => `${secHead(s, i)}
      <ol class="timeline">
        <span class="tl-line" aria-hidden="true"><span></span></span>
        ${s.items.map((it) => `<li class="hud reveal${it.muted ? " muted" : ""}">
          <time>${it.date}</time>
          <h3>${it.title}${when(it.titleNote, (n) => ` <small>${n}</small>`)}</h3>
          ${when(it.org, (x) => `<p class="org">${x}</p>`)}
          ${when(it.text, (x) => `<p>${x}</p>`)}
        </li>`).join("\n        ")}
      </ol>
      ${when(s.loadout, (lo) => `<div class="loadout reveal">
        <h3>${lo.title || "Loadout"}</h3>
        <div class="chips">${(lo.hot || []).map((x) => `<span class="hot">${esc(x)}</span>`).join("")}${(lo.chips || []).map((x) => `<span>${esc(x)}</span>`).join("")}</div>
      </div>`)}`,

  contact: (s, i, c) => `<p class="kicker"><span class="idx">${String(i + 1).padStart(2, "0")}</span> // ${s.kicker || ""}</p>
      <h2 class="scramble">${s.title}</h2>
      ${when(s.sub, (x) => `<p class="sub">${x}</p>`)}
      ${when(c.person.email, (e) => `<a class="btn btn-big" href="mailto:${esc(e)}">${esc(e)}</a>`)}
      ${when(s.socials, (ss) => `<ul class="socials">${ss.map((l) => `<li><a href="${esc(l.href)}"${ext(l.href)}>${l.label}</a></li>`).join("")}</ul>`)}`,
};

export function render(c) {
  const body = c.sections.map((s, i) => {
    const f = sections[s.type];
    if (!f) throw new Error(`Unknown section type "${s.type}" (id "${s.id}"). Use one of: ${Object.keys(sections).join(", ")}`);
    const cls = s.type === "contact" ? "section contact reveal" : "section";
    return `    <!-- ${s.type}: ${esc(s.id)} -->
    <section id="${esc(s.id)}" class="${cls}">
      ${f(s, i, c)}
    </section>`;
  }).join("\n\n");

  return `<!DOCTYPE html>
<html lang="${esc(c.site.lang || "en")}">
${head(c)}
<body>
  ${boot(c)}
  <div class="bg-grid" aria-hidden="true"></div>
  <div class="glow glow-a" aria-hidden="true"></div>
  <div class="glow glow-b" aria-hidden="true"></div>
  <div class="scanlines" aria-hidden="true"></div>
  <canvas id="hero3d" aria-hidden="true"></canvas>

  ${nav(c)}

  <main>
    ${hero(c)}

${body}
  </main>

  <footer class="foot">
    <p>${c.footer || ""}</p>
  </footer>

  <div class="toasts" aria-hidden="true" data-achievements='${esc(JSON.stringify(c.achievements || []))}'></div>
  <div class="cursor" aria-hidden="true"><span class="cursor-ring"></span><span class="cursor-dot"></span></div>

  <dialog id="player" aria-label="Media viewer">
    <button class="close" aria-label="Close">✕</button>
    <div class="frame"></div>
  </dialog>
</body>
</html>
`;
}
