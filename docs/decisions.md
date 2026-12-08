# Decision log

One entry per decision that shapes the project. Add new entries at the bottom, and never delete one. If a decision changes, add a new entry that supersedes the old one, and set the old entry's status to `Superseded by D-xxx`.

**Status values:** `Proposed` (written down, awaiting team confirmation) · `Accepted` · `Superseded by D-xxx`

Template:

```
## D-xxx: Title
- Date: YYYY-MM-DD · Status: …
- Context: why a decision was needed
- Decision: what we chose
- Consequences: what follows, including what we give up
- GDD deviation: yes/no (if yes, which GDD section)
```

---

## D-001: Static frontend on GitHub Pages
- Date: 2026-12-06 · Status: Accepted
- Context: The game is a client-side app. We want free hosting with HTTPS.
- Decision: Build with Vite and deploy the static output to GitHub Pages through GitHub Actions.
- Consequences: Hash routing is required (`/#/oda/K7XM`), because Pages cannot rewrite paths. If the repository is private, Pages needs a paid GitHub plan (OI-012).
- GDD deviation: no (the GDD doesn't name a host).

## D-002: Firebase Realtime Database as the backend
- Date: 2026-12-06 · Status: Accepted
- Context: The GDD leaves the realtime service open (it suggests Supabase, with Firebase as an alternative). We need rooms, a lobby, presence, private per-player data and server time.
- Decision: Firebase with Anonymous Auth and the Realtime Database. We chose RTDB over Firestore because it is billed by bandwidth rather than per read, has lower latency, and supports `onDisconnect` presence and `.info/serverTimeOffset` directly.
- Consequences: Spark plan limit of 100 simultaneous connections (OI-011). Security rules carry most of the integrity guarantees in client mode.
- GDD deviation: no (Firebase is listed as an acceptable alternative).

## D-003: Client-hosted referee now, server-ready design
- Date: 2026-12-06 · Status: Accepted
- Context: This is a midterm project, and the public launch can wait. We want to stay on the free Spark plan, which has no Cloud Functions, and still be able to move the game logic to Cloud Functions later.
- Decision: The room creator's browser runs the referee (`hakem/`). The referee is written against a storage adapter and holds no timers, so a Cloud Function can run the same code unchanged. A room flag `meta.hakemModu` selects `istemci` (client) or `sunucu` (server).
- Consequences: In client mode the host can read hidden data, and the game pauses if the host's tab sleeps (OI-003, OI-004). Migration steps are listed in architecture.md §6.
- GDD deviation: no (the GDD already makes the host the referee).

## D-004: Clients only append actions to a queue
- Date: 2026-12-06 · Status: Accepted
- Context: For D-003 to work, clients must not care where the referee runs.
- Decision: All players, the host included, write only to `odalar/{kod}/eylemler`. Only the referee writes game state and receipts.
- Consequences: The host's own actions go through the database as well, which adds a small delay. The queue doubles as the game log.
- GDD deviation: no.

## D-005: Timeouts are actions judged by server timestamps
- Date: 2026-12-06 · Status: Accepted
- Context: A Cloud Function can't hold a timer, and a host-side `setTimeout` wouldn't survive the move to the server.
- Decision: Countdowns are stored as deadlines. When one expires, any client may send `sureDoldu {anahtar}`. The referee accepts it only if the action's server timestamp is past the deadline.
- Consequences: Every countdown needs a unique key. Duplicate timeout actions are expected and rejected harmlessly.
- GDD deviation: no (the GDD already sends end times rather than durations).

## D-006: Validate actions by context, not by a global version number
- Date: 2026-12-06 · Status: Accepted
- Context: The GDD says that when two actions target the same `surum`, the first wins and the second is rejected. During the day phase everyone acts at once, so that rule would reject most legitimate actions.
- Decision: Actions carry `baglam` (day, phase, message number, countdown key). The referee rejects them only if that context is stale or the rules forbid the action. `surum` is still incremented, but only for clients to detect changes.
- Consequences: Two actions that are each valid on their own can both be applied. The rules engine must make sure that, applied in either order, they still give a legal state (for example, the "first help of the day" bonus is applied only once).
- GDD deviation: **yes**, GDD "Teknik mimari → Hakem ve senkronizasyon".

## D-007: The action log lives in the queue, not in the state
- Date: 2026-12-06 · Status: Accepted
- Context: The GDD's `GameState.kayit: Eylem[]` would grow with every action and be re-sent to every client on every update.
- Decision: `odalar/{kod}/eylemler` together with `islenen` is the log. To replay a game, take the accepted actions in push-key order.
- Consequences: Smaller state updates.
- GDD deviation: **yes**, GDD "Durum modeli".

## D-008: Anonymous Auth as player identity
- Date: 2026-12-06 · Status: Accepted
- Context: Players must not need accounts, but security rules need a stable identity, and reconnecting needs it to survive a page reload.
- Decision: Firebase Anonymous Auth. The uid is the player id.
- Consequences: Switching browser or device means a new uid, so the player can't get their seat back in that case (OI-010).
- GDD deviation: no (it replaces the GDD's "join key in local storage" with the same idea).

## D-009: Online scope assumes players can talk to each other
- Date: 2026-12-06 · Status: Accepted
- Context: The GDD is designed for players at one table: messages are read aloud, the table discusses them, and there is a silent rule for targeted messages. The online edition removes the shared table.
- Decision: For the midterm, the game assumes players are in the same room or on an external voice call. There is no in-app chat or voice. The public lobby is built but not promoted.
- Consequences: Playing with strangers from the lobby is not a supported experience yet (OI-001).
- GDD deviation: **yes**, GDD "Oturum modeli" (players at one table → players online).

## D-010: Keep the GDD's Turkish identifiers in code
- Date: 2026-12-06 · Status: Accepted
- Context: The GDD, the card data and the reference simulation all use Turkish names (`motor`, `durum`, `eylem`, `hakem`, `endeks`…).
- Decision: Code uses the same Turkish domain names, so the GDD, `kartlar.json` and the code map one-to-one. Comments and documentation are in English. [glossary.md](glossary.md) maps the terms.
- Consequences: Readers who don't speak Turkish need the glossary.
- GDD deviation: no.

## D-011: Project documentation in English
- Date: 2026-12-06 · Status: Accepted
- Context: The design package is in Turkish. The project is a graduate course deliverable.
- Decision: New project documents (`README.md`, `docs/*`) are written in English. The GDD and card texts stay in Turkish, and the game's UI language is Turkish.
- GDD deviation: no.

## D-012: Compressed three-day schedule and scope cuts
- Date: 2026-12-06 · Status: Accepted
- Context: The midterm deadline is 9 December 2026, three days after M0. A single developer (Claude) writes the code. The M1–M5 plan was a cut-down version of the GDD's 9-week roadmap and doesn't fit.
- Decision: 6 Dec: scaffold and rules engine. 7 Dec: Firebase layer, deploy, first screens. 8 Dec: remaining screens and a full game on real phones. 9 Dec: buffer. Cut or reduced: (1) the 1,000-game parity check against `sim.py` is replaced by a smoke simulation (OI-005 stays open); (2) referee takeover (`hakemDevral`) is cut, though a reloading host still resumes; (3) no offline service worker; (4) security-rule tests cover a core set only.
- Consequences: The engine's balance is only sanity-checked, not verified. These items return in the post-midterm backlog.
- GDD deviation: yes, GDD "MVP, yol haritası ve test planı" (roadmap and test plan).

## D-013: Rule interpretations where the GDD is silent or ambiguous
- Date: 2026-12-06 · Status: Accepted (pending designer confirmation, OI-018)
- Context: Implementing rules v0.3 needed decisions that the GDD and `kartlar.json` don't pin down.
- Decision:
  1. **Task hand:** each player holds two task cards (as in design screen 03) and draws a replacement after doing one. There is no separate "Paylaş" (share) action: doing a sharing task opens that Showcase item. If the character has no value for that item (Nermin has no school), the task is done without opening anything. A Showcase item opened twice counts once in the bag.
  2. **Passwords:** strength 0..3, with `strength + 1` words. Level 0 is weak. The first word comes from the character's Showcase (pet, else team, else district).
  3. **Shortcut:** the account that is unlocked and weakened is chosen at random among the player's non-fallen accounts (GDD), not taken from the task card's `hesap` field.
  4. **Hijack message:** when an account falls, the player's name joins a queue. The next message sent to another player comes from that name on WhatsApp with "new number", using pretext B08 and a money request (I05, I07 or I09). It is always a scam and is not targeted. Asking ("Sor") goes to the hijacked player, whose truthful answer is "I didn't write it". Recovering all of a player's accounts removes them from the queue.
  5. **Asking:** "Sor" is allowed when the sender is a player (the `{SAG}` player or a hijacked player), not for targeted messages, at most once per message. The asked player sees the truth privately and answers with a button.
  6. **Evening steps:** reading and the first guess are one step (`tahmin`); `sesliOkudum` is dropped. A decision requires a guess or the guess timeout. The target may end the discussion early (`kararaGec`). The lens step ends with `devam` or a timeout. The hidden trace is shown only after Verify (GDD).
  7. **Characters:** Deniz's 45 s and Nermin's free Verify use the message channel (`kanal`). Mert's extra word applies to pretexts B02 and B16 and senders G05, G10 and G16 (OI-016; since D-014, any card with the `kargo` topic). Day card D07 gives +2 for the evening's first blocked scam.
  8. **Endings:** the index is clamped to 0..12. Reaching 0 ends the game at once (at a decision or at night). After the last night the group wins if the task target is reached.
- Consequences: Each interpretation is easy to change in `src/motor/uygula.ts` if the designer disagrees.
- GDD deviation: interpretations, not deviations; item 1 merges the GDD's `paylas` action into `gorevYap`, and item 6 removes `sesliOkudum` and `mercekAc`.

## D-014: Changes from the first playtest (team feedback and coherent messages)
- Date: 2026-12-08 · Status: Proposed (asked for by the team; designer to confirm with OI-018)
- Context: The first friends' playtest (7 Dec) showed incoherent messages (OI-022), and the team listed eight problems ([oltaya-gelme-feedback.md](oltaya-gelme-feedback.md)).
- Decision:
  1. **Coherent messages:** sender, pretext and request must share a topic (`konu`); see technical spec §13. New cards fill the topics that became thin: senders G28 Instagram (registered) and G29 Instagram Destek (imitation); pretexts B31–B34 (health, social, parcel); requests I27–I35 (a scam and a safe request for school, health, city, parcel, bank, social, prize). Deck sizes become 26 / 34 / 33. The optional "mismatch is a scam signal" idea is not built.
  2. **Fake personal data:** messages show generated IBANs, T.C. numbers and codes that can never be valid (IBAN check digits fail mod-97, T.C. numbers fail the checksum). Code-stealing requests come with the real service's code SMS ("Doğrulama kodunuz … Bu kodu kimseyle paylaşmayın.").
  3. **Evening order:** the target reads the message alone and guesses first; then it appears on everyone's screen (GDD: the target reads it aloud, then guesses). Other players see it inside a "screen share" frame, and the lens for non-targets as a "screenshot".
  4. **First guess:** two large buttons under the message instead of a keyboard suggestion bar; the decorative keyboard is removed.
  5. **Lens:** a neutral frosted layer with a big lens and "Öğrenmek için tıkla", opened with a tap (GDD: red layer, press and hold).
  6. **Colours:** red only for olta, green only for gerçek. Decision buttons: Uy green, Doğrula grey, Engelle ve bildir red (GDD: Uy red, Doğrula blue, Engelle black). Result rows use ▲/▼ instead of colour; general buttons are ink. Colour-blind safety: every decision button also has an icon and a label, and the stamp says OLTA / GERÇEK in words (GDD accessibility note on red-green contrast).
  7. **Pictures:** SVG portraits for the five characters and icons for the six Showcase items.
- Consequences: Olta rate 64.4% → 66.2% (target 55–68%). Smoke simulation, 300 games × 4 players: careful 84% (was 82%), block-all 59% (55%), verify-all 12% (11%), obey-all 0%. Closes OI-016 and OI-022.
- GDD deviation: yes, items 1 (card counts, generator), 3, 4, 5 and 6 (GDD "Kurallar → Akşam", "Ekranlar", "Görsel dil").
