"""Pre-aggregate the clean datasets into small JSON files for the website.

Usage: python3 scripts/build_web_data.py
Reads  data/clean/steam_games_clean.csv and data/clean/steam_ai_clean.csv
Writes docs/data/*.json

Attention is measured by total reviews. Comparisons on the main dataset use
games released 2014 to 2025, so older games with years of reviews do not skew
them (2026 is a partial year).
"""
import json
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "docs" / "data"
OUT.mkdir(parents=True, exist_ok=True)

SUFFIXES = {"inc", "inc.", "ltd", "ltd.", "llc", "llc.", "co.", "co", "corp",
            "corp.", "s.a.", "s.l.", "gmbh", "pty", "pty.", "plc", "l.l.c."}

REVIEW_BINS = [  # label, low, high (inclusive)
    ("0", 0, 0), ("1–10", 1, 10), ("11–100", 11, 100),
    ("101–1,000", 101, 1000), ("1,000+", 1001, 10**12),
]
PRICE_BINS = [  # label, low, high (inclusive); matches sketch 6
    ("Free", 0, 0), ("$0.01–9.99", 0.01, 9.99), ("$10–29.99", 10, 29.99),
    ("$30–59.99", 30, 59.99), ("$60+", 60, 10**9),
]
GENRES = ["Action", "Adventure", "Casual", "Indie", "RPG", "Simulation",
          "Strategy", "Sports", "Racing", "Massively Multiplayer"]


def split_names(s):
    out = []
    for part in str(s).split(","):
        part = part.strip()
        if not part:
            continue
        if out and part.casefold() in SUFFIXES:
            out[-1] = f"{out[-1]}, {part}"
        else:
            out.append(part)
    return out


def explode(df, col):
    out = df.assign(**{col: df[col].fillna("").map(split_names)}).explode(col)
    return out[out[col].notna() & (out[col] != "")]


def review_bin(n):
    for i, (_, lo, hi) in enumerate(REVIEW_BINS):
        if lo <= n <= hi:
            return i
    return len(REVIEW_BINS) - 1


def price_bin(p):
    if pd.isna(p):
        return -1
    for i, (_, lo, hi) in enumerate(PRICE_BINS):
        if lo <= p <= hi:
            return i
    return -1


def largest_remainder(shares, total):
    raw = np.array(shares) * total
    base = np.floor(raw).astype(int)
    for i in np.argsort(-(raw - base))[: total - base.sum()]:
        base[i] += 1
    return base.tolist()


def write(name, obj):
    path = OUT / name
    path.write_text(json.dumps(obj, separators=(",", ":"), ensure_ascii=False))
    print(f"wrote {name} ({path.stat().st_size / 1024:.0f} KB)")


games = pd.read_csv(ROOT / "data/clean/steam_games_clean.csv", low_memory=False)
ai = pd.read_csv(ROOT / "data/clean/steam_ai_clean.csv", low_memory=False,
                 parse_dates=["release_date"])
coh = games[(games.release_year >= 2014) & (games.release_year <= 2025)]

# Sketch 1: games released per year
yr = games[games.release_year >= 2006].groupby("release_year").size()
write("years.json", {
    "years": [{"year": int(y), "games": int(n), "partial": bool(y == 2026)} for y, n in yr.items()],
})

# Sketch 3: in every 100 games, how many reach each review range
bins = coh.total_reviews.map(review_bin)
shares = [float((bins == i).mean()) for i in range(len(REVIEW_BINS))]
top1 = coh.total_reviews.sort_values(ascending=False)
write("race.json", {
    "bins": [b[0] for b in REVIEW_BINS],
    "shares": shares,
    "per100": largest_remainder(shares, 100),
    "games": int(len(coh)),
    "top1_share": float(top1.iloc[: int(len(top1) * 0.01)].sum() / top1.sum()),
})

# Sketch 4: genre crowding vs attention per game
gs = (explode(coh, "genres").groupby("genres")
      .agg(games=("app_id", "size"), median=("total_reviews", "median"),
           mean=("total_reviews", "mean"))
      .reset_index())
gs = gs[gs.games >= 200].sort_values("games", ascending=False)
write("genres.json", {"genres": [
    {"genre": r.genres, "games": int(r.games), "median": float(r.median), "mean": round(float(r.mean), 1)}
    for r in gs.itertuples()]})

# Sketch 6: reviews by price range, median with percentiles
pb = coh.price.map(price_bin)
rows = []
for i, (label, _, _) in enumerate(PRICE_BINS):
    r = coh.total_reviews[pb == i]
    q = r.quantile([0.1, 0.25, 0.5, 0.75, 0.9])
    rows.append({"band": label, "games": int(len(r)), "p10": float(q[0.1]), "p25": float(q[0.25]),
                 "median": float(q[0.5]), "p75": float(q[0.75]), "p90": float(q[0.9]),
                 "zero_share": float((r == 0).mean())})
