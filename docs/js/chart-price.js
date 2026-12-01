// Sketch 6: median reviews per game by price range, as simple bars.
// The 25th to 75th percentile box was dropped after user testing: the 25th
// percentile is 0 for most ranges, and the tall 75th percentile was misleading.
// The percentiles are still in the tooltip.
function drawPrice(sel) {
  const data = window.STEAM_DATA.price.bands;
  const W = 1000, H = 420, m = { top: 30, right: 20, bottom: 60, left: 70 };
  const svg = makeSvg(sel + " .chart", W, H);
  svg.attr("aria-label", `Bar chart of median reviews per game by price range. ${data.map((d) => `${d.band}: ${d.median}`).join(", ")}.`);

  const x = d3.scaleBand().domain(data.map((d) => d.band)).range([m.left, W - m.right]).padding(0.35);
  const y = d3.scaleLinear().domain([0, d3.max(data, (d) => d.median) * 1.2]).nice().range([H - m.bottom, m.top]);

  svg.append("g").attr("class", "grid").attr("transform", `translate(${m.left},0)`)
    .call(d3.axisLeft(y).ticks(5).tickSize(-(W - m.left - m.right)).tickFormat(""));
  svg.append("g").attr("class", "axis").attr("transform", `translate(0,${H - m.bottom})`).call(d3.axisBottom(x).tickSizeOuter(0));
  svg.append("g").attr("class", "axis").attr("transform", `translate(${m.left},0)`).call(d3.axisLeft(y).ticks(5));
  svg.append("text").attr("class", "axis-title").attr("x", (m.left + W - m.right) / 2).attr("y", H - 14)
    .attr("text-anchor", "middle").text("Price of the game");
  svg.append("text").attr("class", "axis-title").attr("transform", "rotate(-90)")
    .attr("x", -(H - m.bottom + m.top) / 2).attr("y", 20).attr("text-anchor", "middle").text("Median reviews per game");

  const best = d3.greatest(data, (d) => d.median);
  const color = (d) => (d === best ? COLORS.orange : COLORS.blue);
  const g = svg.append("g").selectAll("g").data(data).join("g").attr("transform", (d) => `translate(${x(d.band)},0)`);
  const bars = g.append("rect").attr("width", x.bandwidth()).attr("rx", 4)
    .attr("y", y(0)).attr("height", 0).attr("fill", color);
  const labels = g.append("text").attr("class", "value-label").attr("x", x.bandwidth() / 2).attr("text-anchor", "middle")
    .attr("y", (d) => y(d.median) - 8).attr("opacity", 0).style("font-size", "16px")
    .text((d) => `${fmt.num(d.median)} review${d.median === 1 ? "" : "s"}`);

  // Wide hit area for the tooltip.
  const hit = g.append("rect").attr("x", -10).attr("width", x.bandwidth() + 20).attr("y", m.top).attr("height", H - m.bottom - m.top).attr("fill", "transparent");
  withTooltip(hit, (d) => `<strong>${d.band}</strong>${fmt.int(d.games)} games<br>Median: ${fmt.num(d.median)} reviews<br>Middle half: ${fmt.num(d.p25)} to ${fmt.num(d.p75)} reviews<br>Top 10% have ${fmt.num(d.p90)}+ reviews<br>${fmt.pct(d.zero_share * 100)} have no reviews`);

  onFirstView(document.querySelector(sel), () => {
    bars.transition().duration(motion(800)).attr("y", (d) => y(d.median)).attr("height", (d) => y(0) - y(d.median));
    labels.transition().delay(motion(700)).duration(motion(300)).attr("opacity", 1);
  });
}
