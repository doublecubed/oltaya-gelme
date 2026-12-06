# Open issues

Problems, risks and unanswered questions. Log a problem here as soon as it comes up, even if it's fixed the same day: the log is how the team (and the course report) can see what we ran into.

## How to use this file

- One entry per issue. IDs are `OI-xxx` and are never reused.
- **Type:** `bug` · `risk` · `question` · `design` (game design) · `tech-debt` · `blocked`
- **Severity:** `high` (blocks a milestone or breaks the game) · `medium` · `low`
- **Status:** `open` · `in progress` · `resolved` · `accepted` (we knowingly live with it) · `wontfix`
- When an issue is closed, keep the entry, fill in **Resolution** and move it to the "Closed" section. If the fix was a decision, link the `D-xxx` entry in [decisions.md](decisions.md).

Template:

```
### OI-xxx: Short title
- Type: … · Severity: … · Status: … · Opened: YYYY-MM-DD · Milestone: Mx
- Description: what happens / what is unknown
- Impact: what it affects
- Next step / options:
- Resolution: (when closed)
```

---

## Open

### OI-001: The game's discussion mechanics assume everyone is at one table
- Type: design · Severity: medium · Status: accepted for midterm · Opened: 2026-12-06 · Milestone: —
- Description: Several mechanics need the players to hear and see each other: the target reads the message aloud, the table discusses it for 30 seconds, nobody may talk for 20 seconds during a targeted message, and the target can "Sor" (ask) the player on their right. Online, the game cannot enforce any of this.
- Impact: Fine for friends on a call. Weak or meaningless for strangers matched in the public lobby.
- Next step / options: Midterm: assume external voice (D-009). Later: in-app text chat (which conflicts with the GDD's teaching goal), WebRTC voice (needs a TURN server, not free), or a redesigned online evening phase.

### OI-002: "Player on the right" has no physical meaning online
- Type: design · Severity: low · Status: open · Opened: 2026-12-06 · Milestone: M2
- Description: `{SAG}` and "Sor" use the seat to the right. Online, the seat order comes from the lobby (`koltukDiz`).
- Impact: Text on screens and in the rules.
- Next step / options: Show the seat order around a table on screen. Phrase it as "next player" in the UI. Confirm with the designer.

### OI-003: In client mode the host can read hidden information
- Type: risk · Severity: low · Status: accepted · Opened: 2026-12-06 · Milestone: —
- Description: The referee runs in the host's browser, so the host can read the seed, the decks and whether the current message is a scam.
- Impact: The host could spoil the game. In a cooperative game among known players this is acceptable.
- Next step / options: Fixed by server-referee mode (architecture.md §6).

### OI-004: The game pauses if the host's tab sleeps
- Type: risk · Severity: medium · Status: open · Opened: 2026-12-06 · Milestone: M2
- Description: Mobile browsers suspend JavaScript in background tabs. If the host switches apps, nobody processes actions.
- Impact: The game freezes for everyone until the host returns.
- Next step / options: Wake Lock plus a lobby warning (M2). Catch-up processing when the host returns (M2). Optional referee takeover via `hakemDevral` (technical spec §9). Fully fixed by server mode.

### OI-005: Simulation parity needs the simulated strategies ported too
- Type: question · Severity: medium · Status: open · Opened: 2026-12-06 · Milestone: M1
- Description: The "within 3 points of `sim.py`" target compares win rates per strategy. `sim.py` models player decisions with probabilities (`ASSUMPTIONS`) and abstract message categories, and it can optionally use the real deck. To compare, the TypeScript side needs bots that make the same probabilistic choices.
- Impact: Defines when M1 is done. It is easy to end up comparing different things.
- Next step / options: Port the strategy bots into `src/sim/`, using the same assumptions. Compare against `sim.py` run on the real deck (`v0.3-kartlar`). Record which `sim.py` configuration is the baseline.

### OI-006: Some screens haven't been designed
- Type: design · Severity: medium · Status: open · Opened: 2026-12-06 · Milestone: M3
- Description: The GDD describes, but the designs don't show, the other players' view of a message (*masa görünümü*), the answer screen for "Sor" (*cevap ekranı*, styled as an incoming call) and the projector table screen.
- Impact: The first two are needed for the MVP.
- Next step / options: Build them in the style of the existing screens. Ask the designer for a quick review.

### OI-007: No desktop layout
- Type: design · Severity: low · Status: open · Opened: 2026-12-06 · Milestone: M3
- Description: All designs are for a 390 × 844 phone. Online players may be on laptops.
- Impact: Usability on desktop.
- Next step / options: Midterm: centre the phone-sized layout. Later: show the other players and the shared state around it.

### OI-008: Answers to the messages ship with the client
- Type: risk · Severity: low · Status: accepted for midterm · Opened: 2026-12-06 · Milestone: server migration
- Description: `kartlar.json` contains the truth tables (`tablo`, `kanca`, `gizli_iz.dogrulaninca`). Anyone can open the bundle and work out whether a message is a scam.
- Impact: Cheating is possible. Matters only for public play.
- Next step / options: At migration, split the file into public text and server-only tables.

### OI-009: Stale rooms without scheduled functions
- Type: tech-debt · Severity: low · Status: open · Opened: 2026-12-06 · Milestone: M2
- Description: On the Spark plan nothing runs on the server, so abandoned rooms and lobby entries stay in the database.
- Impact: Clutter in the lobby and in storage.
- Next step / options: Clients hide old lobby entries, and the referee deletes its own room at the end (technical spec §11). Add a scheduled cleanup function on Blaze.

### OI-010: No seat recovery on another device or browser
- Type: risk · Severity: low · Status: open · Opened: 2026-12-06 · Milestone: M2
- Description: Identity is the anonymous uid stored in the browser. Another browser, private mode, or cleared storage means a new uid.
- Impact: That player cannot get back into the game.
- Next step / options: Optional seat-claim token shown in the lobby, or host-approved reassignment of a disconnected seat.

### OI-011: Spark plan limit of 100 simultaneous connections
- Type: risk · Severity: low · Status: accepted · Opened: 2026-12-06 · Milestone: —
- Description: That is about 20 concurrent 5-player games.
- Impact: Enough for the course. Not enough for a public launch.
- Next step / options: Move to Blaze (limit 200k) when going public.

### OI-012: GitHub Pages and repository visibility
- Type: question · Severity: medium · Status: open · Opened: 2026-12-06 · Milestone: M1
- Description: Pages from a private repository requires a paid GitHub plan (GitHub Pro, Team, or the education benefits).
- Impact: Deployment.
- Next step / options: Decide whether the repository is public, or use GitHub Education benefits.

### OI-013: Character abilities are drafts
- Type: design · Severity: low · Status: open · Opened: 2026-12-06 · Milestone: M4
- Description: The GDD says the character abilities will be tuned in the first playtest.
- Impact: The engine should keep abilities data-driven (`yetenek_kod` in `kartlar.json`) so tuning doesn't need code changes.
- Next step / options: Implement abilities as data. Revisit after the playtest.

### OI-014: Fictional domain names must be checked before publishing
- Type: risk · Severity: medium · Status: open · Opened: 2026-12-06 · Milestone: before public release
- Description: The imitation domains on the cards must not be real registered domains (GDD "Yazım kuralları", writing rules).
- Impact: Legal and ethical risk if a card points at a real site.
- Next step / options: Run a WHOIS/DNS check on every domain in `kartlar.json` before the site is made public.

### OI-015: Data region and KVKK
- Type: question · Severity: low · Status: open · Opened: 2026-12-06 · Milestone: phase 2
- Description: Firebase has no region in Turkey. The research log (phase 2) falls under KVKK, Turkey's personal data protection law. Even without research logging, room data contains display names.
- Impact: Disclosure in the information notice. Ethics board approval for research sessions.
- Next step / options: Use `europe-west1`. Store no personal data beyond display names. Delete rooms after the game ends.

## Closed

*(none yet)*
