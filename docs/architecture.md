# Architecture

This document describes the components of the online edition and how data moves between them. Exact paths, types and rules are in [technical_spec.md](technical_spec.md). The reasons behind each choice are in [decisions.md](decisions.md).

## 1. Goals that shape the architecture

1. **Online play.** Players are on different devices and possibly in different places. They create or join rooms by code, or from a public lobby.
2. **No paid backend for now.** Everything must run on Firebase's free Spark plan, which means no Cloud Functions.
3. **Server-ready.** Game logic must be able to move into Cloud Functions later with no change to client code and only small changes to configuration.
4. **Rules fidelity.** The TypeScript engine must reproduce the reference simulation ([referans/sim.py](../referans/sim.py)) within 3 percentage points of win rate per strategy.
5. **Hidden information stays hidden from other players.** A player's password words, word cards and targeted messages are never sent to other players' devices.

## 2. System overview

```
┌──────────────────────── GitHub Pages (static) ───────────────────────┐
│  index.html + JS bundle + kartlar.json + fonts + images (PWA)        │
└───────────────────────────────────────────────────────────────────────┘
          │ loads                                   │ loads
┌─────────▼──────────┐                   ┌──────────▼─────────┐
│  Player client     │                   │  Host client       │
│  ekran/  (UI)      │                   │  ekran/  (UI)      │
│  ag/     (network) │                   │  ag/     (network) │
│                    │                   │  hakem/  (referee) │◀─ runs only in
│                    │                   │  motor/  (rules)   │   client-referee mode
└─────────┬──────────┘                   └──────────┬─────────┘
          │  Firebase JS SDK (WebSocket, long-poll fallback)
┌─────────▼───────────────────────────────────────────▼─────────┐
│  Firebase                                                      │
│   Anonymous Auth          (stable uid per browser)             │
│   Realtime Database       (lobby, rooms, action queue, state)  │
│   Security Rules          (who may read/write which path)      │
│   [later] Cloud Functions (referee in server mode)             │
└────────────────────────────────────────────────────────────────┘
```

## 3. Code layers

| Layer | Folder | Depends on | Must not touch |
|---|---|---|---|
| Rules engine | `src/motor/` | `kartlar.json` types only | DOM, network, Firebase, `Date.now`, `Math.random` |
| Referee | `src/hakem/` | `motor/`, a small storage adapter interface | DOM, the Firebase *client* SDK directly, `Date.now`, `Math.random` |
| Network | `src/ag/` | Firebase client SDK, `hakem/` (only to start the host referee loop) | DOM |
| Screens | `src/ekran/` | Preact, `ag/` (subscriptions and sending actions), read-only `motor/` types and helpers | Firebase directly |
| Data | `src/veri/` | — | — |
| Cloud Functions (later) | `functions/` | `motor/`, `hakem/`, Firebase Admin SDK | DOM |

`motor/` and `hakem/` must run under both Node and the browser. Node is needed for tests, for the CI simulation, and later for Cloud Functions. Lint rules enforce these import boundaries.

## 4. The referee pattern

### 4.1 One rule: clients only append actions

No client writes game state. Every player, the host included, sends each action the same way:

```
push  rooms/{kod}/eylemler/{pushId}  ← { oyuncu: uid, tur, veri, baglam, zaman: SERVER_TIMESTAMP }
```

The **referee** is the only thing that writes game state. It:

1. receives a new action from the queue,
2. runs a database **transaction** on the room's game node (`rooms/{kod}/oyun`),
3. calls the pure function `hakemle(oyun, eylem)`, which validates the action and returns either a rejection or the new public, private and referee-only state,
4. writes the result together with a receipt (`islenen/{pushId}`), so the sender's UI knows whether the action was accepted.

### 4.2 Where the referee runs

| | Client-referee mode (now) | Server-referee mode (later) |
|---|---|---|
| Firebase plan | Spark (free) | Blaze (pay as you go) |
| Who runs `hakem/` | The browser listed as `meta.hakemUid`, normally the room creator | A Cloud Function triggered when an action is created (`onValueCreated`) |
| Writes allowed by security rules | `hakemUid` may write `oyun/*`, `islenen/*`, the lobby entry | Only the Admin SDK writes these; client write access is removed |
| Who can read the `hakem` node (seed, decks, true answers) | The host | Nobody but the server |
| If the host's tab sleeps | The game pauses until it returns, or until another player takes over as referee (optional, see technical spec §9) | Not an issue |
| Room flag | `meta.hakemModu = "istemci"` | `meta.hakemModu = "sunucu"` |

The player clients behave the same way in both modes. They push actions, listen to `oyun/durum`, `oyun/ozel/{own uid}` and `islenen`, and render.

### 4.3 Data flow of one action

