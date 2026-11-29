"""Add each named game's Steam header art link to the website data.

Newer Steam games keep their header image at an address that includes a code
(for example .../apps/1623730/46c7a93f.../header.jpg), so the site cannot guess
it from the app id alone. The FronkonGames games.csv has the full link in its
"Header image" column (column 13 once the merged header is split). This script
copies the part after ".../apps/<id>/" into a new "img" array in games_ai.json
and games_ai.js. Games without a name on the site get "".

Run from the repo root after build_web_data.py:
    python scripts/add_game_art.py
"""
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw" / "games.csv"
WEB = ROOT / "docs" / "data"
HEADER_COL = 13  # "Header image", after splitting the merged "DiscountDLC count" header

csv.field_size_limit(10**9)


def main():
    links = {}
    with RAW.open(encoding="utf-8") as f:
        reader = csv.reader(f)
        next(reader)
        for row in reader:
            if len(row) > HEADER_COL and "/apps/" in row[HEADER_COL]:
                links[row[0]] = row[HEADER_COL]

    data = json.loads((WEB / "games_ai.json").read_text(encoding="utf-8"))
    img, found, named = [], 0, 0
    for app_id, name in zip(data["app_id"], data["name"]):
        part = ""
        if name:
            named += 1
            url = links.get(str(app_id), "")
            marker = f"/apps/{app_id}/"
            if marker in url:
                part = url.split(marker, 1)[1].split("?", 1)[0]  # drop the ?t= cache stamp
                found += 1
        img.append(part)
    data["img"] = img
    data["img_base"] = "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/"

    text = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    (WEB / "games_ai.json").write_text(text, encoding="utf-8")
    (WEB / "games_ai.js").write_text(f"window.GAMES_AI = {text};\n", encoding="utf-8")
    print(f"Named games: {named}. With art links: {found}.")


if __name__ == "__main__":
    main()
