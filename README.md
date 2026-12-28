# Shiny Side Up

## [▶ Play it in your browser](https://saedarm.github.io/ShinySideUp/)

https://saedarm.github.io/ShinySideUp/

A top-down zombie game drawn like an inked comic page. Your car is on its roof in a fenced lot, the crowd is on the other side of the chain-link, and everything you do to fix the car is loud. Four stops, three drives between them, an upgrade after each drive, one friend and one boss. The setting and colours came from a picture. The picture itself is not in this repo, and all the art is drawn in code.

## Run it on your own computer

    python -m http.server 8000

Then open http://localhost:8000. There is no build step. Don't double-click `index.html`, because sounds and images may not load that way.

## Controls

| Key | Action |
|---|---|
| WASD or arrows | Move |
| Mouse, left click | Aim and use what's in your hand |
| Space | Same, aimed for you |
| E | Pick up, drop. Hold to work, search or fix the fence |
| Q, right click, wheel, 1 to 3 | Tire iron, pistol, hubcaps |
| Esc | Menu, volume |
| M | Mute |

On a phone, drag on the left half to move. Game controllers are supported.

## Changing it

| File | What's in it |
|---|---|
| `js/levels.js` | Every stop: map, jobs, crowd size, notes, dialogue, upgrades |
| `js/road.js` | The driving sections |
| `js/game.js` | Rules, zombies, fence, boss, drawing |
| `js/art.js` | All the art |

Difficulty per stop is `crowd`, `max`, `trickle` (seconds between zombies through a gap) and `wear` (how bent the fence starts).

## Test

    npm install
    npx playwright install chromium
    npm test

A bot mashes random buttons in every room, then plays the game to the end.
