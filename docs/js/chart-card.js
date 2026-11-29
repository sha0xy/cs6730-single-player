// Sketch 12: build a game card. The selects filter the games. The tiles show the
// most reviewed matching games, and the bars show how reviews are spread.
// Clicking a bar narrows the tiles to that review range (linked views).

// Simple original avatar icons, one per genre, drawn in a 100 x 100 box.
const GENRE_AVATARS = {
  Mystery: '<rect x="22" y="12" width="56" height="76" rx="8"/><text x="50" y="66" text-anchor="middle" font-size="46" font-weight="700" fill="#fff" font-family="Inter, Arial, sans-serif">?</text>',
  Any: '<rect x="18" y="36" width="64" height="34" rx="17"/><circle cx="36" cy="53" r="4" fill="#fff"/><rect x="31" y="51" width="10" height="4" fill="#fff"/><rect x="34" y="48" width="4" height="10" fill="#fff"/><circle cx="62" cy="50" r="3.5" fill="#fff"/><circle cx="70" cy="57" r="3.5" fill="#fff"/>',
  Action: '<path d="M25 75 L68 32 L74 26 L76 24 L74 32 L31 81 Z"/><rect x="20" y="70" width="16" height="6" rx="2" transform="rotate(45 28 73)"/><path d="M75 75 L32 32 L26 26 L24 24 L26 32 L69 81 Z" opacity="0.7"/>',
  Adventure: '<path d="M10 80 L38 38 L52 58 L62 46 L90 80 Z"/><rect x="61" y="18" width="3" height="30"/><path d="M64 18 L80 23 L64 29 Z"/>',
  Casual: '<circle cx="50" cy="50" r="32"/><circle cx="39" cy="44" r="4" fill="#fff"/><circle cx="61" cy="44" r="4" fill="#fff"/><path d="M36 58 Q50 72 64 58" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>',
  Indie: '<path d="M50 80 L22 52 A16 16 0 0 1 50 30 A16 16 0 0 1 78 52 Z"/>',
  RPG: '<path d="M50 16 L80 26 L78 52 Q74 74 50 86 Q26 74 22 52 L20 26 Z"/><path d="M50 30 L50 72 M36 46 L64 46" stroke="#fff" stroke-width="5"/>',
  Simulation: '<circle cx="50" cy="50" r="22"/><g>' + [0, 45, 90, 135].map((a) => `<rect x="44" y="18" width="12" height="64" rx="3" transform="rotate(${a} 50 50)"/>`).join("") + '</g><circle cx="50" cy="50" r="9" fill="#fff"/>',
  Strategy: '<path d="M30 84 L70 84 L66 74 L34 74 Z"/><path d="M38 74 L40 44 L60 44 L62 74 Z"/><path d="M34 44 L34 26 L42 26 L42 32 L46 32 L46 26 L54 26 L54 32 L58 32 L58 26 L66 26 L66 44 Z"/>',
  Sports: '<circle cx="50" cy="50" r="32"/><path d="M50 18 Q34 50 50 82 M50 18 Q66 50 50 82 M19 42 Q50 52 81 42" stroke="#fff" stroke-width="4" fill="none"/>',
  Racing: '<rect x="20" y="16" width="4" height="70"/>' + d3.range(4).flatMap((r) => d3.range(4).map((c) => ((r + c) % 2 ? "" : `<rect x="${24 + c * 13}" y="${18 + r * 10}" width="13" height="10"/>`))).join("") + '<rect x="24" y="18" width="52" height="40" fill="none" stroke="currentColor" stroke-width="2"/>',
  "Massively Multiplayer": '<circle cx="50" cy="36" r="11"/><path d="M30 76 Q30 54 50 54 Q70 54 70 76 Z"/><circle cx="24" cy="44" r="8" opacity="0.7"/><path d="M10 78 Q10 60 24 60 Q36 60 36 70 L36 78 Z" opacity="0.7"/><circle cx="76" cy="44" r="8" opacity="0.7"/><path d="M90 78 Q90 60 76 60 Q64 60 64 70 L64 78 Z" opacity="0.7"/>',
};

