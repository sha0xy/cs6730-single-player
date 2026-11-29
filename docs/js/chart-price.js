// Sketch 6: reviews per game by price, median with the 25th to 75th percentile range.
function drawPrice(sel) {
  const data = window.STEAM_DATA.price.bands;
  const W = 1000, H = 400, m = { top: 24, right: 20, bottom: 56, left: 64 };
  const svg = makeSvg(sel + " .chart", W, H);
  svg.attr("aria-label", "Box chart of reviews per game by price range");

  const x = d3.scaleBand().domain(data.map((d) => d.band)).range([m.left, W - m.right]).padding(0.45);
  const y = d3.scaleLinear().domain([0, d3.max(data, (d) => d.p75) * 1.15]).nice().range([H - m.bottom, m.top]);

  svg.append("g").attr("class", "grid").attr("transform", `translate(${m.left},0)`)
    .call(d3.axisLeft(y).ticks(6).tickSize(-(W - m.left - m.right)).tickFormat(""));
  svg.append("g").attr("class", "axis").attr("transform", `translate(0,${H - m.bottom})`).call(d3.axisBottom(x).tickSizeOuter(0));
  svg.append("g").attr("class", "axis").attr("transform", `translate(${m.left},0)`).call(d3.axisLeft(y).ticks(6));
  svg.append("text").attr("class", "axis-title").attr("x", (m.left + W - m.right) / 2).attr("y", H - 12)
    .attr("text-anchor", "middle").text("Price of the game");
  svg.append("text").attr("class", "axis-title").attr("transform", "rotate(-90)")
    .attr("x", -(H - m.bottom + m.top) / 2).attr("y", 18).attr("text-anchor", "middle").text("Reviews per game");

  const best = d3.greatest(data, (d) => d.median);
  const g = svg.append("g").selectAll("g").data(data).join("g")
    .attr("transform", (d) => `translate(${x(d.band)},0)`);
  const bw = x.bandwidth();
  g.append("rect").attr("class", "box").attr("x", 0).attr("width", bw).attr("rx", 4)
    .attr("y", y(0)).attr("height", 0)
    .attr("fill", (d) => (d === best ? COLORS.orange : COLORS.blue)).attr("fill-opacity", 0.25)
    .attr("stroke", (d) => (d === best ? COLORS.orange : COLORS.blue)).attr("stroke-width", 1.5);
  g.append("line").attr("class", "median").attr("x1", 0).attr("x2", bw).attr("y1", y(0)).attr("y2", y(0))
    .attr("stroke", COLORS.ink).attr("stroke-width", 2.5);
  g.append("circle").attr("class", "dot").attr("cx", bw / 2).attr("cy", y(0)).attr("r", 6)
    .attr("fill", (d) => (d === best ? COLORS.orange : COLORS.blue)).attr("stroke", "#fff").attr("stroke-width", 2);
  g.append("text").attr("class", "value-label").attr("x", bw / 2).attr("text-anchor", "middle")
    .attr("y", (d) => y(d.p75) - 8).attr("opacity", 0).text((d) => `median ${fmt.num(d.median)}`);

  // Wide hit area for the tooltip.
  const hit = g.append("rect").attr("x", -12).attr("width", bw + 24).attr("y", m.top).attr("height", H - m.bottom - m.top).attr("fill", "transparent");
  withTooltip(hit, (d) => `<strong>${d.band}</strong>${fmt.int(d.games)} games<br>Median: ${fmt.num(d.median)} reviews<br>Middle half: ${fmt.num(d.p25)} to ${fmt.num(d.p75)} reviews<br>Top 10% have ${fmt.num(d.p90)}+ reviews<br>${fmt.pct(d.zero_share * 100)} have no reviews`);

  onFirstView(document.querySelector(sel), () => {
    const t = svg.transition().duration(motion(800));
    g.select(".box").transition(t).attr("y", (d) => y(d.p75)).attr("height", (d) => y(d.p25) - y(d.p75));
    g.select(".median").transition(t).attr("y1", (d) => y(d.median)).attr("y2", (d) => y(d.median));
    g.select(".dot").transition(t).attr("cy", (d) => y(d.median));
    g.selectAll(".value-label").transition().delay(motion(800)).duration(motion(300)).attr("opacity", 1);
  });
}