```
Player taps "Kilit tak (banka)"
  → ag.gonder({tur:'kilitTak', veri:{hesap:'banka'}, baglam:{gun:2, evre:'gunduz'}})
  → RTDB push to eylemler/
  → referee notified (host listener, or later Function trigger)
  → transaction(oyun): hakemle(oyun, eylem)
        valid?   → new durum (+ozel, +hakem), surum+1
        invalid? → unchanged; receipt says why
  → write islenen/{pushId}
  → all clients' listeners on oyun/durum fire → screens re-render
```

### 4.4 Time and timeouts

- Every action carries a **server timestamp** set by Firebase. The referee judges time only by the action's server timestamp. It never reads the local clock.
- Countdowns are stored as **deadlines** (`sayacBitis`, server-time milliseconds). Clients compute the remaining time using `.info/serverTimeOffset`, so every device shows the same countdown.
- **A timeout is an action.** When a deadline passes, any client in the room may push `sureDoldu {anahtar}`. The referee accepts it only if the action's server timestamp is at or after the deadline and the key matches the current countdown. The default outcomes then apply: an unanswered message counts as "Verify", and an inactive player counts as "Ready". No part of the design relies on a running timer inside the referee, and that is what lets it work as a stateless Cloud Function later.

### 4.5 Determinism

All randomness comes from one seeded generator (mulberry32). Its seed and position are stored in the `hakem` node. Replaying the same seed and the same accepted actions in the same order gives the same game. The action queue is the game log. Determinism is what makes replay debugging and the simulation comparison possible, and it lets the future research log be generated after the fact.

## 5. Rooms, lobby and presence

- **Room code:** 4 characters from a 32-character alphabet with no `0`, `O`, `1` or `I` (about 1M codes). It is claimed with a transaction so two rooms never get the same code.
- **Private room:** reachable only by its code or QR link (`/#/oda/K7XM`).
- **Public room:** also listed under `lobi/{kod}`. That node is a small index, so the lobby screen doesn't download whole rooms. Only the referee writes it, and it removes the room when the game starts or the room closes.
- **Presence:** each client keeps `uyeler/{uid}/bagli` updated using `onDisconnect()`. The UI uses it to show connection dots. The rules engine doesn't depend on it, because disconnects are already handled by timeouts.
- **Reconnect:** Anonymous Auth keeps the same uid in the same browser. When the page reloads, the player rejoins the same seat and the database listeners resend the current state. Nothing has to be resent by hand.
- **Stale rooms:** without scheduled functions, cleanup is lazy. When the lobby is opened, the client ignores listings that have had no activity for more than N minutes. The referee deletes its own room when the game ends. A real cleanup job comes with the Blaze plan.

## 6. Migration to server-referee mode

These are the steps for when the Blaze plan is enabled. Nothing in `src/ekran/` or the player-side part of `src/ag/` changes.

1. Add `functions/index.ts`: an `onValueCreated('rooms/{kod}/eylemler/{id}')` trigger that loads the room, calls the same `hakemle`, and commits through the same transaction helper, using an Admin SDK storage adapter.
2. Bundle it with esbuild, which avoids workspace symlink problems when deploying functions, and deploy to the same region as the database.
3. New rooms get `meta.hakemModu = "sunucu"` and `hakemUid = null`. The host client skips starting its referee loop.
4. Security rules: remove client write access to `oyun/*`, `islenen/*` and `lobi/*`, and remove host read access to `oyun/hakem`.
5. Split `kartlar.json` into public card text and server-only truth tables, so the answers are no longer shipped to browsers (see open issues).
6. Optionally add a scheduled function to clean up stale rooms.

Before paying, all of this can be tested locally, because the Firebase Emulator Suite runs Functions on the Spark plan.

## 7. Deployment and environments

| Environment | Frontend | Backend |
|---|---|---|
| Local development | `npm run dev:emu` (Vite in `emulator` mode, also served on the LAN) | Firebase Emulator Suite (`npm run emulators`: Auth, Database, and Functions later). In emulator mode each browser tab is a separate player (session-scoped auth and storage) |
| Production | GitHub Pages, deployed by `.github/workflows/deploy.yml` on push to `main` (lint, test, build with `VITE_BASE=/<repo>/`, Pages upload) | One Firebase project (`oltaya-gelme-234f8`), Spark plan, Realtime Database in `europe-west1`. Security rules are deployed by hand with `npm run deploy:rules` |

- Routing is **hash-based** because GitHub Pages cannot rewrite paths.
- The Firebase web config is public by design and committed in `src/ag/firebaseConfig.ts`. Protection comes from the security rules (and later App Check), not from keeping the config secret.

## 8. Known architectural trade-offs (client-referee mode)

- The host can read the seed and the true answers. We accept this for a course project with known players.
- `kartlar.json`, truth tables included, ships with the client, so a determined player can work out the answers. We accept this for now and fix it at migration.
- If the host's tab is backgrounded on a phone, the game pauses. This is mitigated by the Screen Wake Lock API, a warning in the lobby, and optional referee takeover.

All of these are tracked in [open_issues.md](open_issues.md).
