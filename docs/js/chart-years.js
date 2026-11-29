// Sketch 1: games released on Steam each year (bar chart).
function drawYears(sel) {
  const data = window.STEAM_DATA.years.years;
  const W = 1000, H = 380, m = { top: 20, right: 16, bottom: 44, left: 64 };
  const svg = makeSvg(sel + " .chart", W, H);
  svg.attr("aria-label", "Bar chart of games released on Steam each year, rising sharply after 2014");

  const x = d3.scaleBand().domain(data.map((d) => d.year)).range([m.left, W - m.right]).padding(0.2);
  const y = d3.scaleLinear().domain([0, d3.max(data, (d) => d.games)]).nice().range([H - m.bottom, m.top]);

  svg.append("g").attr("class", "grid").attr("transform", `translate(${m.left},0)`)
    .call(d3.axisLeft(y).ticks(5).tickSize(-(W - m.left - m.right)).tickFormat(""));
  svg.append("g").attr("class", "axis").attr("transform", `translate(0,${H - m.bottom})`)
    .call(d3.axisBottom(x).tickValues(data.map((d) => d.year).filter((yv) => yv % 2 === 0)).tickSizeOuter(0));
  svg.append("g").attr("class", "axis").attr("transform", `translate(${m.left},0)`)
    .call(d3.axisLeft(y).ticks(5).tickFormat(d3.format(",")));
  svg.append("text").attr("class", "axis-title").attr("transform", "rotate(-90)")
    .attr("x", -(H - m.bottom + m.top) / 2).attr("y", 16).attr("text-anchor", "middle").text("Games released");

  const bars = svg.append("g").selectAll("rect").data(data).join("rect")
    .attr("x", (d) => x(d.year)).attr("width", x.bandwidth())
    .attr("y", y(0)).attr("height", 0).attr("rx", 3)
    .attr("fill", COLORS.blue).attr("opacity", (d) => (d.partial ? 0.35 : 1));
  withTooltip(bars, (d) => `<strong>${d.year}</strong>${fmt.int(d.games)} games released${d.partial ? "<br><em>Partial year</em>" : ""}`);

  const last = data.filter((d) => !d.partial).at(-1);
  const label = svg.append("text").attr("class", "value-label").attr("text-anchor", "middle")
    .attr("x", x(last.year) + x.bandwidth() / 2).attr("y", y(last.games) - 8)
    .attr("opacity", 0).text(fmt.int(last.games));

  onFirstView(document.querySelector(sel), () => {
    bars.transition().duration(motion(900)).delay((d, i) => motion(i * 35))
      .attr("y", (d) => y(d.games)).attr("height", (d) => y(0) - y(d.games));
    label.transition().delay(motion(1400)).duration(motion(400)).attr("opacity", 1);
  });
}
