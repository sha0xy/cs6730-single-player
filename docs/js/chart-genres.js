// Sketch 4: genre crowding (games per genre) vs attention per game (median reviews).
// The x axis uses a square-root scale: Indie has ~80,000 games while most genres
// have a few hundred, so a plain linear axis would squash them against the left edge.
function drawGenres(sel) {
  // Steam also files software (like Utilities or Video Production) under genres.
  // Those are not games, so they are left out here.
  const software = new Set(["Audio Production", "Design & Illustration", "Animation & Modeling", "Video Production",
    "Software Training", "Game Development", "Utilities", "Education", "Photo Editing", "Web Publishing", "Accounting"]);
  const data = window.STEAM_DATA.genres.genres.filter((d) => !software.has(d.genre));
  const W = 1000, H = 520, m = { top: 24, right: 40, bottom: 56, left: 64 };
  const svg = makeSvg(sel + " .chart", W, H);
  svg.attr("aria-label", "Scatterplot of genres by number of games and median reviews per game");

  const x = d3.scaleSqrt().domain([0, d3.max(data, (d) => d.games) * 1.05]).range([m.left, W - m.right]);
  const y = d3.scaleLinear().domain([0, d3.max(data, (d) => d.median) * 1.15]).nice().range([H - m.bottom, m.top]);
  const xMid = d3.median(data, (d) => d.games), yMid = d3.median(data, (d) => d.median);

  const xTicks = [0, 1000, 5000, 10000, 20000, 40000, 80000];
  svg.append("g").attr("class", "grid").attr("transform", `translate(${m.left},0)`)
    .call(d3.axisLeft(y).ticks(6).tickSize(-(W - m.left - m.right)).tickFormat(""));
  svg.append("g").attr("class", "axis").attr("transform", `translate(0,${H - m.bottom})`)
    .call(d3.axisBottom(x).tickValues(xTicks).tickFormat(d3.format(",")).tickSizeOuter(0));
  svg.append("g").attr("class", "axis").attr("transform", `translate(${m.left},0)`).call(d3.axisLeft(y).ticks(6));
  svg.append("text").attr("class", "axis-title").attr("x", (m.left + W - m.right) / 2).attr("y", H - 12)
    .attr("text-anchor", "middle").text("Number of games with this genre (square-root scale) → more crowded");
  svg.append("text").attr("class", "axis-title").attr("transform", "rotate(-90)")
    .attr("x", -(H - m.bottom + m.top) / 2).attr("y", 18).attr("text-anchor", "middle").text("Median reviews per game → more attention");

  // Median guides split the plot into four areas.
  const guides = svg.append("g").attr("stroke", "#bbb").attr("stroke-dasharray", "4 4");
  guides.append("line").attr("x1", x(xMid)).attr("x2", x(xMid)).attr("y1", m.top).attr("y2", H - m.bottom);
  guides.append("line").attr("x1", m.left).attr("x2", W - m.right).attr("y1", y(yMid)).attr("y2", y(yMid));
  const corner = svg.append("g").attr("class", "label-muted").style("font-style", "italic");
  corner.append("text").attr("x", m.left + 8).attr("y", m.top + 14).text("Niche, lots of attention");
  corner.append("text").attr("x", W - m.right - 8).attr("y", m.top + 14).attr("text-anchor", "end").text("Crowded, lots of attention");
  corner.append("text").attr("x", m.left + 8).attr("y", H - m.bottom - 10).text("Niche, little attention");
  corner.append("text").attr("x", W - m.right - 8).attr("y", H - m.bottom - 10).attr("text-anchor", "end").text("Crowded, little attention");

  // Highlight the key findings, added after user testing: the most crowded genre,
  // the genre with the most attention per game, and the most overlooked crowded genre.
  const crowded = d3.greatest(data, (d) => d.games);
  const attention = d3.greatest(data, (d) => d.median);
  const overlooked = d3.least(data.filter((d) => d.games >= xMid), (d) => d.median);
  const callout = new Map([[crowded, "Most crowded"], [attention, "Most attention per game"], [overlooked, "Most overlooked"]]);

  const dots = svg.append("g").selectAll("circle").data(data).join("circle")
    .attr("cx", (d) => x(d.games)).attr("cy", (d) => y(d.median)).attr("r", 0)
    .attr("fill", (d) => (callout.has(d) ? COLORS.orange : COLORS.blue)).attr("stroke", "#fff").attr("stroke-width", 2);
  withTooltip(dots, (d) => `<strong>${d.genre}</strong>${fmt.int(d.games)} games<br>Median ${fmt.num(d.median)} reviews per game`);

  // Highlighted genres put their name and tag beside the dot, with a clear gap.
  // Genres near the right edge put them on the left side.
  const side = (d) => (x(d.games) > W - m.right - 260 ? -1 : 1);
  // Labels, nudged to avoid the tightest overlaps.
  const nudge = { Indie: [-12, -10, "end"], RPG: [-8, -9, "end"], Strategy: [8, 14, "start"], Action: [-8, 14, "end"], Adventure: [8, -9, "start"] };
  svg.append("g").selectAll("text").data(data).join("text").attr("class", "label")
    .attr("x", (d) => (callout.has(d) ? x(d.games) + side(d) * 18 : x(d.games) + (nudge[d.genre]?.[0] ?? 8)))
    .attr("y", (d) => (callout.has(d) ? y(d.median) - 4 : y(d.median) + (nudge[d.genre]?.[1] ?? -8)))
    .attr("text-anchor", (d) => (callout.has(d) ? (side(d) < 0 ? "end" : "start") : nudge[d.genre]?.[2] ?? "start"))
    .style("font-weight", (d) => (callout.has(d) ? 700 : null))
    .text((d) => d.genre);
  // Callout tags under the highlighted genres
  svg.append("g").selectAll("text").data([...callout.keys()]).join("text").attr("class", "pixel-text")
    .attr("x", (d) => x(d.games) + side(d) * 18)
    .attr("y", (d) => y(d.median) + 14)
    .attr("text-anchor", (d) => (side(d) < 0 ? "end" : "start"))
    .attr("fill", COLORS.orange).style("font-size", "10px")
    .text((d) => callout.get(d));

  onFirstView(document.querySelector(sel), () => {
    dots.transition().duration(motion(600)).delay((d, i) => motion(i * 30)).attr("r", (d) => (callout.has(d) ? 9 : 7));
  });
}
