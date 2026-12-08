# Project context

The current state of the project, for anyone (human or AI) picking up the work. **Update this file at the end of every milestone**, and whenever the focus or plan changes in a way the next person needs to know.

_Last updated: 2026-12-08 · playtest feedback implemented (D-014): coherent messages, fake IBAN/T.C./codes, evening screen fixes, portraits · not yet committed or deployed_

## In one paragraph

We are building the online edition of *Oltaya Gelme!*, a cooperative cybersecurity board game, as a graduate course midterm project. The design is finished (GDD, 169 cards, screen designs, Python reference simulation). The rules engine, the Firebase layer, the referee loop and all screens are written and tested against the emulator; the next step is playing on real phones. The stack is a static Vite/Preact site on GitHub Pages with Firebase (Anonymous Auth + Realtime Database) on the free plan. Game logic runs in the room creator's browser for now, and is written so that it can move to Cloud Functions later without changing the client.

## Course constraints

- Deliverable: midterm project for a graduate course. Not a public launch.
- Deadline: 9 December 2026, better have some time before for testing
- Team: Four students, names not important right now. Coding is only this agent.
- Budget: €0. Firebase Spark plan, GitHub Pages.

## Milestones

Compressed to fit the 9 December deadline (D-012). Phase 2 items (themes, advanced deck, research log, projector screen) are out of scope.

| ID | Milestone | Target | Done when | Status |
|---|---|---|---|---|
| M0 | Documentation and planning | 6 Dec | Docs set and CLAUDE.md agreed; decisions accepted | **done** |
| M1 | Scaffold and rules engine | 6 Dec | Vite + TS + Preact + Vitest + lint boundaries; typed `kartlar.json`; engine implements rules v0.3; determinism test; smoke simulation | **done** (parity deferred, OI-005) |
| M2 | Firebase layer and rooms | 7 Dec | Emulator setup; security rules + core tests; anonymous auth; create/join by code and QR; public lobby; seating and characters; host referee loop with receipts and catch-up; presence and reconnect; GitHub Pages deploy | **done** (no referee takeover, D-012); deployed to Pages 2026-12-07 |
| M3 | Screens | 7–8 Dec | All MVP screens, including the undesigned table view and answer screen; a full game playable on phones against the deployed backend | **done in code**: all screens; full game passes on the emulator; phone check is M4 |
| M4 | Test on phones and fix | 8 Dec | At least one full game with 4 people on real phones; blocking bugs fixed | **in progress**: first playtest 7 Dec; feedback implemented 8 Dec (D-014) |
| M5 | Midterm delivery | 9 Dec | Demo, final docs | not started |
| Later | Simulation parity, referee takeover, server-referee mode | — | See D-012, OI-005, architecture.md §6 | not planned |

## Current focus

- M4: the team's playtest feedback ([oltaya-gelme-feedback.md](oltaya-gelme-feedback.md), items 1–8) and OI-022 are implemented (D-014). Next: a second playtest on phones, then M5.

## Next steps

1. ~~Commit and push to `main`; check that the Pages workflow succeeds and the site loads.~~ Done 2026-12-07 (commit `3613854`). The web API key now has an HTTP referrer restriction (`https://doublecubed.github.io/*`), so plain `npm run dev` against production no longer works; use `npm run emulators` + `npm run dev:emu` locally.
2. M4 playtest, using the checklist below. Fix the blocking problems.
3. ~~Decide how to fix incoherent messages (OI-022) and implement it.~~ Done 2026-12-08 with the team's feedback list (D-014): topic tags and 15 new cards; fake IBAN/T.C./codes; guess buttons; screen-share frame for other players; neutral lens; fixed colour meaning; portraits and Showcase icons.
4. Commit and push D-014 (when asked), check the Pages deploy, then play a second game on phones to confirm the evening flow.
5. Send D-013 and D-014 to the designer (OI-018), together with what the playtests showed. Ask the team to confirm D-014 so it can be marked Accepted.

### Playtest checklist (suggested 2026-12-07, not yet done)

Before the session:
- Play a short game first (one phone + one laptop, Ders modu, 2 players) on the live site, to confirm the key restriction and the deployed rules (`database.rules.json` must match what is deployed).
- Host on a laptop or a plugged-in phone; the host must not switch apps or lock the screen (OI-004). Older iOS Safari ignores the wake lock.
- Start with Ders modu (3 days). Play on a voice call or in the same room (D-009).

Small code changes worth making (not applied yet):
- Show the build (commit hash) in a corner of the home screen, so a report can be tied to a version.
- A "Sorun bildir" button that copies room code, phase, day, message number, uid and recent console errors to the clipboard.
- A "Ev sahibi bekleniyor…" banner when no receipt arrives within 3–4 s, instead of only the timeout toast.

During and after:
- Deliberately test reloading mid-game and locking a phone for a minute (rejoin is untested on devices).
- Mix devices: iPhone Safari, Android Chrome, a laptop.
- Log time, player, screen and what happened; note confusing wording, timers that feel short, misread rules (OI-013, OI-018, OI-020).

## What exists in code

- `src/motor/`: the full rules engine for v0.3 (lobby, setup, morning, day actions, evening message loop with guesses, Ask, decisions, lens, night scans, end). Pure and deterministic.
- `src/sim/`: bots and a game driver.
- `src/hakem/`: `eylemiIsle`, the referee entry point, with an in-memory test.
- `src/ag/`: auth, rooms (code, QR link, public lobby), subscriptions, presence, timeouts, the host referee loop.
- `src/ekran/`: every screen from home to the Week Receipt, in Turkish.
- Tests: 42 unit tests (`npx vitest run`: engine, referee, simulation, screen rendering) and 18 emulator tests (`npm run test:rules`: 17 security-rule tests and one full four-client game).
- `database.rules.json`: deployed to project `oltaya-gelme-234f8`.
- `.github/workflows/deploy.yml`: lint, test, build and publish to GitHub Pages on push to `main`.

## Where things are

- Rules, content, screens: [GDD.md](../GDD.md) (Turkish). It is the source of truth for anything about gameplay.
- How we build it: [architecture.md](architecture.md), [technical_spec.md](technical_spec.md)
- Why: [decisions.md](decisions.md)
- Problems and risks: [open_issues.md](open_issues.md)
- Terms: [glossary.md](glossary.md)

## Milestone history

| Date | Milestone | Summary |
|---|---|---|
| 2026-12-06 | M0 started | Design package reviewed; stack and referee architecture chosen; documentation set created. |
| 2026-12-06 | M0 decisions | Proposed decisions D-006, D-007, D-009, D-010, D-011 accepted; initial commit. |
| 2026-12-06 | M0 done, M1 done | Deadline set to 9 Dec; schedule compressed (D-012). Scaffold, rules engine, tests and smoke simulation in place; rule interpretations recorded (D-013). |
| 2026-12-06 | M2 started | Firebase project created (RTDB europe-west1). It was created in test mode by mistake; the tested security rules were deployed the same day (OI-019). |
| 2026-12-06 | M2, M3 done in code | Referee loop, rooms, lobby, presence, timeouts and all screens built. A full game passes on the emulator with four clients; every screen renders in tests. Not yet tried on phones (OI-020). |
| 2026-12-07 | M2 deployed, M4 started | Pushed and deployed to GitHub Pages; API key restricted to the Pages origin. First playtest with friends. Incoherent sender/pretext/request combinations reported (OI-022). |
| 2026-12-08 | M4 feedback | Team feedback (8 items) and OI-022 implemented as D-014. Olta rate 66.2%; smoke sim careful 84%, block-all 59%. OI-016 and OI-022 closed. |
