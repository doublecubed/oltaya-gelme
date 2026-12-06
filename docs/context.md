# Project context

The current state of the project, for anyone (human or AI) picking up the work. **Update this file at the end of every milestone**, and whenever the focus or plan changes in a way the next person needs to know.

_Last updated: 2026-12-06 · Milestone M0 (documentation)_

## In one paragraph

We are building the online edition of *Oltaya Gelme!*, a cooperative cybersecurity board game, as a graduate course midterm project. The design is finished (GDD, 169 cards, screen designs, Python reference simulation), and no application code exists yet. The stack is a static Vite/Preact site on GitHub Pages with Firebase (Anonymous Auth + Realtime Database) on the free plan. Game logic runs in the room creator's browser for now, and is written so that it can move to Cloud Functions later without changing the client.

## Course constraints

- Deliverable: midterm project for a graduate course. Not a public launch.
- Deadline: _TBD, fill in_
- Team: _TBD, fill in_
- Budget: €0. Firebase Spark plan, GitHub Pages.

## Milestones

The GDD's 9-week roadmap is adapted to the midterm. Phase 2 items (themes, advanced deck, research log, projector screen) are out of scope.

| ID | Milestone | Done when | Status |
|---|---|---|---|
| M0 | Documentation and planning | README, architecture, technical spec, decision log, open issues, glossary, CLAUDE.md agreed by the team | **in progress** |
| M1 | Project scaffold and rules engine | Vite + TS + Preact + Vitest + lint boundaries; `kartlar.json` typed loader; engine implements rules v0.3; determinism test passes; simulation parity within 3 points (OI-005) | not started |
| M2 | Firebase layer and rooms | Emulator setup; security rules + tests; anonymous auth; create/join by code and QR; public lobby; seating and character choice; host referee loop with receipts and catch-up; presence and reconnect; GitHub Pages deploy | not started |
| M3 | Screens | All MVP screens from the GDD, including the undesigned table view and answer screen; a full game playable on phones against the deployed backend | not started |
| M4 | Playtest and tuning | At least one playtest with 4 people; observations logged; character abilities and timers adjusted | not started |
| M5 | Midterm delivery | Report, demo, final docs | not started |
| Later | Server-referee mode | Cloud Functions on Blaze per architecture.md §6 | not planned |

## Current focus

- Closing M0. All decisions D-001 to D-011 are accepted. The remaining open items are the deadline and team placeholders above, and repository visibility.

## Next steps

1. Fill in the deadline and team in "Course constraints".
2. Decide on repository visibility for GitHub Pages (OI-012).
3. Create the Firebase project (Spark, RTDB in `europe-west1`, Anonymous Auth).
4. Start M1: scaffold, then port the rules engine, using `referans/sim.py` as the reference.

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
