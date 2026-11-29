// Sketch 7: packed bubbles for the 30 tags that stand out most in the top 1% of games.
// Bubble area and the number show the share of top 1% games that have the tag.
function drawTags(sel) {
  const d = window.STEAM_DATA.tags;
  const W = 1000, H = 560;
  const svg = makeSvg(sel + " .chart", W, H);
  svg.attr("aria-label", `Packed bubble chart of standout tags, sized by the share of top 1% games with each tag. Largest: ${[...d.tags].sort((a, b) => b.pct_top - a.pct_top).slice(0, 4).map((t) => t.tag).join(", ")}.`);

  // Sort biggest first, so the largest bubbles sit in the middle of the pack.
  const root = d3.hierarchy({ children: d.tags }).sum((t) => t.pct_top).sort((a, b) => b.value - a.value);
  d3.pack().size([W, H]).padding(4)(root);
  const color = d3.scaleLinear().domain(d3.extent(d.tags, (t) => t.pct_top)).range(["#9ec2ef", "#1b56a6"]);

  const nodes = svg.append("g").selectAll("g").data(root.leaves()).join("g")
    .attr("transform", (n) => `translate(${n.x},${n.y})`);
  const circles = nodes.append("circle").attr("r", 0).attr("fill", (n) => color(n.data.pct_top)).attr("stroke", "#fff").attr("stroke-width", 1.5);
  // Fit the name inside the bubble, on two lines if that reads better.
  // Skip it when it would be too small to read; the tooltip still has it.
  const layout = (n) => {
    const name = n.data.tag, words = name.split(" ");
    let lines = [name];
    if (words.length > 1) {
      let best = null;
      for (let k = 1; k < words.length; k++) {
        const two = [words.slice(0, k).join(" "), words.slice(k).join(" ")];
        const w = Math.max(...two.map((l) => l.length));
        if (!best || w < best.w) best = { two, w };
      }
      if (best.w < name.length * 0.8) lines = best.two;
    }
    const longest = Math.max(...lines.map((l) => l.length));
    const size = Math.min(15, (n.r * 1.6) / (longest * 0.56), n.r / (lines.length + 1.2));
    return { lines, size };
  };
  const fits = nodes.filter((n) => layout(n).size >= 8.5);
  fits.each(function (n) {
    const { lines, size } = layout(n);
    const g = d3.select(this);
    const startY = -((lines.length - 1) * size * 1.1) / 2 - size * 0.45;
    lines.forEach((l, i) => g.append("text").attr("text-anchor", "middle").attr("fill", "#fff")
      .style("font-size", `${size}px`).style("font-weight", 600).attr("y", startY + i * size * 1.1).attr("dy", "0.35em").text(l));
    const pSize = Math.min(14, Math.max(9, n.r / 4.2));
    g.append("text").attr("text-anchor", "middle").attr("fill", "#fff").style("font-weight", 700)
      .style("font-size", `${pSize}px`)
      .attr("y", startY + lines.length * size * 1.1 + 3).attr("dy", "0.35em").text(fmt.pct(n.data.pct_top));
  });
  withTooltip(nodes, (n) => `<strong>${n.data.tag}</strong>${fmt.pct1(n.data.pct_top)} of top 1% games have it<br>${fmt.pct1(n.data.pct_all)} of all games have it<br>${fmt.int(n.data.games)} games have this tag`);

  onFirstView(document.querySelector(sel), () => {
    circles.transition().duration(motion(700)).delay((n, i) => motion(i * 25)).attr("r", (n) => n.r);
  });
}