function drawCard(sel) {
  const root = document.querySelector(sel);
  const card = root.querySelector(".game-card");
  const art = root.querySelector(".card-art");
  const list = root.querySelector(".game-list");
  const listTitle = root.querySelector(".games-title");
  const countEl = root.querySelector(".match-count");
  const g = GAMES.raw;
  GAMES.fillSelects(card, {}, true);

  const allPct = GAMES.binCounts(d3.range(GAMES.n)).map((c) => (c / GAMES.n) * 100);
  const W = 640, H = 300, m = { top: 30, right: 10, bottom: 48, left: 48 };
  const svg = makeSvg(sel + " .chart", W, H);
  svg.attr("aria-label", "Bar chart of the share of matching games in each review range, compared with all games");
  const x = d3.scaleBand().domain(GAMES.binLabels).range([m.left, W - m.right]).padding(0.25);
  const y = d3.scaleLinear().domain([0, 100]).range([H - m.bottom, m.top]);
  const gridG = svg.append("g").attr("class", "grid").attr("transform", `translate(${m.left},0)`);
  const yAxisG = svg.append("g").attr("class", "axis").attr("transform", `translate(${m.left},0)`);
  svg.append("g").attr("class", "axis").attr("transform", `translate(0,${H - m.bottom})`).call(d3.axisBottom(x).tickSizeOuter(0));
  svg.append("text").attr("class", "axis-title").attr("x", (m.left + W - m.right) / 2).attr("y", H - 10).attr("text-anchor", "middle").text("Number of reviews");
  svg.append("text").attr("class", "axis-title").attr("transform", "rotate(-90)").attr("x", -(H - m.bottom + m.top) / 2).attr("y", 14).attr("text-anchor", "middle").text("Share of games");
  const lg = svg.append("g").attr("transform", `translate(${W - m.right - 260},6)`);
  [["Games like yours", COLORS.blue], ["All games", COLORS.gray]].forEach(([t, c], i) => {
    const row = lg.append("g").attr("transform", `translate(${i * 150},0)`);
    row.append("rect").attr("width", 12).attr("height", 12).attr("rx", 2).attr("fill", c);
    row.append("text").attr("class", "label-muted").attr("x", 18).attr("y", 10).text(t);
  });
  const sub = d3.scaleBand().domain(["mine", "all"]).range([0, x.bandwidth()]).padding(0.08);
  const barsG = svg.append("g");

  let idx = [];
  let picked = null;  // index of a clicked review range, or null

  function renderTiles() {
    let pool = idx.filter((i) => g.name[i]);
    if (picked !== null) pool = pool.filter((i) => GAMES.bins[i] === picked);
    pool.sort((a, b) => g.reviews[b] - g.reviews[a]);
    const top = pool.slice(0, 4);
    listTitle.textContent = picked === null
      ? (sels => sels.some((x) => x.selectedIndex > 0))(Array.from(card.querySelectorAll("select[data-filter]"))) ? "Most reviewed games matching your card" : "Most reviewed games on Steam (pick options to narrow it down)"
      : `Most reviewed games with ${GAMES.binLabels[picked]} reviews (click the bar again to clear)`;
    if (!top.length) {
      const why = idx.length === 0 ? "No games match this card yet. Try setting a filter to Any."
        : picked !== null && picked < 2 ? "Games in this range have under 50 reviews, so they are not listed by name."
        : "No named games to show for this choice.";
      list.innerHTML = `<p class="label-muted">${why}</p>`;
      return;
    }
    list.innerHTML = top.map((i, r) => {
      const id = g.app_id[i];
      const price = g.price[i] >= 0 ? g.price_bands[g.price[i]] : "Price unknown";
      return `
      <a class="game-tile" href="https://store.steampowered.com/app/${id}/" target="_blank" rel="noopener"
         aria-label="${escapeHtml(g.name[i])} on Steam, ${fmt.int(g.reviews[i])} reviews">
        <div class="tile-art">
          <img alt="" loading="lazy" src="${steamArt(id, 0)}" data-id="${id}" data-try="0">
          <span class="tile-rank">#${r + 1}</span>
        </div>
        <div class="tile-body">
          <div class="tile-name">${escapeHtml(g.name[i])}</div>
          <div class="tile-stats">
            <span class="badge">${fmt.int(g.reviews[i])} reviews</span>
            <span class="badge">${price}</span>
            ${g.ai[i] ? '<span class="badge ai">AI</span>' : ""}
          </div>
          <span class="tile-link">View on Steam ↗</span>
        </div>
      </a>`;
    }).join("");
    // Try a second image address, then fall back to the genre icon.
    list.querySelectorAll("img").forEach((img) => {
      img.addEventListener("error", () => {
        const t = +img.dataset.try + 1;
        if (t < STEAM_ART.length) { img.dataset.try = t; img.src = steamArt(img.dataset.id, t); }
        else img.remove();
      });
    });
  }

  function renderBars() {
    const counts = GAMES.binCounts(idx);
    const pct = counts.map((c) => (idx.length ? (c / idx.length) * 100 : 0));
    const rows = GAMES.binLabels.map((b, k) => ({ k, b, mine: pct[k], all: allPct[k], n: counts[k] }));
    const ymax = Math.min(100, Math.max(10, d3.max(rows, (r) => Math.max(r.mine, r.all)) * 1.2));
    y.domain([0, ymax]).nice();
    gridG.call(d3.axisLeft(y).ticks(5).tickSize(-(W - m.left - m.right)).tickFormat(""));
    yAxisG.call(d3.axisLeft(y).ticks(5).tickFormat((v) => `${v}%`));
    const t = svg.transition().duration(motion(500));
    const grp = barsG.selectAll("g.bin").data(rows, (r) => r.b).join((enter) => {
      const e = enter.append("g").attr("class", "bin").style("cursor", "pointer");
      e.append("rect").attr("class", "hit").attr("fill", "transparent");
      e.append("rect").attr("class", "mine").attr("rx", 3).attr("fill", COLORS.blue);
      e.append("rect").attr("class", "all").attr("rx", 3).attr("fill", COLORS.gray);
      e.append("text").attr("class", "value-label").attr("text-anchor", "middle");
      return e;
    });
    grp.attr("transform", (r) => `translate(${x(r.b)},0)`)
      .attr("tabindex", 0).attr("role", "button")
      .attr("aria-label", (r) => `${r.b} reviews: ${fmt.pct(r.mine)} of matching games. Show these games.`)
      .attr("opacity", (r) => (picked === null || picked === r.k ? 1 : 0.35));
    grp.select(".hit").attr("x", -6).attr("width", x.bandwidth() + 12).attr("y", m.top).attr("height", H - m.top - m.bottom);
    grp.select(".mine").attr("x", sub("mine")).attr("width", sub.bandwidth()).transition(t)
      .attr("y", (r) => y(r.mine)).attr("height", (r) => y(0) - y(r.mine));
    grp.select(".all").attr("x", sub("all")).attr("width", sub.bandwidth()).transition(t)
      .attr("y", (r) => y(r.all)).attr("height", (r) => y(0) - y(r.all));
    grp.select("text").attr("x", sub("mine") + sub.bandwidth() / 2).text((r) => fmt.pct(r.mine))
      .transition(t).attr("y", (r) => y(r.mine) - 5);
    withTooltip(grp, (r) => `<strong>${r.b} reviews</strong>${fmt.pct1(r.mine)} of games like yours (${fmt.int(r.n)})<br>${fmt.pct1(r.all)} of all games`);
    const choose = (r) => { picked = picked === r.k ? null : r.k; renderBars(); renderTiles(); };
    grp.on("click", (e, r) => choose(r))
      .on("keydown", (e, r) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(r); } });
  }

  function update() {
    const f = GAMES.readSelects(card);
    const sels = Array.from(card.querySelectorAll("select[data-filter]"));
    sels.forEach((s) => s.classList.toggle("unset", s.selectedIndex === 0));
    const chosen = sels.filter((s) => s.selectedIndex > 0).length;
    const genreSel = card.querySelector('select[data-filter="genre"]');
    const genreUnset = genreSel.selectedIndex === 0;
    const icon = genreUnset ? GENRE_AVATARS.Mystery : (GENRE_AVATARS[f.genre] || GENRE_AVATARS.Any);
    const title = genreUnset ? "Your game" : f.genre === "Any" ? "Any genre" : f.genre;
    art.innerHTML = `<svg viewBox="0 0 100 100" fill="currentColor">${icon}</svg>
      <span class="card-title">${title}<small>${chosen} of 4 picked</small></span>`;
    art.classList.toggle("unset", genreUnset);
    idx = d3.range(GAMES.n);
    ["genre", "price", "tag", "ai"].forEach((k) => { const t = GAMES.test(k, f[k]); if (t) idx = idx.filter(t); });
    const med = idx.length ? d3.median(idx, (i) => g.reviews[i]) : 0;
    countEl.innerHTML = chosen === 0
      ? `Showing all <strong>${fmt.int(idx.length)}</strong> games. Pick a genre, price, tag, and AI use to build your card.`
      : idx.length
      ? `<strong>${fmt.int(idx.length)}</strong> games match (${fmt.pct1((idx.length / GAMES.n) * 100)} of all). The median one has <strong>${fmt.num(med)}</strong> reviews.`
      : "No games match this card.";
    picked = null;
    renderBars();
    renderTiles();
  }

  // Step 1: the card sits alone in the middle until all four choices are made.
  // Step 2: "Build my game" slides it to the left and shows the results.
  const layout = root.querySelector(".card-layout");
  const buildBtn = root.querySelector(".build-btn");
  const hint = document.createElement("p");
  hint.className = "build-hint";
  buildBtn.after(hint);
  function checkReady() {
    const left = Array.from(card.querySelectorAll("select[data-filter]")).filter((s) => s.selectedIndex === 0).length;
    buildBtn.disabled = left > 0;
    hint.textContent = left > 0 ? `Pick ${left} more to build your game. "Any" counts too.` : "Your card is ready!";
  }
  buildBtn.addEventListener("click", () => {
    const before = card.getBoundingClientRect();
    layout.classList.remove("setup");
    layout.classList.add("built");
    update();
    const after = card.getBoundingClientRect();
    if (!prefersReducedMotion) {
      card.animate([
        { transform: `translate(${before.left - after.left}px, ${before.top - after.top}px)` },
        { transform: "none" },
      ], { duration: 600, easing: "cubic-bezier(.2,.8,.2,1)" });
    }
  });
  card.querySelectorAll("select").forEach((s) => s.addEventListener("change", () => { update(); checkReady(); }));
  update();
  checkReady();
}

// Each game's header art from its Steam store page.
const STEAM_ART = [
  (id) => `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${id}/header.jpg`,
  (id) => `https://cdn.akamai.steamstatic.com/steam/apps/${id}/header.jpg`,
];
const steamArt = (id, k) => STEAM_ART[k](id);

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
