// Full screen pages: dot navigation, "next" buttons, arrow keys, and a fade in
// when each page becomes active. Also draws the floating pixel icons behind
// the story.
(function () {
  const slides = Array.from(document.querySelectorAll(".slide"));
  const nav = document.querySelector(".dots");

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
  function go(i) {
    const k = Math.max(0, Math.min(slides.length - 1, i));
    slides[k].scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
  }

  // A page becomes active when most of it is on screen.
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const i = slides.indexOf(e.target);
      e.target.classList.add("active", "seen");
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
    b.textContent = "Next ▼";
    b.addEventListener("click", () => go(i + 1));
    s.appendChild(b);
  });
  document.querySelectorAll("[data-next]").forEach((b) => b.addEventListener("click", () => go(1)));
  document.querySelectorAll("[data-top]").forEach((b) => b.addEventListener("click", () => go(0)));

  // Arrow keys and Page Up / Down jump a page, unless a form control has focus.
  document.addEventListener("keydown", (e) => {
    if (e.target.closest("select, input, textarea, button, a, [role=button]")) return;
    if (["ArrowDown", "PageDown"].includes(e.key)) { e.preventDefault(); go(current + 1); }
    if (["ArrowUp", "PageUp"].includes(e.key)) { e.preventDefault(); go(current - 1); }
  });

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
