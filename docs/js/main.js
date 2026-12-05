// Draw every chart once the page has loaded.
const charts = [
  ["#chart-years", drawYears],
  ["#chart-race", drawRace],
  ["#chart-genres", drawGenres],
  ["#chart-price", drawPrice],
  ["#chart-tags", drawTags],
  ["#chart-upset", drawUpset],
  ["#chart-ai", drawAi],
  ["#chart-funnel", drawFunnel],
  ["#chart-card", drawCard],
];
charts.forEach(([sel, draw]) => {
  try {
    draw(sel);
  } catch (err) {
    console.error(`Could not draw ${sel}`, err);
  }
});

if (window.fitSlides) window.fitSlides();
