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
- Next step / options: Wake Lock plus a lobby warning (M2). Catch-up processing when the host returns (M2). Referee takeover (`hakemDevral`) is cut for the midterm (D-012). Fully fixed by server mode.

### OI-005: Simulation parity needs the simulated strategies ported too
- Type: question · Severity: medium · Status: deferred (D-012) · Opened: 2026-12-06 · Milestone: post-midterm
- Description: The "within 3 points of `sim.py`" target compares win rates per strategy. `sim.py` models player decisions with probabilities (`ASSUMPTIONS`) and abstract message categories, and can optionally use the real deck. A real comparison needs bots that make the same probabilistic choices.
- Impact: Balance is only sanity-checked for the midterm.
- Status 2026-12-06: the smoke simulation (`src/sim/`, 300 games per strategy, 4 players) gives careful 82% (GDD 83%), block-all 55% (GDD 38%), verify-all 11% (GDD 5%), obey-all 0% (GDD 0%). Same ordering as the GDD. The bots are not a port of `sim.py`'s strategies, so the differences don't mean much yet.
- Status 2026-12-08 (after D-014's topic tags and new cards): careful 84%, block-all 59%, verify-all 12%, obey-all 0%; deck olta rate 66.2%.
- Next step / options: Port `sim.py`'s strategy bots and assumptions into `src/sim/` and compare against `sim.py` run on the real deck (`v0.3-kartlar`).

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
- Next step / options: Run a WHOIS/DNS check on every domain in `kartlar.json` before the site is made public. Added by D-014 and to be checked too: eokul-odeme.com, mhrs-randevu.net, kargo-adres.info, bankan-guvenlik.com, instagram-destek.com, kisa.link, hediye-kazan.club.

### OI-015: Data region and KVKK
- Type: question · Severity: low · Status: open · Opened: 2026-12-06 · Milestone: phase 2
- Description: Firebase has no region in Turkey. The research log (phase 2) falls under KVKK, Turkey's personal data protection law. Even without research logging, room data contains display names.
- Impact: Disclosure in the information notice. Ethics board approval for research sessions.
- Next step / options: Use `europe-west1`. Store no personal data beyond display names. Delete rooms after the game ends.

### OI-017: What is the task card's `hesap` field for?
- Type: question · Severity: low · Status: open · Opened: 2026-12-06 · Milestone: —
- Description: Every task card names an account (`hesap`), but the GDD says a shortcut weakens a random account. The engine follows the GDD (D-013 item 3), so the field is only shown on the card.
- Impact: Thematic mismatch: "pay the rent" by shortcut may weaken the social media account.
- Next step / options: Ask the designer. Changing it is one line in `gorevYap`.

### OI-018: Rule interpretations need the designer's confirmation
- Type: question · Severity: medium · Status: open · Opened: 2026-12-06 · Milestone: M4
- Description: Implementing v0.3 needed eight interpretations where the GDD is silent or ambiguous (D-013).
- Impact: Game feel, and possibly balance (block-all wins more often than in the GDD; see OI-005).
- Next step / options: Send D-013 to the designer before the playtest.

### OI-020: The UI has not been tried on real phones
- Type: risk · Severity: high · Status: open · Opened: 2026-12-06 · Milestone: M4
- Description: Every screen renders in tests, and a full game runs end to end on the emulator with Node clients, but nobody has played in a real browser yet. Layout, touch targets, the wake lock, iOS Safari quirks and reconnects are untested.
- Impact: Blocking bugs may appear only on devices.
- Next step / options: Deploy to Pages, play a full 4-player game on phones (M4), log what breaks here.

### OI-021: Emulator applies our rules only in the default namespace
- Type: tech-debt · Severity: low · Status: accepted · Opened: 2026-12-06 · Milestone: M2
- Description: The Database emulator loads `database.rules.json` only for namespace `oltaya-gelme-234f8-default-rtdb`. A client that connects with `?ns=oltaya-gelme-234f8` gets open rules, so tests silently pass reads that production denies.
- Impact: A rules regression could go unnoticed in a test using the wrong namespace.
- Next step / options: Always use the `-default-rtdb` namespace (as `test/uctanuca.test.ts` and `src/ag/firebase.ts` do). Noted in technical spec §15.

## Closed

### OI-022: Generated messages can be incoherent
- Type: design · Severity: medium · Status: resolved · Opened: 2026-12-07 · Milestone: M4
- Description: The message generator (GDD "Mesaj üretici", `mesajKur` in `src/motor/mesaj.ts`) matches the three cards only on `uygun` (`kurum` / `kisi` / `hepsi`). Within "institution" anything goes, so a parcel company can write "An account opened in your name was used in a fraud investigation" followed by "Track your parcel in your parcel app". Reported in the first friends' playtest.
- Impact: Silly messages break immersion and make some scams trivially obvious for the wrong reason (the mismatch, not the signal the game teaches).
- Next step / options: Add topic tags (`konu`) to the three decks in `veri/build_cards.py` and filter on them in `mesajKur`; or author whole scenarios with a variable sender slot; or blacklist pairs. Any option needs a new D-entry (it deviates from the GDD) and a balance re-check with the simulation.
- Resolution: 2026-12-08: topic tags plus 15 new cards. The builder only combines cards that share a topic, and the build script checks pool sizes and that every registered institution can send both kinds of message. A test draws 20,000 messages and checks every one. Balance re-checked (OI-005). D-014.

### OI-016: Parcel-related cards are not tagged in the data
- Type: tech-debt · Severity: low · Status: resolved · Opened: 2026-12-06 · Milestone: post-midterm
- Description: Mert's ability applies to "kargo bahaneli" (parcel-pretext) messages, but `kartlar.json` had no tag for them. The engine listed B02, B16 (pretexts) and G05, G10, G16 (senders) in `src/motor/mesaj.ts`.
- Impact: Editing card texts could silently change the ability.
- Next step / options: Add a `kargo: true` field in `veri/build_cards.py` and read it in the engine.
- Resolution: 2026-12-08: every message card has a `konu` tag; the ability checks for `kargo` (`kargoMu` in `src/motor/mesaj.ts`). D-014.

### OI-019: Realtime Database was created in test mode
- Type: risk · Severity: high · Status: resolved · Opened: 2026-12-06 · Milestone: M2
- Description: The database was created in test mode, which lets anyone read and write everything for 30 days.
- Impact: The database was empty, so nothing was exposed, but anyone could have written to it.
- Resolution: 2026-12-06: deployed `database.rules.json` (technical spec §10), tested first against the emulator. Unauthenticated reads and writes on the live database return "Permission denied".
