// UpSet plot: exact combinations of the six standout tags that the most top 1%
// games have. Each column is one combination. Blue bars are the share of top 1%
// games with exactly that combination, gray bars the share of all tagged games.
// The dots below show which tags are in the combination.
function drawUpset(sel) {
  const d = window.STEAM_DATA.upset;
  if (!d) return;
  const W = 1000, H = 520;
  const left = 230, top = 46, barH = 230, rowH = 30;
  const n = d.combos.length, colW = (W - left - 10) / n;
  const svg = makeSvg(sel + " .chart", W, H);
  svg.attr("aria-label", `UpSet plot of tag combinations in the top 1% of games. Most common: ${d.combos[0].tags.join(" + ")}, ${d.combos[0].pct_top}% of top games.`);

  const y = d3.scaleLinear().domain([0, d3.max(d.combos, (c) => Math.max(c.pct_top, c.pct_all)) * 1.18]).range([top + barH, top]);
  svg.append("g").attr("class", "axis").attr("transform", `translate(${left - 6},0)`)
    .call(d3.axisLeft(y).ticks(5).tickFormat((v) => v + "%"))
    .call((g) => g.select(".domain").remove());
  svg.append("text").attr("font-size", 12).attr("fill", COLORS.ink2).attr("x", left - 6).attr("y", top - 26).attr("text-anchor", "end")
    .text("Share of games with exactly this combo");

  // Legend
  const lg = svg.append("g").attr("transform", `translate(${W - 290},${top - 36})`);
  lg.append("rect").attr("width", 12).attr("height", 12).attr("rx", 2).attr("fill", COLORS.blue);
  lg.append("text").attr("font-size", 12).attr("fill", COLORS.ink).attr("x", 18).attr("y", 10).text(`Top 1% games (${fmt.int(d.top_games)})`);
  lg.append("rect").attr("x", 160).attr("width", 12).attr("height", 12).attr("rx", 2).attr("fill", "#c7ccd4");
  lg.append("text").attr("font-size", 12).attr("fill", COLORS.ink).attr("x", 178).attr("y", 10).text("All games");

  // Rows for each tag, with its own share on the left
  const mY = top + barH + 40;
  const sx = d3.scaleLinear().domain([0, d3.max(d.sizes, (s) => s.pct_top)]).range([0, 80]);
  d.sets.forEach((t, i) => {
    const yy = mY + i * rowH, s = d.sizes[i];
    if (i % 2 === 0) svg.append("rect").attr("x", 0).attr("y", yy - rowH / 2).attr("width", W).attr("height", rowH).attr("fill", "#f4f6fa");
    svg.append("text").attr("x", left - 14).attr("y", yy + 4).attr("text-anchor", "end").attr("font-size", 13).attr("font-weight", 600).attr("fill", COLORS.ink).text(t);
    svg.append("rect").attr("x", 4).attr("y", yy - 8).attr("width", sx(s.pct_top)).attr("height", 7).attr("rx", 2).attr("fill", COLORS.blue);
    svg.append("rect").attr("x", 4).attr("y", yy + 1).attr("width", Math.max(1, sx(s.pct_all))).attr("height", 7).attr("rx", 2).attr("fill", "#c7ccd4");
    svg.append("text").attr("x", 8 + sx(s.pct_top)).attr("y", yy - 1).attr("font-size", 9).attr("fill", COLORS.ink2).text(fmt.pct(s.pct_top));
  });
  svg.append("text").attr("font-size", 12).attr("fill", COLORS.ink2).attr("x", 4).attr("y", mY + d.sets.length * rowH - 2).text("Each tag on its own");
  svg.append("text").attr("font-size", 12).attr("fill", COLORS.ink2).attr("x", left - 14).attr("y", y(0) + 18).attr("text-anchor", "end").text("times more common");

  // One column per combination
  const cols = svg.append("g").selectAll("g").data(d.combos).join("g")
    .attr("transform", (c, i) => `translate(${left + colW * i + colW / 2},0)`);
  const bw = Math.min(20, colW * 0.32);
  cols.append("rect").attr("class", "hit").attr("x", -colW / 2).attr("y", top - 10).attr("width", colW).attr("height", mY + d.sets.length * rowH - top).attr("fill", "transparent");
  cols.append("rect").attr("class", "bar-top").attr("x", -bw - 1).attr("width", bw).attr("rx", 3).attr("fill", COLORS.blue)
    .attr("y", y(0)).attr("height", 0)
    .transition().duration(motion(600)).delay((c, i) => motion(i * 50))
    .attr("y", (c) => y(c.pct_top)).attr("height", (c) => y(0) - y(c.pct_top));
  cols.append("rect").attr("x", 1).attr("width", bw).attr("rx", 3).attr("fill", "#c7ccd4")
    .attr("y", (c) => y(c.pct_all)).attr("height", (c) => Math.max(1, y(0) - y(c.pct_all)));
  cols.append("text").attr("class", "value-label").attr("font-size", 12).attr("x", -bw / 2 - 1).attr("y", (c) => y(c.pct_top) - 6).attr("text-anchor", "middle").text((c) => fmt.pct1(c.pct_top));
  const lift = (c) => c.pct_top / c.pct_all;
  cols.append("text").attr("y", y(0) + 18).attr("text-anchor", "middle").attr("font-size", 11)
    .attr("font-weight", (c) => (lift(c) >= 10 ? 700 : 400)).attr("fill", (c) => (lift(c) >= 10 ? COLORS.orange : COLORS.ink2))
    .text((c) => "×" + (lift(c) >= 10 ? Math.round(lift(c)) : lift(c).toFixed(1)));
  cols.each(function (c) {
    const g = d3.select(this);
    const on = d.sets.map((t) => c.tags.includes(t));
    const ys = on.map((o, k) => (o ? mY + k * rowH : null)).filter((v) => v !== null);
    if (ys.length > 1) g.append("line").attr("y1", d3.min(ys)).attr("y2", d3.max(ys)).attr("stroke", COLORS.ink).attr("stroke-width", 3);
    d.sets.forEach((t, k) => g.append("circle").attr("cy", mY + k * rowH).attr("r", 7).attr("fill", on[k] ? COLORS.ink : "#dde1e7"));
  });

  // Hover a column to highlight it and see the numbers
  cols.style("cursor", "default")
    .on("pointerenter.hl", function () { cols.attr("opacity", 0.35); d3.select(this).attr("opacity", 1); })
    .on("pointerleave.hl", () => cols.attr("opacity", 1));
  withTooltip(cols, (c) => `<strong>${c.tags.join(" + ")}</strong>${fmt.int(c.top)} of ${fmt.int(d.top_games)} top 1% games (${fmt.pct1(c.pct_top)})<br>${fmt.int(c.all)} of ${fmt.int(d.all_games)} all games (${fmt.pct1(c.pct_all)})<br>${lift(c).toFixed(1)} times more common in the top 1%`);
}
