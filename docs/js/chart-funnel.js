// Sketch 11: animated funnel drawn as an arcade machine. Each block stands for a
// fixed number of games. The filters run in order (genre, price, tag, AI), one
// level each. Blocks that don't match fall away, and the rest drop down to the
// next level. The games that are left then zoom in to a finer block size and
// run into a bar chart of their reviews on the right.
function drawFunnel(sel) {
  const root = document.querySelector(sel);
  const W = 1220, H = 560;
  const UNIT = 500;
  const steps = ["all", "genre", "price", "tag", "ai"];
  const names = { all: "All games", genre: "Genre", price: "Price", tag: "Tag", ai: "AI disclosure" };
  const blk = 9, gap = 2, cols = 32;

  // Machine layout
  const cab = { x: 16, w: 560 };
  const scr = { x: 44, y: 78, w: 504, h: 372 };
  const rowH = 72, levelTop = (r) => scr.y + 10 + r * rowH, platY = (r) => levelTop(r) + 62;
  const blocksX = 180;
  const chartX0 = 630, chartX1 = W - 10, baseY = scr.y + scr.h - 22;
  const SCREEN = "#0d1630", BLOCK = "#6aa1e5", DROP = COLORS.orange;

  GAMES.fillSelects(root, { genre: "Action", price: "$10–29.99", tag: "Co-op", ai: "No" });
  const svg = makeSvg(sel + " .chart", W, H);
  svg.attr("aria-label", "Arcade machine with five levels. Blocks of games fall away at each filter, the rest drop to the next level, and the games that are left are sorted by how many reviews they got.");

  // ---- The machine ----
  const m = svg.append("g").attr("class", "machine");
  m.append("path").attr("fill", "#1b2a4a").attr("stroke", COLORS.ink).attr("stroke-width", 3)
    .attr("d", `M${cab.x + 8},8 H${cab.x + cab.w - 8} Q${cab.x + cab.w},8 ${cab.x + cab.w},16 V${H - 8} H${cab.x} V16 Q${cab.x},8 ${cab.x + 8},8 Z`);
  // Marquee
  m.append("rect").attr("x", cab.x + 14).attr("y", 18).attr("width", cab.w - 28).attr("height", 46).attr("rx", 6)
    .attr("fill", COLORS.orange).attr("stroke", COLORS.ink).attr("stroke-width", 3);
  m.append("text").attr("class", "pixel-text").attr("x", cab.x + cab.w / 2).attr("y", 50).attr("text-anchor", "middle")
    .attr("fill", "#fff").style("font-size", "17px").text("FILTER RUN");
  d3.range(8).forEach((i) => m.append("circle").attr("cx", cab.x + 34 + i * ((cab.w - 68) / 7)).attr("cy", 26).attr("r", 2.5).attr("fill", "#ffe7a3"));
  // Screen
  m.append("rect").attr("x", scr.x - 8).attr("y", scr.y - 8).attr("width", scr.w + 16).attr("height", scr.h + 16).attr("rx", 14).attr("fill", "#000");
  m.append("rect").attr("x", scr.x).attr("y", scr.y).attr("width", scr.w).attr("height", scr.h).attr("rx", 8).attr("fill", SCREEN);
  // Faint scan lines
  m.append("g").attr("opacity", 0.12).selectAll("line").data(d3.range(scr.y + 3, scr.y + scr.h, 4)).join("line")
    .attr("x1", scr.x).attr("x2", scr.x + scr.w).attr("y1", (y) => y).attr("y2", (y) => y).attr("stroke", "#9ec2ef");
  // Control panel
  const cp = scr.y + scr.h + 16;
  m.append("path").attr("fill", "#2a3f6b").attr("stroke", COLORS.ink).attr("stroke-width", 3)
    .attr("d", `M${cab.x + 6},${cp} H${cab.x + cab.w - 6} L${cab.x + cab.w - 20},${cp + 52} H${cab.x + 20} Z`);
  m.append("rect").attr("x", cab.x + 70).attr("y", cp + 14).attr("width", 6).attr("height", 22).attr("fill", "#111");
  m.append("circle").attr("cx", cab.x + 73).attr("cy", cp + 14).attr("r", 10).attr("fill", "#e0412f").attr("stroke", COLORS.ink).attr("stroke-width", 2);
  m.append("circle").attr("cx", cab.x + 150).attr("cy", cp + 28).attr("r", 10).attr("fill", COLORS.blue).attr("stroke", COLORS.ink).attr("stroke-width", 2);
  const startKnob = m.append("g").attr("class", "start-knob").style("cursor", "pointer")
    .attr("role", "button").attr("tabindex", 0).attr("aria-label", "Start");
  startKnob.append("circle").attr("cx", cab.x + 185).attr("cy", cp + 28).attr("r", 10).attr("fill", COLORS.orange).attr("stroke", COLORS.ink).attr("stroke-width", 2);
  m.append("text").attr("class", "pixel-text").attr("x", cab.x + 185).attr("y", cp + 50).attr("text-anchor", "middle").attr("fill", "#ffe7a3").style("font-size", "7px").text("START");
  m.append("rect").attr("x", cab.x + cab.w - 150).attr("y", cp + 16).attr("width", 70).attr("height", 22).attr("rx", 4).attr("fill", "#111").attr("stroke", "#556").attr("stroke-width", 2);
  m.append("rect").attr("x", cab.x + cab.w - 118).attr("y", cp + 20).attr("width", 6).attr("height", 14).attr("fill", "#e0412f");
  m.append("text").attr("class", "pixel-text").attr("x", cab.x + cab.w - 115).attr("y", cp + 50).attr("text-anchor", "middle").attr("fill", "#ffe7a3").style("font-size", "7px").text("INSERT COIN");

  const pressStart = svg.append("text").attr("class", "pixel-text press-start").attr("x", blocksX + (cols * (blk + gap)) / 2)
    .attr("y", (platY(1) + platY(2)) / 2 + 8).attr("text-anchor", "middle").attr("fill", "#ffe7a3").style("font-size", "18px")
    .text("PRESS START");
  const keyText = svg.append("text").attr("class", "label").style("font-size", "16px").style("font-weight", 600).attr("x", chartX0).attr("y", 34);
  const levelsG = svg.append("g");
  const ghostG = svg.append("g");
  const blocksG = svg.append("g");
  const fxG = svg.append("g");
  const chartG = svg.append("g");
  const playBtn = root.querySelector('[data-action="play"]');

  // Where block j sits on level r: rows stack up from the platform.
  const slot = (r, j) => ({
    x: blocksX + (j % cols) * (blk + gap),
    y: platY(r) - blk - 2 - Math.floor(j / cols) * (blk + gap),
  });

  function compute() {
    const f = GAMES.readSelects(root);
    let idx = d3.range(GAMES.n);
    const rows = [{ key: "all", value: "Jan 2024 to Nov 2026", idx }];
    for (const kind of steps.slice(1)) {
      const t = GAMES.test(kind, f[kind]);
      if (t) idx = idx.filter(t);
      rows.push({ key: kind, value: f[kind] === "Any" ? "Any (no filter)" : f[kind], idx });
    }
    return rows;
  }

  function drawLevels(rows) {
    levelsG.selectAll("*").remove();
    rows.forEach((r, i) => {
      const g = levelsG.append("g");
      g.append("text").attr("class", "pixel-text").attr("x", scr.x + 12).attr("y", levelTop(i) + 18)
        .attr("fill", "#ffe7a3").style("font-size", "9px").text(`LV ${i + 1}`);
      g.append("text").attr("x", scr.x + 12).attr("y", levelTop(i) + 34).attr("fill", "#fff")
        .style("font-size", "12px").style("font-weight", 700).text(names[r.key]);
      g.append("text").attr("x", scr.x + 12).attr("y", levelTop(i) + 49).attr("fill", "#9ec2ef")
        .style("font-size", "11px").text(r.value);
      g.append("text").attr("class", "count").attr("x", scr.x + 12).attr("y", levelTop(i) + 64).attr("fill", "#fff")
        .style("font-size", "11px").style("font-weight", 700).text(i === 0 ? `${fmt.int(r.idx.length)} games` : "? games");
      // Platform with little pixel ends
      g.append("rect").attr("x", blocksX - 6).attr("y", platY(i)).attr("width", cols * (blk + gap) + 10).attr("height", 4)
        .attr("fill", i === rows.length - 1 ? COLORS.orange : "#3a7fd6");
      [blocksX - 10, blocksX + cols * (blk + gap) + 4].forEach((x) =>
        g.append("rect").attr("x", x).attr("y", platY(i) - 2).attr("width", 6).attr("height", 8).attr("fill", "#9ec2ef"));
    });
  }

  function reset() {
    pressStart.attr("display", null);
    blocksG.selectAll("*").interrupt().remove();
    ghostG.selectAll("*").remove();
    fxG.selectAll("*").interrupt().remove();
    chartG.selectAll("*").remove();
    const rows = compute();
    drawLevels(rows);
    keyText.text(`1 block = ${UNIT} games`);
    const n0 = Math.ceil(rows[0].idx.length / UNIT);
    blocksG.selectAll("rect").data(d3.range(n0)).join("rect")
      .attr("width", blk).attr("height", blk).attr("rx", 1.5).attr("fill", BLOCK)
      .attr("x", (j) => slot(0, j).x).attr("y", (j) => slot(0, j).y);
    return rows;
  }

  const wait = (ms) => new Promise((res) => setTimeout(res, ms));
  let playing = false;

  async function play() {
    if (playing) return;
    playing = true;
    playBtn.disabled = true;
    const rows = reset();
    pressStart.attr("display", "none");
    await wait(motion(400));
    let blocks = blocksG.selectAll("rect");
    for (let r = 1; r < rows.length; r++) {
      const keep = rows[r].idx.length === 0 ? 0 : Math.ceil(rows[r].idx.length / UNIT);
      const lost = rows[r - 1].idx.length - rows[r].idx.length;
      // A dim trace stays on the level so you can still see how full it was.
      blocks.each(function (j) {
        const s = slot(r - 1, j);
        ghostG.append("rect").attr("x", s.x).attr("y", s.y).attr("width", blk).attr("height", blk).attr("rx", 1.5)
          .attr("fill", BLOCK).attr("opacity", 0.16);
      });
      const drop = blocks.filter((j) => j >= keep);
      const stay = blocks.filter((j) => j < keep);
      // Blocks that don't match flash orange and fall off the screen.
      drop.attr("fill", DROP).transition().delay((j) => motion(150 + (j % cols) * 5)).duration(motion(650)).ease(d3.easeQuadIn)
        .attr("y", scr.y + scr.h - blk).attr("opacity", 0).remove();
      if (lost > 0) {
        fxG.append("text").attr("class", "pixel-text").attr("x", scr.x + scr.w - 12).attr("y", platY(r - 1) - 22)
          .attr("text-anchor", "end").attr("fill", DROP).style("font-size", "10px").text(`-${fmt.int(lost)}`)
          .transition().duration(motion(1200)).attr("y", platY(r - 1) - 46).attr("opacity", 0).remove();
      }
      // The rest drop to the next level and bounce as they land.
      stay.transition().delay((j) => motion(350 + (j % cols) * 8)).duration(motion(750)).ease(d3.easeBounceOut)
        .attr("x", (j) => slot(r, j).x).attr("y", (j) => slot(r, j).y);
      levelsG.selectAll(".count").filter((d, i) => i === r).transition().delay(motion(900))
        .text(`${fmt.int(rows[r].idx.length)} games`);
      await wait(motion(1350));
      blocks = stay;
    }

    // Zoom in on the games that are left.
    const finalIdx = rows.at(-1).idx;
    if (finalIdx.length === 0) {
      chartG.append("text").attr("class", "label").attr("x", chartX0).attr("y", scr.y + 120).text("No games match this combination.");
      playing = false; playBtn.disabled = false;
      return;
    }
    const unit2 = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].find((u) => finalIdx.length / u <= 100);
    const counts = GAMES.binCounts(finalIdx);
    const blocksPerBin = counts.map((c) => (c === 0 ? 0 : Math.max(1, Math.round(c / unit2))));
    keyText.text(`Zoomed in on the last level: 1 block = ${unit2} game${unit2 > 1 ? "s" : ""}`);

    const x = d3.scaleBand().domain(GAMES.binLabels).range([chartX0, chartX1]).padding(0.12);
    // Pick the biggest block size that still fits the tallest column.
    const avail = baseY - (scr.y + 40);
    const maxBlocks = d3.max(blocksPerBin);
    let fb = 8, fg = 2, per = 1;
    for (let size = 26; size >= 8; size--) {
      const g = size > 14 ? 3 : 2;
      const p = Math.max(1, Math.floor((x.bandwidth() + g) / (size + g)));
      if (Math.ceil(maxBlocks / p) * (size + g) <= avail) { fb = size; fg = g; per = p; break; }
    }
    const fstep = fb + fg;
    const colW = per * fstep - fg;
    chartG.append("text").attr("class", "label").style("font-weight", 700).style("font-size", "16px").attr("x", chartX0).attr("y", scr.y + 8)
      .text(`Where these ${fmt.int(finalIdx.length)} games ended up`);
    chartG.append("line").attr("x1", chartX0).attr("x2", chartX1).attr("y1", baseY + fb + 4).attr("y2", baseY + fb + 4).attr("stroke", COLORS.ink).attr("stroke-width", 2);
    chartG.append("g").selectAll("text").data(GAMES.binLabels).join("text").attr("class", "label")
      .style("font-size", "14px").style("font-weight", 600)
      .attr("text-anchor", "middle").attr("x", (b) => x(b) + x.bandwidth() / 2).attr("y", baseY + fb + 24).text((b) => b);
    chartG.append("text").attr("class", "label-muted").style("font-size", "13px").attr("text-anchor", "middle")
      .attr("x", (chartX0 + chartX1) / 2).attr("y", baseY + fb + 46).text("Number of reviews");

    const start = slot(rows.length - 1, 0);
    blocks.each(function (j) {
      const s = slot(rows.length - 1, j);
      ghostG.append("rect").attr("x", s.x).attr("y", s.y).attr("width", blk).attr("height", blk).attr("rx", 1.5)
        .attr("fill", BLOCK).attr("opacity", 0.16);
    });
    blocks.transition().duration(motion(300)).attr("opacity", 0).remove();
    const fine = blocksPerBin.flatMap((k, b) => d3.range(k).map((s) => ({ b, s })));
    const fx = (d) => x(GAMES.binLabels[d.b]) + (x.bandwidth() - colW) / 2 + (d.s % per) * fstep;
    const fy = (d) => baseY + blk - fb - Math.floor(d.s / per) * fstep;
    blocksG.selectAll("rect.fine").data(fine).join("rect").attr("class", "fine")
      .attr("width", blk).attr("height", blk).attr("rx", 2).attr("fill", (d) => COLORS.reviewRamp[d.b])
      .attr("stroke", COLORS.ink).attr("stroke-width", 0.6)
      .attr("x", start.x).attr("y", start.y).attr("opacity", 0)
      .transition().delay((d, i) => motion(300 + i * 12)).duration(motion(900)).ease(d3.easeCubicInOut)
      .attr("opacity", 1).attr("x", fx).attr("y", fy).attr("width", fb).attr("height", fb).attr("rx", Math.max(2, fb / 6));

    await wait(motion(300 + fine.length * 12 + 900));
    chartG.append("g").selectAll("text").data(counts).join("text").attr("class", "value-label").attr("text-anchor", "middle")
      .attr("x", (c, b) => x(GAMES.binLabels[b]) + x.bandwidth() / 2)
      .attr("y", (c, b) => baseY + blk - fb - (Math.ceil(blocksPerBin[b] / per) - 1) * fstep - 8)
      .style("font-size", "15px")
      .text((c) => fmt.pct((c / finalIdx.length) * 100))
      .attr("opacity", 0).transition().duration(motion(300)).attr("opacity", 1);
    playing = false;
    playBtn.disabled = false;
  }

  playBtn.addEventListener("click", play);
  startKnob.on("click", play).on("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); play(); } });
  root.querySelectorAll("select").forEach((s) => s.addEventListener("change", () => { if (!playing) reset(); }));
  reset();
}
