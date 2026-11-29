// Sketch 3: 100 game blocks race from a start line to their review range.
// Each block is 1 game. Counts are per 100 games released 2014 to 2025.
function drawRace(sel) {
  const d = window.STEAM_DATA.race;
  const W = 1000, H = 400;
  const B = 14, GAP = 3, STEP = B + GAP;          // block size and spacing
  const startX = 24, startY = 70;                 // top left of the 10 x 10 start grid
  const laneLeft = 250, laneRight = W - 10, baseY = 330;
  const colW = (laneRight - laneLeft) / d.bins.length;
  const perRow = 6;

  const svg = makeSvg(sel + " .chart", W, H);
  svg.attr("aria-label", `Animation of 100 games moving into review ranges. ${d.bins.map((b, i) => `${d.per100[i]} reach ${b} reviews`).join(", ")}.`);

  // Track: start line and lanes.
  svg.append("text").attr("class", "label-muted").attr("x", startX).attr("y", startY - 18).text("Start line: 100 new games");
  svg.append("line").attr("x1", startX + 10 * STEP + 8).attr("x2", startX + 10 * STEP + 8)
    .attr("y1", startY - 6).attr("y2", startY + 10 * STEP).attr("stroke", COLORS.ink).attr("stroke-dasharray", "4 4");
  [baseY + 4, baseY + 14].forEach((yy) =>
    svg.append("line").attr("x1", laneLeft - 20).attr("x2", laneRight).attr("y1", yy).attr("y2", yy).attr("stroke", "#ddd"));

  // Finish zones, one per review range.
  const zones = svg.append("g").selectAll("g").data(d.bins).join("g")
    .attr("transform", (_, i) => `translate(${laneLeft + i * colW},0)`);
  zones.append("text").attr("class", "label").attr("x", colW / 2).attr("y", baseY + 36).attr("text-anchor", "middle")
    .style("font-weight", 600).text((b) => `${b} reviews`);
  const counts = zones.append("text").attr("class", "value-label").attr("x", colW / 2).attr("text-anchor", "middle")
    .attr("y", (_, i) => baseY - Math.ceil(d.per100[i] / perRow) * STEP - 10)
    .attr("opacity", 0).text((_, i) => `${d.per100[i]} games`);
  svg.append("text").attr("class", "axis-title").attr("x", laneLeft + (laneRight - laneLeft) / 2).attr("y", baseY + 60)
    .attr("text-anchor", "middle").text("Number of reviews the game gets");

  // Blocks: assign each to a review range, shuffle so the start grid is mixed.
  const blocks = [];
  d.per100.forEach((n, bin) => { for (let k = 0; k < n; k++) blocks.push({ bin, k }); });
  d3.shuffle(blocks).forEach((b, i) => {
    b.sx = startX + (i % 10) * STEP;
    b.sy = startY + Math.floor(i / 10) * STEP;
    const centre = laneLeft + b.bin * colW + colW / 2 - (perRow * STEP) / 2;
    b.ex = centre + (b.k % perRow) * STEP;
    b.ey = baseY - B - Math.floor(b.k / perRow) * STEP;
  });

  const rects = svg.append("g").selectAll("rect").data(blocks).join("rect")
    .attr("width", B).attr("height", B).attr("rx", 3)
    .attr("x", (b) => b.sx).attr("y", (b) => b.sy)
    .attr("fill", (b) => COLORS.reviewRamp[b.bin]).attr("stroke", "#fff").attr("stroke-width", 1);
  withTooltip(rects, () => "<strong>1 game</strong>Press Start to see where it ends up");

  // Legend
  svg.append("rect").attr("x", startX).attr("y", startY + 10 * STEP + 18).attr("width", B).attr("height", B).attr("rx", 3).attr("fill", COLORS.reviewRamp[2]);
  svg.append("text").attr("class", "label-muted").attr("x", startX + B + 8).attr("y", startY + 10 * STEP + 30).text("= 1 game");

  const card = document.querySelector(sel);
  const startBtn = card.querySelector('[data-action="start"]');
  const takeaway = card.querySelector(".takeaway");
  const none = d.per100[0], big = d.per100.at(-1);
  takeaway.textContent = `Out of every 100 games, ${none} get no reviews at all, and only ${big} pass 1,000 reviews.`;

  function run() {
    startBtn.disabled = true;
    tooltip.hide();
    rects.interrupt()
      .transition().duration((b) => motion(900 + b.bin * 450 + Math.random() * 400))
      .delay(() => motion(Math.random() * 500))
      .ease(d3.easeCubicInOut)
      .attr("x", (b) => b.ex).attr("y", (b) => b.ey)
      .end().catch(() => {}).then(() => {
        counts.transition().duration(motion(400)).attr("opacity", 1);
        takeaway.hidden = false;
      });
    withTooltip(rects, (b) => `<strong>1 game</strong>Ends up with ${d.bins[b.bin]} reviews<br>${d.per100[b.bin]} of every 100 games land here`);
  }
  function reset() {
    rects.interrupt().transition().duration(motion(500)).attr("x", (b) => b.sx).attr("y", (b) => b.sy);
    counts.interrupt().attr("opacity", 0);
    takeaway.hidden = true;
    startBtn.disabled = false;
    withTooltip(rects, () => "<strong>1 game</strong>Press Start to see where it ends up");
  }
  startBtn.addEventListener("click", run);
  card.querySelector('[data-action="reset"]').addEventListener("click", reset);
}
