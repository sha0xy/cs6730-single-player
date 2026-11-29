// Shared helpers for every chart on the page.
const COLORS = {
  blue: "#257de0",
  orange: "#f47230",
  gray: "#b5b5b5",
  ink: "#191919",
  ink2: "#555",
  // One hue, light to dark, for review ranges (0 reviews ... 1,000+).
  reviewRamp: ["#cfe0f7", "#9ec2ef", "#6aa1e5", "#3a7fd6", "#1b56a6"],
};

const fmt = {
  int: d3.format(","),
  pct: (v) => `${d3.format(".0f")(v)}%`,
  pct1: (v) => `${d3.format(".1f")(v)}%`,
  num: (v) => (Math.abs(v) >= 1000 ? d3.format(",.0f")(v) : d3.format(",.4~f")(v)),
};

// Creates a responsive SVG that scales with its container.
function makeSvg(container, width, height) {
  const root = d3.select(container);
  root.selectAll("svg").remove();
  return root.append("svg")
    .attr("viewBox", `0 0 ${width} ${height}`)
    .attr("preserveAspectRatio", "xMidYMin meet")
    .attr("role", "img");
}

// One shared tooltip for the whole page.
const tooltip = (() => {
  const el = document.querySelector(".tooltip");
  return {
    show(html, event) {
      el.innerHTML = html;
      el.hidden = false;
      this.move(event);
    },
    move(event) {
      const pad = 14;
      const { innerWidth: w, innerHeight: h } = window;
      const box = el.getBoundingClientRect();
      let x = event.clientX + pad;
      let y = event.clientY + pad;
      if (x + box.width > w - 8) x = event.clientX - box.width - pad;
      if (y + box.height > h - 8) y = event.clientY - box.height - pad;
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
    },
    hide() { el.hidden = true; },
  };
})();

// Attach tooltip behavior to a d3 selection. html(d) returns the content.
function withTooltip(selection, html) {
  selection
    .on("pointerenter", (event, d) => tooltip.show(html(d), event))
    .on("pointermove", (event) => tooltip.move(event))
    .on("pointerleave", () => tooltip.hide());
}

// Runs fn once when the element first scrolls into view.
function onFirstView(el, fn, threshold = 0.35) {
  if (!("IntersectionObserver" in window)) { fn(); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { io.disconnect(); fn(); }
    });
  }, { threshold });
  io.observe(el);
}

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const motion = (ms) => (prefersReducedMotion ? 0 : ms);

// ---- Shared helpers for the two game filter views (funnel and game card) ----
const GAMES = (() => {
  const g = window.GAMES_AI;
  const options = g.genres.concat(g.tags);
  const bit = {};
  options.forEach((name, i) => { bit[name] = i; });  // a repeated name keeps its later index
  const tagOnly = g.tags.filter((t) => !g.genres.includes(t));
  const binOf = (r) => (r === 0 ? 0 : r <= 10 ? 1 : r <= 100 ? 2 : r <= 1000 ? 3 : 4);
  const n = g.reviews.length;
  const bins = Int8Array.from(g.reviews, binOf);
  const has = (i, name) => ((g.mask[i] / 2 ** bit[name]) & 1) === 1;
  const tests = {
    genre: (v) => (i) => has(i, v),
    tag: (v) => (i) => has(i, v),
    price: (v) => { const k = g.price_bands.indexOf(v); return (i) => g.price[i] === k; },
    ai: (v) => { const want = v === "Yes" ? 1 : 0; return (i) => g.ai[i] === want; },
  };
  return {
    raw: g, n, bins, tagOnly,
    binLabels: g.review_bins,
    // Returns a test for one filter, or null when the value is "Any".
    test(kind, value) { return value === "Any" ? null : tests[kind](value); },
    // defaults: preset values. With prompt: true, each list starts with a
    // "Choose ..." line (it works like Any) so people are nudged to pick.
    fillSelects(root, defaults = {}, prompt = false) {
      const lists = {
        genre: ["Any", ...g.genres],
        price: ["Any", ...g.price_bands],
        tag: ["Any", ...tagOnly],
        ai: ["Any", "No", "Yes"],
      };
      const ask = { genre: "Choose a genre", price: "Choose a price", tag: "Choose a tag", ai: "Choose AI use" };
      const anyName = { genre: "Any genre", price: "Any price", tag: "Any tag", ai: "Either" };
      const aiName = { No: "No AI", Yes: "Uses AI" };
      root.querySelectorAll("select[data-filter]").forEach((s) => {
        const kind = s.dataset.filter;
        const opts = lists[kind].map((v) => {
          const text = v === "Any" ? (prompt ? anyName[kind] : "Any") : kind === "ai" && prompt ? aiName[v] : v;
          return `<option value="${v}">${text}</option>`;
        });
        if (prompt) opts.unshift(`<option value="Any" data-prompt>${ask[kind]}</option>`);
        s.innerHTML = opts.join("");
        if (defaults[kind]) s.value = defaults[kind];
        else s.selectedIndex = 0;
      });
    },
    readSelects(root) {
      const out = {};
      root.querySelectorAll("select[data-filter]").forEach((s) => { out[s.dataset.filter] = s.value; });
      return out;
    },
    binCounts(idx) {
      const c = [0, 0, 0, 0, 0];
      idx.forEach((i) => { c[bins[i]] += 1; });
      return c;
    },
  };
})();
