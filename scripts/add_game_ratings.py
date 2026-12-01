"""Add each named game's Steam rating to the website data.

After user testing, one tester pointed out that a game with many reviews can
still have mixed reviews. So the game cards also show the Steam rating label
(for example "Mostly Positive") and the share of positive reviews.

Reads data/clean/steam_ai_clean.csv and adds two arrays to games_ai.json and
games_ai.js:
  score   share of positive reviews, 0 to 100, or -1 when Steam shows none
  rating  index into rating_labels, or -1 when Steam shows no label
Games without a name on the site get -1 for both.

Run from the repo root after build_web_data.py:
    python scripts/add_game_ratings.py
"""
import json
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
CLEAN = ROOT / "data" / "clean" / "steam_ai_clean.csv"
WEB = ROOT / "docs" / "data"
LABELS = [
    "Overwhelmingly Positive", "Very Positive", "Positive", "Mostly Positive", "Mixed",
    "Mostly Negative", "Negative", "Very Negative", "Overwhelmingly Negative",
]


def main():
    df = pd.read_csv(CLEAN, usecols=["app_id", "review_score", "review_desc"])
    by_id = {int(r.app_id): r for r in df.itertuples(index=False)}

    data = json.loads((WEB / "games_ai.json").read_text(encoding="utf-8"))
    score, rating, found = [], [], 0
    for app_id, name in zip(data["app_id"], data["name"]):
        s, k = -1, -1
        row = by_id.get(int(app_id)) if name else None
        if row is not None:
            if pd.notna(row.review_score):
                s = int(round(row.review_score))
            if isinstance(row.review_desc, str) and row.review_desc in LABELS:
                k = LABELS.index(row.review_desc)
            if s >= 0 or k >= 0:
                found += 1
        score.append(s)
        rating.append(k)
    data["score"] = score
    data["rating"] = rating
    data["rating_labels"] = LABELS

    text = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    (WEB / "games_ai.json").write_text(text, encoding="utf-8")
    (WEB / "games_ai.js").write_text(f"window.GAMES_AI = {text};\n", encoding="utf-8")
    print(f"Named games with a rating: {found}.")


if __name__ == "__main__":
    main()
