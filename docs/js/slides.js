// Full screen pages: dot navigation, "next" buttons, arrow keys, and a fade in
// when each page becomes active. Also draws the floating pixel icons behind
// the story.
(function () {
  const slides = Array.from(document.querySelectorAll(".slide"));
  const nav = document.querySelector(".dots");

  // ---- Story text types itself out like game dialog (first visit only) ----
  // The full text keeps its space from the start, so nothing moves.
  function typeStory(slide) {
    if (prefersReducedMotion) return;
    slide.querySelectorAll(".story").forEach((p) => {
      const full = p.textContent;
      p.setAttribute("aria-label", full);
      p.innerHTML = "";
      const typed = document.createElement("span");
      const caret = document.createElement("span");
      const rest = document.createElement("span");
      typed.setAttribute("aria-hidden", "true");
      rest.setAttribute("aria-hidden", "true");
      caret.className = "caret";
      rest.style.visibility = "hidden";
      rest.textContent = full;
      p.append(typed, caret, rest);
      let i = 0;
      const step = () => {
        i = Math.min(full.length, i + 2);
        typed.textContent = full.slice(0, i);
        rest.textContent = full.slice(i);
        if (i < full.length) setTimeout(step, 16);
        else setTimeout(() => caret.remove(), 1600);
      };
      setTimeout(step, 450);
    });
  }

  // ---- Dot navigation ----
  const dots = slides.map((s, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "dot";
    b.setAttribute("aria-label", `Go to page ${i + 1}: ${s.dataset.title}`);
    b.innerHTML = `<span class="dot-label">${s.dataset.title}</span>`;
    b.addEventListener("click", () => go(i));
    nav.appendChild(b);
    return b;
  });

  let current = 0;
  // The page whose top is closest to the top of the window.
  const nearest = () => {
    let best = 0, dist = Infinity;
    slides.forEach((s, i) => {
      const dd = Math.abs(s.getBoundingClientRect().top);
      if (dd < dist) { dist = dd; best = i; }
    });
    return best;
  };
  let target = null, targetTimer = null;
  function go(i) {
    const k = Math.max(0, Math.min(slides.length - 1, i));
    target = k;
    clearTimeout(targetTimer);
    targetTimer = setTimeout(() => { target = null; }, 900);
    window.scrollTo({ top: slides[k].offsetTop, behavior: prefersReducedMotion ? "auto" : "smooth" });
  }
  const here = () => (target !== null ? target : nearest());

  // A page becomes active when most of it is on screen.
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const i = slides.indexOf(e.target);
      if (!e.target.classList.contains("seen")) typeStory(e.target);
      e.target.classList.add("active", "seen");
      // Replay the level start animation every time a level page comes on screen.
      if (e.target.classList.contains("level")) {
        e.target.classList.remove("play");
        void e.target.offsetWidth;
        e.target.classList.add("play");
      }
      current = i;
      dots.forEach((d, j) => d.classList.toggle("on", j === i));
      document.body.dataset.page = e.target.id;
    });
  }, { threshold: 0.45 });
  slides.forEach((s) => io.observe(s));

  // A "next" arrow at the bottom of every page but the last.
  slides.slice(0, -1).forEach((s, i) => {
    if (s.querySelector("[data-next]")) return;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "next-btn";
    b.setAttribute("aria-label", "Next page");
    b.innerHTML = 'Next <i class="tri tri-down" aria-hidden="true"></i>';
    b.addEventListener("click", () => go(i + 1));
    s.appendChild(b);
  });
  document.querySelectorAll("[data-next]").forEach((b) => b.addEventListener("click", () => go(1)));
  document.querySelectorAll("[data-top]").forEach((b) => b.addEventListener("click", () => go(0)));

  // One press of the down or up arrow (or Page Down / Up, or Space) moves
  // exactly one page. Skipped only while typing in or choosing from a form field.
  document.addEventListener("keydown", (e) => {
    if (e.target.closest("select, input, textarea")) return;
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    const down = ["ArrowDown", "PageDown"].includes(e.key) || (e.key === " " && !e.target.closest("button, a, [role=button]"));
    const up = ["ArrowUp", "PageUp"].includes(e.key);
    if (!down && !up) return;
    e.preventDefault();
    if (e.repeat) return;
    go(here() + (down ? 1 : -1));
  });

  // ---- Fit every page in the window ----
  // If a page is taller than the window, shrink its content evenly until it
  // fits, so each page always fills exactly one screen.
  function fit() {
    slides.forEach((s) => {
      const parts = s.querySelectorAll(":scope > .slide-text, :scope > .slide-panel, :scope > .intro-box, :scope > .hero-box, :scope > .level-screen");
      parts.forEach((p) => { p.style.zoom = ""; });
      let z = 1;
      for (let k = 0; k < 4; k++) {
        const ratio = window.innerHeight / s.scrollHeight;
        if (ratio >= 0.995) break;
        z = Math.max(0.55, z * ratio * 0.99);
        parts.forEach((p) => { p.style.zoom = z; });
      }
    });
  }
  window.fitSlides = fit;
  let fitTimer;
  window.addEventListener("resize", () => { clearTimeout(fitTimer); fitTimer = setTimeout(fit, 120); });
  window.addEventListener("load", fit);
  if (document.fonts) document.fonts.ready.then(fit);

  // ---- Floating pixel icons (original art, 8 x 8 pixel grids) ----
  const ART = {
    heart: ["01100110", "11111111", "11111111", "11111111", "01111110", "00111100", "00011000", "00000000"],
    coin: ["00111100", "01111110", "11100111", "11101111", "11101111", "11100111", "01111110", "00111100"],
    star: ["00011000", "00011000", "11111111", "01111110", "00111100", "01111110", "11100111", "10000001"],
    pad: ["00000000", "01111110", "11111111", "10111011", "00110001", "10111011", "11111111", "01100110"],
    sword: ["00000011", "00000111", "00001110", "00011100", "10111000", "01110000", "01100000", "10010000"],
    potion: ["00111100", "00011000", "00011000", "00111100", "01111110", "11111111", "11111111", "01111110"],
    gem: ["00000000", "01111110", "11111111", "01111110", "00111100", "00011000", "00000000", "00000000"],
    cup: ["11111111", "11111111", "01111110", "01111110", "00111100", "00011000", "00111100", "01111110"],
  };
  const colors = ["#257de0", "#f47230", "#1b4f8a", "#f4b400", "#3aa76d", "#c94f7c"];
  const toSvg = (rows, color) => {
    let r = "";
    rows.forEach((row, y) => [...row].forEach((c, x) => { if (c === "1") r += `<rect x="${x}" y="${y}" width="1.02" height="1.02"/>`; }));
    return `<svg viewBox="0 0 8 8" fill="${color}" shape-rendering="crispEdges">${r}</svg>`;
  };
  const layer = document.querySelector(".bg-icons");
  const names = Object.keys(ART);
  const rand = d3.randomLcg(7);  // same layout on every visit
  for (let i = 0; i < 26; i++) {
    const el = document.createElement("div");
    el.className = "bg-icon";
    const size = 18 + Math.round(rand() * 26);
    el.style.left = `${rand() * 96}vw`;
    el.style.top = `${rand() * 96}vh`;
    el.style.width = el.style.height = `${size}px`;
    el.style.animationDelay = `${-rand() * 12}s`;
    el.style.animationDuration = `${9 + rand() * 8}s`;
    el.innerHTML = toSvg(ART[names[i % names.length]], colors[i % colors.length]);
    layer.appendChild(el);
  }

  // ---- Level pages: the four story parts look like stages of an arcade game ----
  const levels = slides.filter((s) => s.classList.contains("level"));
  // The runner is one of the story's game blocks with eyes, hopping to the next stage.
  const HERO = ["01111110", "11111111", "11011011", "11011011", "11111111", "11111111", "11111111", "01111110"];
  levels.forEach((s) => {
    const n = +s.dataset.level;
    const screen = s.querySelector(".level-screen");
    const label = screen.querySelector(".part-label");
    const name = label ? label.textContent : s.dataset.title;
    if (label) label.remove();
    const head = document.createElement("div");
    head.className = "level-head";
    head.innerHTML = `<p class="level-num">Stage ${n}</p><h2 class="level-name">${name}</h2>`;
    const map = document.createElement("div");
    map.className = "level-map";
    map.setAttribute("aria-label", `Stage ${n} of ${levels.length}`);
    map.innerHTML = levels.map((_, i) => {
      const state = i + 1 < n ? "done" : i + 1 === n ? "now" : "next";
      return `<span class="lv ${state}" aria-hidden="true">${i + 1}</span>`;
    }).join('<span class="lv-path" aria-hidden="true"></span>');
    const ready = document.createElement("p");
    ready.className = "level-ready";
    ready.setAttribute("aria-hidden", "true");
    ready.textContent = n === levels.length ? "Final stage" : "Ready?";
    const runner = document.createElement("div");
    runner.className = "level-runner";
    runner.setAttribute("aria-hidden", "true");
    runner.innerHTML = toSvg(HERO, "#6aa1e5");
    const flash = document.createElement("div");
    flash.className = "level-flash";
    flash.setAttribute("aria-hidden", "true");
    screen.prepend(head, map);
    screen.append(ready, runner, flash);
  });

  // ---- Title page: three pixel hearts and a typed question ----
  const lives = document.querySelector(".player-tag .lives");
  if (lives) lives.innerHTML = toSvg(ART.heart, "#e0412f").repeat(3);
  const sub = document.querySelector(".subtitle[data-type]");
  if (sub && !prefersReducedMotion) {
    const full = sub.dataset.type;
    sub.setAttribute("aria-label", full);
    sub.textContent = "";
    const text = document.createElement("span");
    text.setAttribute("aria-hidden", "true");
    const caret = document.createElement("span");
    caret.className = "caret";
    sub.append(text, caret);
    let i = 0;
    setTimeout(function type() {
      text.textContent = full.slice(0, ++i);
      if (i < full.length) setTimeout(type, 38);
    }, 700);
  }
})();
