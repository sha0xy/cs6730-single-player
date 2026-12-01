// Sketch 8: share of new games with an AI disclosure (left) and median reviews,
// AI vs no AI, by release year (right). Orange always means AI disclosure.
function drawAi(sel) {
  const d = window.STEAM_DATA.ai;
  // Group the months into quarters (changed after user testing: monthly points
  // were too busy). The share is weighted by how many games came out each month.
  const quarters = d3.rollups(d.months, (v) => {
    const games = d3.sum(v, (r) => r.games);
    return { games, share: (d3.sum(v, (r) => (r.share * r.games) / 100) / games) * 100, months: v.length };
  }, (r) => { const [yy, mm] = r.month.split("-").map(Number); return `${yy}-${Math.ceil(mm / 3)}`; })
    .map(([key, v]) => { const [yy, q] = key.split("-").map(Number); return { ...v, year: yy, q, date: new Date(yy, (q - 1) * 3, 1) }; });
  const months = quarters;  // the code below draws one point per quarter
  const qName = (r) => `Q${r.q} ${r.year}`;
  const W = 500, H = 340, m = { top: 36, right: 16, bottom: 44, left: 52 };

  // Left: line chart
  const a = makeSvg(sel + " .chart-left", W, H);
  a.attr("aria-label", "Line chart of the share of new games with an AI disclosure by quarter, rising from near 0% in early 2024 to about half in late 2026");
  const x = d3.scaleTime().domain(d3.extent(months, (r) => r.date)).range([m.left, W - m.right]);
  const y = d3.scaleLinear().domain([0, 100]).range([H - m.bottom, m.top]);
  a.append("text").attr("class", "label").style("font-weight", 600).attr("x", m.left).attr("y", 16).text("Share of new games with an AI disclosure");
  a.append("g").attr("class", "grid").attr("transform", `translate(${m.left},0)`)
    .call(d3.axisLeft(y).ticks(5).tickSize(-(W - m.left - m.right)).tickFormat(""));
  a.append("g").attr("class", "axis").attr("transform", `translate(0,${H - m.bottom})`)
    .call(d3.axisBottom(x).tickValues(months.filter((r) => r.q === 1 || r.q === 3).map((r) => r.date))
      .tickFormat((t) => `Q${Math.floor(t.getMonth() / 3) + 1} ${t.getFullYear()}`).tickSizeOuter(0));
  a.append("g").attr("class", "axis").attr("transform", `translate(${m.left},0)`).call(d3.axisLeft(y).ticks(5).tickFormat((v) => `${v}%`));
  const line = d3.line().x((r) => x(r.date)).y((r) => y(r.share));
  const path = a.append("path").datum(months).attr("fill", "none").attr("stroke", COLORS.orange).attr("stroke-width", 2.5).attr("d", line);
  const pts = a.append("g").selectAll("circle").data(months).join("circle")
    .attr("cx", (r) => x(r.date)).attr("cy", (r) => y(r.share)).attr("r", 5).attr("fill", COLORS.orange).attr("stroke", "#fff").attr("stroke-width", 1.5);
  const hits = a.append("g").selectAll("rect").data(months).join("rect")
    .attr("x", (r) => x(r.date) - 14).attr("width", 28).attr("y", m.top).attr("height", H - m.top - m.bottom).attr("fill", "transparent");
  withTooltip(hits, (r) => `<strong>${qName(r)}${r.months < 3 ? " (partial)" : ""}</strong>${fmt.pct1(r.share)} of ${fmt.int(r.games)} new games disclosed AI`);
  const lastM = months.at(-1);
  // Label the latest quarter above the line, clear of the last few points.
  const peak = d3.max(months.slice(-2), (r) => r.share);
  a.append("text").attr("class", "value-label").attr("x", x(lastM.date) - 4).attr("y", y(peak) - 18).attr("text-anchor", "end")
    .text(`${fmt.pct(lastM.share)} in ${qName(lastM)}`);

  // Right: grouped bars
  const b = makeSvg(sel + " .chart-right", W, H);
  b.attr("aria-label", "Grouped bar chart of median reviews per game for AI and non-AI games by year; AI games have fewer reviews every year");
  const groups = ["No AI disclosure", "AI disclosure"];
  const rows = d.years.flatMap((r) => [
    { year: r.year, group: groups[0], value: r.no_ai },
    { year: r.year, group: groups[1], value: r.ai },
  ]);
  const x0 = d3.scaleBand().domain(d.years.map((r) => r.year)).range([m.left, W - m.right]).padding(0.25);
  const x1 = d3.scaleBand().domain(groups).range([0, x0.bandwidth()]).padding(0.08);
  const yb = d3.scaleLinear().domain([0, d3.max(rows, (r) => r.value) * 1.15]).nice().range([H - m.bottom, m.top]);
  const col = d3.scaleOrdinal(groups, [COLORS.blue, COLORS.orange]);
  b.append("text").attr("class", "label").style("font-weight", 600).attr("x", m.left).attr("y", 16).text("Median reviews per game, by release year");
  b.append("g").attr("class", "grid").attr("transform", `translate(${m.left},0)`)
    .call(d3.axisLeft(yb).ticks(5).tickSize(-(W - m.left - m.right)).tickFormat(""));
  b.append("g").attr("class", "axis").attr("transform", `translate(0,${H - m.bottom})`).call(d3.axisBottom(x0).tickSizeOuter(0));
  b.append("g").attr("class", "axis").attr("transform", `translate(${m.left},0)`).call(d3.axisLeft(yb).ticks(5));
  const bars = b.append("g").selectAll("rect").data(rows).join("rect")
    .attr("x", (r) => x0(r.year) + x1(r.group)).attr("width", x1.bandwidth())
    .attr("y", (r) => yb(r.value)).attr("height", (r) => yb(0) - yb(r.value)).attr("rx", 3).attr("fill", (r) => col(r.group));
  withTooltip(bars, (r) => `<strong>${r.year}, ${r.group}</strong>Median ${fmt.num(r.value)} reviews per game`);
  b.append("g").selectAll("text").data(rows).join("text").attr("class", "value-label").attr("text-anchor", "middle")
    .attr("x", (r) => x0(r.year) + x1(r.group) + x1.bandwidth() / 2).attr("y", (r) => yb(r.value) - 5).text((r) => fmt.num(r.value));
  // Legend
  const lg = b.append("g").attr("transform", `translate(${W - m.right - 250},${8})`);
  groups.forEach((gname, i) => {
    const row = lg.append("g").attr("transform", `translate(${i * 130},0)`);
    row.append("rect").attr("width", 12).attr("height", 12).attr("rx", 2).attr("fill", col(gname));
    row.append("text").attr("class", "label-muted").attr("x", 18).attr("y", 10).text(gname);
  });
  b.select("text").attr("y", 36);  // title below legend

  // Reveal the line on first view.
  const len = path.node().getTotalLength();
  path.attr("stroke-dasharray", `${len} ${len}`).attr("stroke-dashoffset", len);
  pts.attr("opacity", 0);
  onFirstView(document.querySelector(sel), () => {
    path.transition().duration(motion(1400)).ease(d3.easeCubicOut).attr("stroke-dashoffset", 0);
    pts.transition().delay(motion(1200)).attr("opacity", 1);
  });
}
