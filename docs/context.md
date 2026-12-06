# Project context

The current state of the project, for anyone (human or AI) picking up the work. **Update this file at the end of every milestone**, and whenever the focus or plan changes in a way the next person needs to know.

_Last updated: 2026-12-06 · M2 and M3 done in code, not yet tried on phones · next: deploy and M4_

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
| M2 | Firebase layer and rooms | 7 Dec | Emulator setup; security rules + core tests; anonymous auth; create/join by code and QR; public lobby; seating and characters; host referee loop with receipts and catch-up; presence and reconnect; GitHub Pages deploy | **done** (no referee takeover, D-012); deploy workflow written, first deploy pending |
| M3 | Screens | 7–8 Dec | All MVP screens, including the undesigned table view and answer screen; a full game playable on phones against the deployed backend | **done in code**: all screens; full game passes on the emulator; phone check is M4 |
| M4 | Test on phones and fix | 8 Dec | At least one full game with 4 people on real phones; blocking bugs fixed | not started |
| M5 | Midterm delivery | 9 Dec | Demo, final docs | not started |
| Later | Simulation parity, referee takeover, server-referee mode | — | See D-012, OI-005, architecture.md §6 | not planned |

## Current focus

- Deploy to GitHub Pages and play the first full game on real phones (M4).

## Next steps

1. Commit and push to `main`; check that the Pages workflow succeeds and the site loads.
2. Optional before phones: try a game locally with `npm run emulators` + `npm run dev:emu`, several tabs.
3. M4: play a full 4-player game on phones (iOS Safari and Android Chrome); log problems in open_issues (OI-020) and fix the blocking ones.
4. Send D-013 (rule interpretations) to the designer (OI-018).

## What exists in code

- `src/motor/`: the full rules engine for v0.3 (lobby, setup, morning, day actions, evening message loop with guesses, Ask, decisions, lens, night scans, end). Pure and deterministic.
- `src/sim/`: bots and a game driver.
- `src/hakem/`: `eylemiIsle`, the referee entry point, with an in-memory test.
- `src/ag/`: auth, rooms (code, QR link, public lobby), subscriptions, presence, timeouts, the host referee loop.
- `src/ekran/`: every screen from home to the Week Receipt, in Turkish.
- Tests: 37 unit tests (`npx vitest run`: engine, referee, simulation, screen rendering) and 18 emulator tests (`npm run test:rules`: 17 security-rule tests and one full four-client game).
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