write("price.json", {"bands": rows})

# Sketch 7: standout tags, how much more common in the top 1% than overall
tagged = coh[coh.has_tags]
te = explode(tagged, "tags")
counts = te.groupby("tags").app_id.nunique()
cut1 = tagged.total_reviews.quantile(0.99)
topg = tagged[tagged.total_reviews >= cut1]
in_top = explode(topg, "tags").groupby("tags").app_id.nunique() / len(topg)
in_all = counts / len(tagged)
lift = (in_top / in_all).dropna()
lift = lift[counts[lift.index] >= 300].sort_values(ascending=False).head(30)
write("tags.json", {
    "cutoff": float(cut1), "top_games": int(len(topg)),
    "tags": [{"tag": t, "lift": round(float(v), 2), "games": int(counts[t]),
              "pct_top": round(float(in_top[t] * 100), 1), "pct_all": round(float(in_all[t] * 100), 1)}
             for t, v in lift.items()],
})

# Tag combos (UpSet plot): exact combinations of the six standout tags that
# the most top 1% games have, in the top 1% vs all tagged games.
SETS = [t for t, _ in sorted(((t, in_top[t]) for t in lift.index), key=lambda x: -x[1])[:6]]
def combo(ts):
    have = set(ts)
    return tuple(t for t in SETS if t in have)
all_combo = tagged.tags.map(split_names).map(combo)
top_combo = all_combo[topg.index]
top_counts = top_combo[top_combo.map(len) > 0].value_counts().head(12)
all_counts = all_combo.value_counts()
write("upset.json", {
    "sets": SETS, "top_games": int(len(topg)), "all_games": int(len(tagged)),
    "sizes": [{"tag": t, "pct_top": round(float(in_top[t] * 100), 1), "pct_all": round(float(in_all[t] * 100), 1)} for t in SETS],
    "combos": [{"tags": list(k), "top": int(n), "all": int(all_counts[k]),
                "pct_top": round(n / len(topg) * 100, 1), "pct_all": round(all_counts[k] / len(tagged) * 100, 2)}
               for k, n in top_counts.items()],
})

# Sketch 8: AI disclosure over time and reviews by year
ai["month"] = ai.release_date.dt.to_period("M").astype(str)
m = ai.groupby("month").agg(share=("has_ai_disclosure", "mean"), games=("app_id", "size"))
by = ai.groupby(["release_year", "has_ai_disclosure"]).total_reviews.median().unstack()
write("ai.json", {
    "months": [{"month": k, "share": round(float(r.share * 100), 2), "games": int(r.games)} for k, r in m.iterrows()],
    "years": [{"year": int(y), "no_ai": float(r[False]), "ai": float(r[True])} for y, r in by.iterrows()],
})

# Sketches 11 and 12: per-game data from the AI dataset (2024 to 2026), the
# only data where genre, price, tags, and AI can all be filtered together.
ai_tags = ai.tags.fillna("").str.split(",")
tag_counts = pd.Series([t for ts in ai_tags for t in ts if t]).value_counts()
standout = [t for t in lift.index if tag_counts.get(t, 0) >= 100][:10]
options = GENRES + standout
bit = {t: i for i, t in enumerate(options)}
mask = ai_tags.map(lambda ts: sum(1 << bit[t] for t in set(ts) if t in bit)).astype(int)

keep_names = ai.total_reviews >= 50
write("games_ai.json", {
    "note": "Steam games released Jan 2024 to Nov 2026. Columnar arrays, one entry per game.",
    "genres": GENRES, "tags": standout, "price_bands": [b[0] for b in PRICE_BINS],
    "review_bins": [b[0] for b in REVIEW_BINS],
    "reviews": ai.total_reviews.astype(int).tolist(),
    "price": ai.price.map(price_bin).astype(int).tolist(),
    "ai": ai.has_ai_disclosure.astype(int).tolist(),
    "mask": mask.tolist(),
    "name": ai.name.where(keep_names, "").fillna("").tolist(),
    "app_id": ai.app_id.where(keep_names, 0).astype(int).tolist(),
})
print("standout tags in game card:", standout)

# The site must work when index.html is opened straight from disk (click and
# run), where browsers block fetch(). So the data is also written as scripts.
small = {p.stem: json.loads(p.read_text()) for p in sorted(OUT.glob("*.json")) if p.stem != "games_ai"}
(OUT / "data.js").write_text("window.STEAM_DATA = " + json.dumps(small, separators=(",", ":"), ensure_ascii=False) + ";\n")
(OUT / "games_ai.js").write_text("window.GAMES_AI = " + (OUT / "games_ai.json").read_text() + ";\n")
print("wrote data.js and games_ai.js")
