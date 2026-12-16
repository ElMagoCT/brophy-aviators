# Brophy Aviators Club — website

Live hours, leaderboard and posters for the club's flight simulator
(Microsoft Flight Simulator 2024, yoke + pedals, VR on a motion rig).

**Live:** https://elmagoct.github.io/brophy-aviators/ (GitHub Pages; pushes to `main` publish).
Plain HTML/CSS/JS, no build step. Same sectional-chart look and the same two
fonts (Barlow, Share Tech Mono) as the kiosk.

| Path | |
|---|---|
| `index.html`, `assets/site.css` | the home page (rebuilt 2026-12-02): tower hero, the simulator, the board (stats, leaderboard week / all-time with name search, recent flights), next 7 days of lab hours, join |
| `assets/scene.js`, `assets/main.js` | the hero drawing (chapel tower, arcade, aircraft as generated SVG) and all motion; `?still` on the URL shows the reduced-motion version |
| `assets/sim3d.js`, `assets/sim-view.js` | the 3D block model of the rig and the room in the simulator section. `sim3d.js` began as the kiosk's viewer and has the room added here (its header lists the differences); `sim-view.js` mounts it, builds the part buttons and keeps the page scrollable |
| `assets/data.js`, `assets/config.js` | reads `data.json` and draws the live sections; the data, join-form and posters addresses |
| `assets/vendor/anime-4.5.0.umd.min.js` | anime.js 4.5.0 (MIT), pinned and local |
| `assets/posters.css` | the first home page's stylesheet, still used by `posters/` |
| `assets/chart.js` | the sectional chart background, copied from the kiosk; adds a `tall` (portrait) layout used by phones and the posters |
| `assets/posters.js` | the poster list shared by the home page and `posters/` |
| `assets/signin.js`, `assets/admin.js`, `assets/admin.css` | Sign in with Google, and the admin console that opens for an admin (see below) |
| `data.json` | **written by the kiosk, never by hand** (see below) |
| `posters/` | gallery page, print-ready 11×17 PDFs, `preview/` PNGs |
| `posters/src/` | poster sources — see `posters/README.md` |

## Where the numbers come from

The kiosk PC (`ElMagoCT/brophy-aviators-kiosk`, private) runs
`Publish-Site.ps1` every 15 minutes as the scheduled task "Brophy Aviators Site
Publish". It reads the kiosk's pilot store, flight log and opening hours and
commits ONE derived `data.json` here (names and hours only — no ids), pulling
before it pushes. Edit pages and posters from anywhere; the kiosk only ever
touches `data.json`. **Pull before you push** — the kiosk commits here all day.

`data.json` shape: `generated` (ms), `weekStart` (Sunday 00:00 Arizona, ms),
`totals`, `pilots[] {name,totalMs,weekMs,lastSeen,flights}`,
`recent[] {name,start,flownMs}` (newest first), `schedule.days[]` with
`windows[] {from,to,startIso,endIso}` as absolute Arizona instants. The page
treats week numbers as zero once `weekStart` is more than 7 days old.

## Sign in and the admin console

This repo is public and the site has no server of its own, so nothing secret is
here. "Sign in" is Google's button (the club's web client, the same one the FPV
site uses); Google's answer goes to a small private server, repo
`ElMagoCT/brophy-aviators-api` on Netlify (`API_URL` in `assets/config.js`),
which checks it. Anybody may sign in and just stays on the page. An **admin** gets
the console on top of it: whose ID unlocks the simulator, who is a leader, who is
an admin, who is waiting for approval. The server decides that on every request;
the page only shows it.

The rules are `access.json` in the **private** repo
`ElMagoCT/brophy-aviators-access`, one commit per change. The kiosk fetches them
about every 30 s and writes `kiosk.json` back (who was refused, which rules it uses).

Never put a token, a student ID or the student list in THIS repo. If the server does
not answer there is no Sign in button and the page is what it was.

## Preview
```bash
cd brophy-aviators && python3 -m http.server 8796
```

The committed `data.json` is empty until the kiosk's first upload; the page
says so rather than showing made-up pilots.
