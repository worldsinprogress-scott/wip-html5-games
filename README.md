# WIP HTML5 games

Three small browser games built as studio experiments under Worlds In Progress by Scott Morgan. They run in a browser with no accounts and no backend.

These are quickly made playables, not finished commercial releases. Expect rough edges.

## What it is

- **Bricks and Rungs** is a pixel-art grid puzzle. Dig clay, climb rungs, trap wardens, take every glaze, and leave by the fire ladder. It has a title screen, multiple courses, a level editor, touch controls, and saved progress.
- **Cinder Line** is a color-vector rail shooter with original ships and story. Pointer steers, Space fires.
- **The Texas Trail** is a wagon-journey game set in 1871, running from Jefferson across Texas. You pick a profession and a month, stock a wagon, ration food and water, cross rivers, hunt, and manage a party of five.

## Live links

- [Bricks and Rungs](https://scottmorganwip.com/bricks-and-rungs/)
- [Cinder Line](https://scottmorganwip.com/cinder-line/)
- [The Texas Trail](https://scottmorganwip.com/texas-trail/)

All three are also listed under "Simple games" on the [Games page](https://scottmorganwip.com/games/).

## Screenshots

Captured from the builds in this repository on 6 December 2026, America/Chicago.

### Bricks and Rungs

![Bricks and Rungs title](screenshots/bricks-and-rungs-title.png)

![Bricks and Rungs in play, Open Kiln](screenshots/bricks-and-rungs-play.png)

### Cinder Line

![Cinder Line title](screenshots/cinder-line-title.png)

![Cinder Line in play](screenshots/cinder-line-play.png)

### The Texas Trail

![The Texas Trail title](screenshots/texas-trail-title.png)

![The Texas Trail wagon on the road](screenshots/texas-trail-trail.png)

## Run locally

Bricks and Rungs uses ES modules, so serve the folder over HTTP instead of opening the file directly:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000/bricks-and-rungs/`, `http://localhost:8000/cinder-line/`, or `http://localhost:8000/texas-trail/`.

## How it was built

Each game was written as a browser build using agent-driven development with Grok and Grok Build, then playtested and tightened by hand.

## Stack

Plain HTML, CSS, and JavaScript. Bricks and Rungs uses ES modules and a canvas. Cinder Line uses a canvas and Web Audio. The Texas Trail uses DOM and canvas drawing with Web Audio. The title-screen background is `texas-trail/assets/title.jpg`.

## License

All rights reserved. See [LICENSE](LICENSE).
