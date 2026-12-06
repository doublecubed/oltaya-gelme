# CLAUDE.md

Instructions for Claude (and any other AI assistant) working in this repository.

## Start of every session

1. Read [docs/context.md](docs/context.md) to see the current milestone, focus and next steps.
2. Before working on an area, read the documents that cover it:
   - Gameplay, rules, card content, screen behaviour: [GDD.md](GDD.md) (Turkish), the relevant section only.
   - Code structure, data flow, referee modes: [docs/architecture.md](docs/architecture.md).
   - Database paths, types, actions, security rules, timers, tests: [docs/technical_spec.md](docs/technical_spec.md).
   - Why something is the way it is: [docs/decisions.md](docs/decisions.md).
   - Known problems in the area: [docs/open_issues.md](docs/open_issues.md).
   - Turkish terms: [docs/glossary.md](docs/glossary.md).

## Which document wins

- **Gameplay** (rules, numbers, card texts, screen content): the GDD and `veri/kartlar.json` win, unless an `Accepted` entry in `decisions.md` records a deviation.
- **Implementation** (architecture, data layout, protocols): `technical_spec.md` and `architecture.md` win over the GDD's "Teknik mimari" section.
- If the code disagrees with the docs, don't silently follow either one. Fix whichever is wrong, or ask.

## Keeping the docs current (required)

Update the documents **in the same change** as the work that makes them out of date:

| When you… | Update |
|---|---|
| change a database path, type, action, rejection code, security rule or timer behaviour | `docs/technical_spec.md` |
| add or change a layer, component, data flow or deployment step | `docs/architecture.md` |
| make a choice between alternatives that a future reader would question, or deviate from the GDD | add a `D-xxx` entry to `docs/decisions.md` (status `Proposed` unless the user confirmed it) |
| hit a bug, risk, limitation or unanswered question that isn't fixed right away, or that is worth recording | add an `OI-xxx` entry to `docs/open_issues.md`; when closing one, fill in the resolution and move it to "Closed" |
| finish a milestone, start a new one, or change the plan or next steps | `docs/context.md`: status table, current focus, next steps, history row, "Last updated" line |
| introduce a new Turkish term in code or docs | `docs/glossary.md` |
| change setup, commands or the repository map | `README.md` |

At the end of a task, say in your reply which documents you updated. If a needed update was skipped, say that too.

Don't create other documentation files unless the user asks. Extend the existing ones.

## Architectural rules that must not be broken

These rules are what keep the move to Cloud Functions cheap (see D-003, D-004, D-005):

- `src/motor/` and `src/hakem/` never import the DOM, Preact, or the Firebase client SDK, and never call `Date.now()`, `new Date()` or `Math.random()`. All randomness comes from the seeded RNG stored in the referee state. All time comes from the action's server timestamp.
- Clients write game data only by pushing to `odalar/{kod}/eylemler`. Only the referee writes `oyun/*`, `islenen/*` and `lobi/*`.
- The referee holds no timers. Timeouts are `sureDoldu` actions.
- `eylemiIsle` must be idempotent and is the only entry point for processing an action.
- Hidden data goes in `oyun/ozel/{uid}` (one player) or `oyun/hakem` (referee only), never in `oyun/durum`.
- Any change to the security rules comes with tests in the rules test suite.

## Content and language rules

- Never edit `veri/kartlar.json` by hand. Change `veri/build_cards.py` and run `python veri/build_cards.py`, which validates the data before writing it.
- The UI language is Turkish. Never attach a Turkish suffix to a variable such as a player's name or `{VITRIN}` (for example, write "Sıra sende, Elif", not "Elif'in sırası"). See GDD "Türkçe ekler" (Turkish suffixes).
- Code identifiers follow the GDD's Turkish names (D-010). Comments and documentation are in English (D-011).
- Card ids (G…, B…, I…, K…) appear only in code, never on screen.
- Links in game messages are plain, non-clickable text.

## Working conventions

- Use the reference simulation `referans/sim.py` when porting rules. If it conflicts with the GDD, the GDD wins. Log the conflict in `open_issues.md`.
- Design references: `tasarim/ekranlar/*.png` for visuals, `tasarim/tasarim_tokenlari.json` for colours and sizes, `tasarim/kaynak/` for CSS values and SVG icons. The source files are not runnable HTML.
- Use the Firebase Emulator Suite for development and tests. Never point tests at the production project.
- Commit only when asked.
