// Sketch 11: animated funnel. Each block stands for a fixed number of games.
// The filters run in order (genre, price, tag, AI). Blocks that don't match
// drop out. The games that are left zoom in to a finer block size and run
// into a bar chart of their reviews on the right.
function drawFunnel(sel) {
  const root = document.querySelector(sel);
  const W = 1000, H = 470;
  const UNIT = 500;
  const steps = ["all", "genre", "price", "tag", "ai"];
  const rowH = 78, top = 56, labelW = 150;
  const blk = 9, gap = 2, cols = 32;
  const blocksX = labelW + 10;
  const chartX0 = 600, chartX1 = W - 20, baseY = top + rowH * 5 - 24;

  GAMES.fillSelects(root, { genre: "Action", price: "$10–29.99", tag: "Co-op", ai: "No" });
  const svg = makeSvg(sel + " .chart", W, H);
  svg.attr("aria-label", "Animated funnel. Blocks of games drop out after each filter, and the games that are left are sorted by how many reviews they got.");

  const keyText = svg.append("text").attr("class", "label-muted").attr("x", blocksX).attr("y", 20);
  const rowsG = svg.append("g");
  const ghostG = svg.append("g");
  const blocksG = svg.append("g");
  const chartG = svg.append("g");
  const playBtn = root.querySelector('[data-action="play"]');

  // Where block j sits in row r.
  const slot = (r, j) => ({
    x: blocksX + (j % cols) * (blk + gap),
    y: top + r * rowH + Math.floor(j / cols) * (blk + gap),
  });

  function compute() {
    const f = GAMES.readSelects(root);
    let idx = d3.range(GAMES.n);
    const rows = [{ key: "all", label: "All games", value: "", idx }];
    for (const kind of steps.slice(1)) {
      const t = GAMES.test(kind, f[kind]);
      if (t) idx = idx.filter(t);
      const nice = { genre: "Genre", price: "Price", tag: "Tag", ai: "AI disclosure" }[kind];
      rows.push({ key: kind, label: nice, value: f[kind], idx });
    }
    return rows;
  }

  function drawRows(rows) {
    rowsG.selectAll("*").remove();
    rows.forEach((r, i) => {
      const g = rowsG.append("g").attr("transform", `translate(0,${top + i * rowH})`);
      g.append("text").attr("class", "label").style("font-weight", 600).attr("x", 0).attr("y", 10).text(r.label);
      g.append("text").attr("class", "label-muted").attr("x", 0).attr("y", 28)
        .text(i === 0 ? "Jan 2024 to Nov 2026" : r.value === "Any" ? "Any (no filter)" : r.value);
      g.append("text").attr("class", "value-label count").attr("x", 0).attr("y", 46).attr("opacity", i === 0 ? 1 : 0)
        .text(`${fmt.int(r.idx.length)} games`);
    });
  }

  function reset() {
    blocksG.selectAll("*").interrupt().remove();
    ghostG.selectAll("*").remove();
    chartG.selectAll("*").remove();
    const rows = compute();
    drawRows(rows);
    keyText.text(`1 block = ${UNIT} games`);
    const n0 = Math.ceil(rows[0].idx.length / UNIT);
    blocksG.selectAll("rect").data(d3.range(n0)).join("rect")
      .attr("width", blk).attr("height", blk).attr("rx", 2).attr("fill", COLORS.blue)
      .attr("x", (j) => slot(0, j).x).attr("y", (j) => slot(0, j).y);
    return rows;
  }

  const wait = (ms) => new Promise((res) => setTimeout(res, ms));

  async function play() {
    playBtn.disabled = true;
    const rows = reset();
    await wait(motion(300));
    let blocks = blocksG.selectAll("rect");
    for (let r = 1; r < rows.length; r++) {
      const keep = rows[r].idx.length === 0 ? 0 : Math.ceil(rows[r].idx.length / UNIT);
      // Leave a light ghost so each row still shows how many games it had.
      blocks.each(function (j) {
        const s = slot(r - 1, j);
        ghostG.append("rect").attr("x", s.x).attr("y", s.y).attr("width", blk).attr("height", blk).attr("rx", 2)
          .attr("fill", COLORS.blue).attr("opacity", 0.18);
      });
      const drop = blocks.filter((j) => j >= keep);
      const stay = blocks.filter((j) => j < keep);
      drop.transition().duration(motion(500)).delay((j) => motion((j % cols) * 6))
        .attr("y", function () { return +this.getAttribute("y") + 30; }).attr("fill", COLORS.gray).attr("opacity", 0).remove();
      stay.transition().delay(motion(300)).duration(motion(600))
        .attr("x", (j) => slot(r, j).x).attr("y", (j) => slot(r, j).y);
      rowsG.selectAll(".count").filter((d, i) => i === r).transition().delay(motion(600)).attr("opacity", 1);
      await wait(motion(1100));
      blocks = stay;
    }

    // Zoom in on the games that are left.
    const finalIdx = rows.at(-1).idx;
    if (finalIdx.length === 0) {
      chartG.append("text").attr("class", "label").attr("x", chartX0).attr("y", top + 120)
        .text("No games match this combination.");
      playBtn.disabled = false;
      return;
    }
    const unit2 = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].find((u) => finalIdx.length / u <= 100);
    const counts = GAMES.binCounts(finalIdx);
    const blocksPerBin = counts.map((c) => (c === 0 ? 0 : Math.max(1, Math.round(c / unit2))));
    keyText.text(`1 block = ${UNIT} games. Zoomed in on the last group: 1 block = ${unit2} game${unit2 > 1 ? "s" : ""}`);

    // Chart frame on the right.
    const x = d3.scaleBand().domain(GAMES.binLabels).range([chartX0, chartX1]).padding(0.18);
    const per = Math.max(1, Math.floor((x.bandwidth() + gap) / (blk + gap)));
    chartG.append("text").attr("class", "label").style("font-weight", 600).attr("x", chartX0).attr("y", top + 10)
      .text(`Where these ${fmt.int(finalIdx.length)} games ended up`);
    chartG.append("line").attr("x1", chartX0).attr("x2", chartX1).attr("y1", baseY + blk + 3).attr("y2", baseY + blk + 3).attr("stroke", COLORS.ink2);
    chartG.append("g").selectAll("text").data(GAMES.binLabels).join("text").attr("class", "label-muted")
      .attr("text-anchor", "middle").attr("x", (b) => x(b) + x.bandwidth() / 2).attr("y", baseY + blk + 20).text((b) => b);
    chartG.append("text").attr("class", "label-muted").attr("text-anchor", "middle")
      .attr("x", (chartX0 + chartX1) / 2).attr("y", baseY + blk + 40).text("Number of reviews");

    // Explode the remaining block(s) into finer blocks, then fly them into bins.
    const start = slot(rows.length - 1, 0);
    blocks.each(function (j) {
      const s = slot(rows.length - 1, j);
      ghostG.append("rect").attr("x", s.x).attr("y", s.y).attr("width", blk).attr("height", blk).attr("rx", 2)
        .attr("fill", COLORS.blue).attr("opacity", 0.18);
    });
    blocks.transition().duration(motion(300)).attr("opacity", 0).remove();
    const fine = blocksPerBin.flatMap((k, b) => d3.range(k).map((s) => ({ b, s })));
    const fx = (d) => x(GAMES.binLabels[d.b]) + (d.s % per) * (blk + gap);
    const fy = (d) => baseY - Math.floor(d.s / per) * (blk + gap);
    blocksG.selectAll("rect.fine").data(fine).join("rect").attr("class", "fine")
      .attr("width", blk).attr("height", blk).attr("rx", 2).attr("fill", (d) => COLORS.reviewRamp[d.b])
      .attr("x", start.x).attr("y", start.y).attr("opacity", 0)
      .transition().delay((d, i) => motion(300 + i * 12)).duration(motion(900)).ease(d3.easeCubicInOut)
      .attr("opacity", 1).attr("x", fx).attr("y", fy);

    const totalMs = motion(300 + fine.length * 12 + 900);
    await wait(totalMs);
    chartG.append("g").selectAll("text").data(counts).join("text").attr("class", "value-label").attr("text-anchor", "middle")
      .attr("x", (c, b) => x(GAMES.binLabels[b]) + x.bandwidth() / 2)
      .attr("y", (c, b) => baseY - Math.ceil(blocksPerBin[b] / per) * (blk + gap) - 6)
      .text((c) => (c ? `${fmt.pct((c / finalIdx.length) * 100)}` : "0%"))
      .attr("opacity", 0).transition().duration(motion(300)).attr("opacity", 1);
    playBtn.disabled = false;
  }

  playBtn.addEventListener("click", play);
  root.querySelectorAll("select").forEach((s) => s.addEventListener("change", reset));
  reset();
  onFirstView(root, () => { if (!prefersReducedMotion) play(); }, 0.5);
}
