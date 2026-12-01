// Sketch 3: 100 game blocks race down a track. Each block is 1 game, and how
// far it runs is how many reviews it gets. Counts are per 100 games released
// 2014 to 2025. Only the 1,000+ review games cross the finish line.
function drawRace(sel) {
  const d = window.STEAM_DATA.race;
  const W = 1000, H = 430;
  const B = 14, GAP = 3, STEP = B + GAP;
  const track = { x: 30, y: 70, w: 950, h: 270 };
  const midY = track.y + track.h / 2;
  const gridX = 48, gridY = midY - (10 * STEP) / 2;   // 10 x 10 starting grid
  const startLine = gridX + 10 * STEP + 10;
  const zoneLeft = startLine + 22, zoneW = (track.x + track.w - zoneLeft) / d.bins.length;
  const finishX = zoneLeft + 4 * zoneW - 8;
  const perRow = 6;

  const svg = makeSvg(sel + " .chart", W, H);
  svg.attr("aria-label", `Race animation of 100 games. How far each runs shows its reviews. ${d.bins.map((b, i) => `${d.per100[i]} reach ${b} reviews`).join(", ")}.`);

  // ---- Track ----
  svg.append("rect").attr("x", track.x).attr("y", track.y).attr("width", track.w).attr("height", track.h).attr("rx", 18)
    .attr("fill", "#3b4150").attr("stroke", COLORS.ink).attr("stroke-width", 3);
  // Grass edge and lane lines
  [track.y + 8, track.y + track.h - 12].forEach((y) =>
    svg.append("rect").attr("x", track.x + 14).attr("y", y).attr("width", track.w - 28).attr("height", 4).attr("fill", "#fff").attr("opacity", 0.8));
  [midY - 45, midY + 45].forEach((y) =>
    svg.append("line").attr("x1", track.x + 14).attr("x2", track.x + track.w - 14).attr("y1", y).attr("y2", y)
      .attr("stroke", "#fff").attr("stroke-width", 2).attr("stroke-dasharray", "18 14").attr("opacity", 0.35));
  // Checkered strips for the start and finish lines
  const checker = (x, label, color) => {
    const g = svg.append("g");
    const n = Math.floor((track.h - 28) / 8);
    for (let r = 0; r < n; r++) for (let c = 0; c < 2; c++)
      g.append("rect").attr("x", x + c * 8).attr("y", track.y + 14 + r * 8).attr("width", 8).attr("height", 8)
        .attr("fill", (r + c) % 2 ? "#fff" : "#111");
    g.append("text").attr("class", "pixel-text").attr("x", x + 8).attr("y", track.y - 14).attr("text-anchor", "middle")
      .attr("fill", color).style("font-size", "11px").text(label);
    return g;
  };
  checker(startLine - 8, "START", COLORS.ink);
  checker(finishX, "FINISH", COLORS.orange);

  // Distance markers: the review count you need to get this far.
  const marks = ["1", "11", "101", "1,001"];
  marks.forEach((m, i) => {
    const x = zoneLeft + (i + 1) * zoneW - (i === 3 ? 0 : 8);
    if (i === 3) return;  // the finish line marks 1,001
    svg.append("line").attr("x1", x).attr("x2", x).attr("y1", track.y + 14).attr("y2", track.y + track.h - 14)
      .attr("stroke", "#fff").attr("stroke-width", 2).attr("opacity", 0.5);
    svg.append("text").attr("class", "label-muted").attr("x", x).attr("y", track.y - 14).attr("text-anchor", "middle").text(`${m} review${m === "1" ? "" : "s"}`);
  });

  // Zone names under the track, and counts that pop up after the race.
  const zones = svg.append("g").selectAll("g").data(d.bins).join("g")
    .attr("transform", (_, i) => `translate(${zoneLeft + i * zoneW},0)`);
  zones.append("text").attr("class", "label").attr("x", zoneW / 2 - 8).attr("y", track.y + track.h + 24).attr("text-anchor", "middle")
    .style("font-weight", 600).text((b) => `${b} reviews`);
  svg.append("text").attr("class", "axis-title").attr("x", track.x + track.w / 2).attr("y", track.y + track.h + 46)
    .attr("text-anchor", "middle").text("How far a game gets = how many reviews it gets");
  // Every pile stacks up from the same baseline, so heights can be compared like bars.
  const baseY = track.y + track.h - 22;
  const pileTop = (i) => baseY - Math.ceil(d.per100[i] / perRow) * STEP;
  const counts = zones.append("g").attr("opacity", 0);
  counts.append("rect").attr("x", zoneW / 2 - 8 - 40).attr("y", (_, i) => pileTop(i) - 33).attr("width", 80).attr("height", 25).attr("rx", 4)
    .attr("fill", (_, i) => (i === 4 ? COLORS.orange : "#fff")).attr("stroke", COLORS.ink).attr("stroke-width", 2);
  counts.append("text").attr("class", "value-label").attr("x", zoneW / 2 - 8).attr("y", (_, i) => pileTop(i) - 15.5).attr("text-anchor", "middle")
    .attr("fill", (_, i) => (i === 4 ? "#fff" : COLORS.ink)).style("fill", (_, i) => (i === 4 ? "#fff" : null))
    .text((_, i) => `${d.per100[i]} games`);

  // ---- Racers ----
  const blocks = [];
  d.per100.forEach((n, bin) => { for (let k = 0; k < n; k++) blocks.push({ bin, k }); });
  d3.shuffle(blocks).forEach((b, i) => {
    b.sx = gridX + (i % 10) * STEP;
    b.sy = gridY + Math.floor(i / 10) * STEP;
    const left = zoneLeft + b.bin * zoneW + zoneW / 2 - 8 - (perRow * STEP) / 2;
    b.ex = left + (b.k % perRow) * STEP;
    b.ey = baseY - (Math.floor(b.k / perRow) + 1) * STEP;
  });
  const rects = svg.append("g").selectAll("rect").data(blocks).join("rect")
    .attr("width", B).attr("height", B).attr("rx", 3)
    .attr("x", (b) => b.sx).attr("y", (b) => b.sy)
    .attr("fill", (b) => COLORS.reviewRamp[b.bin]).attr("stroke", "#fff").attr("stroke-width", 1);
  const idleTip = () => "<strong>1 game</strong>Press Start to see how far it gets";
  withTooltip(rects, idleTip);

  const fx = svg.append("g");
  const banner = svg.append("text").attr("class", "pixel-text").attr("text-anchor", "middle").attr("dominant-baseline", "middle")
    .attr("x", track.x + track.w / 2).attr("y", midY).attr("fill", "#ffe7a3").attr("stroke", COLORS.ink).attr("stroke-width", 2)
    .attr("paint-order", "stroke").style("font-size", "56px").attr("opacity", 0);

  const card = document.querySelector(sel);
  // The buttons sit on the track itself: a big Start in the middle before the
  // race, then a small "Race again" in the corner once it is over.
  const controls = card.querySelector(".controls");
  if (controls) card.querySelector(".chart").appendChild(controls);
  const startBtn = card.querySelector('[data-action="start"]');
  const resetBtn = card.querySelector('[data-action="reset"]');
  // Place a button over a point of the drawing (in drawing units). The drawing
  // is centered inside the svg box, so work out its real size and offset.
  const place = (btn, px, py) => {
    const el = svg.node(), bw = el.clientWidth, bh = el.clientHeight;
    const k = Math.min(bw / W, bh / H), ox = (bw - W * k) / 2;
    btn.style.left = `${ox + px * k}px`;
    btn.style.top = `${py * k}px`;
  };
  const placeButtons = () => {
    place(startBtn, track.x + track.w / 2, midY);
    place(resetBtn, gridX + (10 * STEP) / 2, midY);  // the empty starting grid
  };
  placeButtons();
  window.addEventListener("resize", placeButtons);
  new ResizeObserver(placeButtons).observe(svg.node());
  const takeaway = card.querySelector(".takeaway");
  takeaway.textContent = `Out of every 100 games, ${d.per100[0]} never leave the start with zero reviews, and only ${d.per100.at(-1)} cross the finish line at 1,000+ reviews.`;
  const wait = (ms) => new Promise((res) => setTimeout(res, ms));
  let token = 0;

  async function countdown(my) {
    for (const t of ["3", "2", "1", "GO!"]) {
      if (my !== token) return false;
      banner.text(t).attr("opacity", 1).style("font-size", "70px")
        .transition().duration(520).ease(d3.easeCubicOut).style("font-size", "48px").attr("opacity", t === "GO!" ? 1 : 0.2);
      await wait(560);
    }
    banner.transition().duration(300).attr("opacity", 0);
    return true;
  }

  async function run() {
    const my = ++token;
    startBtn.disabled = true;
    startBtn.hidden = true;
    resetBtn.hidden = true;
    tooltip.hide();
    if (!prefersReducedMotion && !(await countdown(my))) return;
    if (my !== token) return;
    // Each racer hops along to its spot. Farther spots take longer.
    const hopTween = (b) => {
      const ix = d3.interpolate(b.sx, b.ex), iy = d3.interpolate(b.sy, b.ey);
      const hops = 2 + b.bin * 3;
      return { ix, iy, hops };
    };
    const t = rects.interrupt().transition()
      .delay(() => motion(Math.random() * 350))
      .duration((b) => motion(700 + b.bin * 650 + Math.random() * 500))
      .ease(d3.easeSinInOut);
    t.attrTween("x", (b) => { const h = hopTween(b); return (u) => h.ix(u); })
      .attrTween("y", (b) => { const h = hopTween(b); return (u) => h.iy(u) - Math.abs(Math.sin(u * Math.PI * h.hops)) * 7; });
    withTooltip(rects, (b) => `<strong>1 game</strong>Gets ${d.bins[b.bin]} reviews<br>${d.per100[b.bin]} of every 100 games stop here`);
    await t.end().catch(() => {});
    if (my !== token) return;
    counts.transition().duration(motion(400)).delay((_, i) => motion(i * 120)).attr("opacity", 1);
    celebrate();
    takeaway.hidden = false;
    resetBtn.hidden = false;
  }

  // Little pixel sparks at the finish line for the games that made it.
  function celebrate() {
    if (prefersReducedMotion) return;
    const cx = finishX + zoneW / 2, cy = pileTop(4);
    d3.range(18).forEach((i) => {
      const a = (i / 18) * Math.PI * 2, r = 50 + Math.random() * 30;
      fx.append("rect").attr("x", cx).attr("y", cy).attr("width", 6).attr("height", 6)
        .attr("fill", [COLORS.orange, "#ffe7a3", COLORS.blue][i % 3])
        .transition().duration(900).ease(d3.easeCubicOut)
        .attr("x", cx + Math.cos(a) * r).attr("y", cy + Math.sin(a) * r).attr("opacity", 0).remove();
    });
  }

  function reset() {
    token++;
    banner.interrupt().attr("opacity", 0);
    fx.selectAll("*").remove();
    rects.interrupt().transition().duration(motion(500)).attr("x", (b) => b.sx).attr("y", (b) => b.sy);
    counts.interrupt().attr("opacity", 0);
    takeaway.hidden = true;
    startBtn.disabled = false;
    startBtn.hidden = false;
    resetBtn.hidden = true;
    withTooltip(rects, idleTip);
  }
  startBtn.addEventListener("click", run);
  resetBtn.addEventListener("click", () => { reset(); startBtn.hidden = true; setTimeout(run, motion(550)); });
}
