# Crowded or Overlooked? What kinds of games get attention on Steam?

CS 6730 Data Visualization final project, Fall 2026, Georgia Tech.
Team Single Player. Eric Shao (eric.shao@gatech.edu).

An interactive data story for game developers about what kinds of Steam games get attention.
Attention is measured by the number of user reviews.

## Links

| What | Link |
| --- | --- |
| Project website | https://sha0xy.github.io/cs6730-single-player/ |
| Screencast video | https://drive.google.com/file/d/18bbC28UtO8qwePf5fSFOd7RxhdDj6uVl/view?usp=sharing |
| Code repository | https://github.com/sha0xy/cs6730-single-player |
| Process book | [process_book/CS6730_SinglePlayer_ProcessBook.pdf](process_book/CS6730_SinglePlayer_ProcessBook.pdf) |

## Running it

Open the website link above. No setup is needed.

To run it locally, open `docs/index.html` in a browser (Chrome works best). It works straight from the
file, with no server. The arcade font and the Steam game art load from the internet, so be online.

## What is handed in

### Our code

| Path | What it is |
| --- | --- |
| `docs/index.html` | The story page: every section, chart frame, and text |
| `docs/css/style.css` | All styling: the retro game theme, layout, and buttons |
| `docs/js/common.js` | Shared helpers: colors, number formats, tooltip, and the game filters |
| `docs/js/slides.js` | Full screen pages, dot navigation, arrow keys, fitting each page to the screen, typing effect, background pixel icons |
| `docs/js/chart-years.js` | Games released per year (bar chart) |
| `docs/js/chart-race.js` | Race for reviews: 100 game blocks race down a track (animated, innovative view) |
| `docs/js/chart-genres.js` | Genre crowding vs median reviews (scatterplot) |
| `docs/js/chart-price.js` | Reviews by price range (box chart) |
| `docs/js/chart-tags.js` | Most common tags among the top 1% of games (packed bubbles) |
| `docs/js/chart-ai.js` | AI disclosure share over time and AI vs no AI reviews (line and grouped bars) |
| `docs/js/chart-funnel.js` | Arcade machine funnel: blocks drop through filter levels into a review chart (animated, innovative view) |
| `docs/js/chart-card.js` | Build a game card: filters, review chart, and top matching games (linked views) |
| `docs/js/main.js` | Draws every chart when the page loads |
| `scripts/clean_steam.py` | Cleans the main dataset |
| `scripts/clean_ai.py` | Cleans the AI disclosure dataset |
| `scripts/build_web_data.py` | Builds the small data files the website uses |
| `scripts/add_game_art.py` | Adds each game's Steam art link to the website data |
| `notebooks/exploration.py` | marimo notebook with the eight data explorations from the process book |

### Libraries

| Path | What it is |
| --- | --- |
| `docs/lib/d3.min.js` | D3.js v7.9.2 (ISC license). Used for every chart |
| Google Fonts | "Press Start 2P" and "Inter" fonts, loaded from fonts.googleapis.com |
| pandas | Used by the Python scripts (not part of the website) |
| marimo, Altair | Used by the exploration notebook (not part of the website) |

### Data

| Path | What it is |
| --- | --- |
| `docs/data/*.json`, `docs/data/*.js` | Small data files the website reads. The `.js` copies let the page work straight from the file |
| `data/clean/` | Clean datasets and cleaning reports |
| `data/raw/` | Raw downloads. Not committed. See the sources below |

Steam game art in the game cards is loaded from Steam's own servers and belongs to each game's owner.

## Features that may not be obvious

- **Moving between pages.** Each section fills the screen. Scroll, press the down or up arrow key,
  click "Next", or click the dots on the right. Hover a dot to see the page name.
- **Hover for details.** Every chart shows exact numbers in a tooltip when you hover a mark.
- **Race for reviews.** Press "Start the race". Each block is one game, and how far it runs shows how
  many reviews it gets. "Reset" sends the blocks back.
- **Arcade machine.** It waits until you press Start (the button above it or the orange button on the
  machine). Each block is 500 games. Orange blocks do not match the filter and fall away. The rest drop
  to the next level. At the last level the blocks zoom in to a smaller unit, shown at the top right, then
  run into the review chart. Change any filter and press Start again to try another mix.
- **Build a game card.** Pick all four options, then press "Build my game". "Any" counts as a choice.
  The card moves left and the results appear. After that, changing a choice updates the results right away.
- **Linked views.** On the game card page, click a bar in the review chart to show the top games in that
  review range. Click the same bar again to go back. Each game card links to its Steam store page.
- **Fit to screen.** Pages shrink their content to fit smaller windows, so each page is always one screen.
- **Reduced motion.** If the system "reduce motion" setting is on, animations are skipped.

## Rebuilding the data

1. Download the raw files from the sources below into `data/raw/`.
2. Run, from the repository root (requires pandas):

   ```
   python3 scripts/clean_steam.py
   python3 scripts/clean_ai.py
   python3 scripts/build_web_data.py
   python3 scripts/add_game_art.py
   ```

## Data sources

- [FronkonGames Steam Games Dataset](https://huggingface.co/datasets/FronkonGames/steam-games-dataset), MIT license.
- [Steam Games from Jan2024 to Nov2026](https://www.kaggle.com/datasets/josehzz/steam-games-jan2024-nov2026-with-ai-tags).

## AI use

The code was written with help from an AI assistant, which the course allows for implementation.
