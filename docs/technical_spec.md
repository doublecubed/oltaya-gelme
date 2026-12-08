# Technical specification

This is the implementation specification for the online edition. The game rules, card content and screen behaviour are defined in [GDD.md](../GDD.md) and are not repeated here. This document says **how** they are built. Where this spec deliberately differs from the GDD's "Teknik mimari" (technical architecture) section, the difference is recorded in [decisions.md](decisions.md). Turkish terms are explained in [glossary.md](glossary.md).

Spec version: 0.1 (draft, 2026-12-06)

---

## 1. Scope

### 1.1 In scope for the midterm

- Rules v0.3 for 2–5 players, full mode and lesson mode (*ders modu*), five characters, base decks (GDD "MVP" section).
- Anonymous sign-in, create room, join by code or link or QR, public lobby listing, private rooms.
- Choosing seats and characters in the lobby, starting the game, every phase through to the end-of-week summary (*Hafta Fişi*).
- Client-referee mode on the Spark plan. The code layout must be ready for server-referee mode.
- Reconnecting after a reload or a network drop.

### 1.2 Out of scope for the midterm

- Week themes, the advanced deck, the projector table screen, research logging, the KVKK consent screen, and the pre-test and post-test (all GDD phase 2).
- Cloud Functions or the Blaze plan.
- Voice or text chat. Players are assumed to talk out loud in the same room or over an external call (see [open_issues.md](open_issues.md) OI-001).
- Accounts, profiles, matchmaking by skill.

## 2. Stack and tooling

| Concern | Choice |
|---|---|
| Language | TypeScript (strict) |
| Build | Vite |
| UI | Preact (+ `@preact/signals` for state subscriptions) |
| PWA | Web app manifest + service worker caching static assets; the game requires a network connection |
| Backend | Firebase JS SDK v10+ (modular): `firebase/auth`, `firebase/database` |
| Tests | Vitest; `@firebase/rules-unit-testing` against the Database emulator |
| Lint | ESLint with `no-restricted-imports` for the layer boundaries |
| Hosting | GitHub Pages via a GitHub Actions workflow |
| Bundle budget | < 300 KB gzipped JS+CSS on first load, excluding fonts (GDD) |
| Browsers | iOS Safari 16+, Android Chrome 110+, current desktop Chrome, Firefox, Safari |

## 3. Repository layout

```
src/
  motor/            pure rules engine — no DOM, network, clock or Math.random
    durum.ts          state types (public, private, referee-only)
    eylem.ts          action types and rejection codes
    uygula.ts         uygula(oyun, eylem, kartlar) -> new oyun | rejection; yeniOyun()
    mesaj.ts          message builder (topic-aware), verdict (hüküm), Golden Rule, text rendering
    sahte.ts          fake IBAN / T.C. number / one-time code for message texts (never valid)
    normal.ts         restores the full state shape after a database round trip
    rng.ts            mulberry32; the whole state is one integer
    kartlar.ts        types for kartlar.json + id index
    zamanlama.ts      countdown lengths
  hakem/            referee — pure apart from an injected storage adapter
    hakem.ts          eylemiIsle(): the single entry point (validate, transaction, side effects, receipt)
    depo.ts           storage adapter interface (Depo), receipt/lobby/meta types, veritabaninaHazirla
  ag/               Firebase client wiring
    firebase.ts       app init, emulator switch
    firebaseConfig.ts public web config
    kimlik.ts         anonymous auth
    oda.ts            create/join/leave room, lobby
    kanal.ts          subscriptions, send action, wait for receipt, server clock offset
    varlik.ts         presence (onDisconnect)
    zamanlayici.ts    sends sureDoldu when a deadline passes (host after 250 ms, others after 3 s)
    kalici.ts         name/last-room storage: sessionStorage in emulator mode, else localStorage
    depoIstemci.ts    depoOlustur(db): Depo for the client SDK
    hakemDongusu.ts   hakemDongusu(db, kod): the referee loop, no DOM (also used by the e2e test)
    hostDongusu.ts    hakemBaslat(kod): runs the loop on the host's device, plus wake lock
  ekran/            Preact screens and components
    Giris, Oda, Lobi, Kurulum, Sabah, Gunduz, Aksam, Gece, HaftaFisi   one file per phase
    ortak.tsx         room context, timers, avatar, icons, toasts
    metinler.ts       Turkish UI strings and rejection texts
    yol.ts            hash router
    stil.css          design tokens and styles
    ekran.test.tsx    renders every screen for every player from bot games
  veri/             typed import of /veri/kartlar.json (no copy)
  sim/              bots and game driver for tests and the smoke simulation
test/
  kurallar.test.ts  security rules (emulator)
  uctanuca.test.ts  four Node clients play a full game against the emulator
functions/          (later) Cloud Functions entry + Admin SDK storage adapter
database.rules.json
firebase.json
```

The code uses the Turkish domain names from the GDD (see [decisions.md](decisions.md) D-010). Comments and documentation are in English.

## 4. Firebase project

- Project `oltaya-gelme-234f8` (Spark plan). Realtime Database instance in **`europe-west1`**, the only EU location Realtime Database offers. Anonymous Auth enabled; all other providers disabled.
- The web config lives in [src/ag/firebaseConfig.ts](../src/ag/firebaseConfig.ts) and is committed: it is public by design, and keeping it in code avoids passing secrets to the Pages build. `VITE_USE_EMULATOR=1` switches the client to the emulators.
- Emulator ports are fixed in `firebase.json` (Auth 9099, Database 9000, UI 4000).
- Security rules: `database.rules.json`, deployed with `npm run deploy:rules`.

## 5. Database layout

```
/lobi/{kod}                         public-room index (small, listable)
    ad: string                        display name of the host
    oyuncuSayisi: number
    kapasite: number                  2..5
    mod: 'tam' | 'ders'
    olusturma: number                 server ms
    sonAktivite: number               server ms

/odalar/{kod}
    meta/
        kod: string
        olusturan: uid
        hakemModu: 'istemci' | 'sunucu'
        hakemUid: uid | null          null in server mode
        gorunurluk: 'acik' | 'ozel'   public | private
        asama: 'lobi' | 'oyunda' | 'bitti'
        kapasite: number
        olusturma: number
        semaSurumu: number            data schema version, starts at 1
    uyeler/{uid}/                     written by the member themself
        ad: string                    1..20 chars, trimmed
        katilma: number
        bagli: boolean                presence
        sonGorulme: number
    eylemler/{pushId}/                append-only action queue (also the game log)
        oyuncu: uid
        tur: EylemTuru
        veri: object | null
        baglam: { gun: number, evre: Evre, mesajNo?: number, anahtar?: string }
        zaman: number                 must equal server time (rules)
    islenen/{pushId}/                 receipts, written by referee
        kabul: boolean
        neden?: string                rejection code
        surum: number                 state version after processing
    oyun/                             single node so one transaction covers it
        durum/                        PublicState  — readable by members
        ozel/{uid}/                   PrivateState — readable only by that uid
        hakem/                        RefereeState — readable only by hakemUid
```

Notes:
- `oyun` is updated in **one transaction**, so public, private and referee-only state can never get out of sync. In client mode, the host can read all of `oyun/`. The listeners of other players are narrower (`durum`, their own `ozel`), so they never receive data that isn't theirs.
- The action log lives in `eylemler/`, not inside the state object (deviation from the GDD's `kayit` field; D-007).
- `oyun/durum` exists from room creation (`evre: 'lobi'`). `basla` deals the characters' accounts, words and tasks and moves to `kurulum`.

## 6. State model

**Authoritative source: [src/motor/durum.ts](../src/motor/durum.ts).** This section summarises it. When you change the types, update this summary in the same commit.

| Part | Type | Path | Holds |
|---|---|---|---|
| Public | `Durum` | `oyun/durum` | room settings, day and phase, countdown, index, tasks, day card, tonight's scans, players (accounts, opened Showcase items, Time, readiness, counts), evening order, the active message as everyone may see it, night result, index history, group statistics, result |
| Private | `Ozel` | `oyun/ozel/{uid}` | password words per account, word cards, the two task cards in hand, the target's copy of the active message, the first guess, the hint for a player who was asked ("Sor"), the hidden trace revealed by Verify, guess history (for the Week Receipt) |
| Referee-only | `HakemDurum` | `oyun/hakem` | seed and generator state, task deck, day-card deck, hijack queue, the active message's card ids and true answer |

Notes:
- **Password strength** is 0..3 and a password has `parola + 1` words. Level 0 is "weak" for night scans. A character's first password word comes from their Showcase (pet, team or district), as in the GDD's character cards.
- **Task hand:** each player holds two task cards (the current one and the next, as in the day-screen design) and draws a replacement after doing one.
- **Message text is rendered by the referee** (placeholders filled in) and stored as `MesajMetni`. The target gets it in `ozel`. Everyone else gets it in `durum.aktifMesaj.metin` after the first guess, and never for targeted messages. `MesajMetni.kodBildirimi` (`{kimden, metin}` or `null`) carries the real service's code SMS shown above a code-stealing request (D-014).
- **Result codes:** `durum.aktifMesaj.sonuc` holds codes such as `endeks-1`, `hesapDustu:banka`, `gorev+1`, `yarinEksik`, `bedavaDogrula`, `kelime+1`. The UI turns them into Turkish sentences.
- **Database round trip:** RTDB drops `null`, empty arrays and empty objects. Everything read back from the database goes through `normallestir()` ([src/motor/normal.ts](../src/motor/normal.ts)) before it reaches the engine or the screens.

## 7. Actions

**Authoritative source: [src/motor/eylem.ts](../src/motor/eylem.ts).** All actions have the shape `{ oyuncu, tur, veri, baglam?, zaman }`. The list follows the GDD "Eylemler" section; additions are marked ★ and changes are listed in [decisions.md](decisions.md) D-013.

| `tur` | `veri` | Valid when | Who |
|---|---|---|---|
| `katil` ★ | `{ad}` | stage `lobi`; sender already wrote own `uyeler` entry | joining player |
| `ayril` ★ | — | stage `lobi`; not the host | self |
| `koltukDiz` | `{sira: uid[]}` | `lobi` | host |
| `karakterSec` | `{karakter \| null}` | `lobi`, character not taken | self |
| `ayarla` ★ | `{mod?, kapasite?, sureCarpani?}` | `lobi` | host |
| `basla` | — | `lobi`, 2..5 players, all have characters | host |
| `gorevYap` | `{kart, yol: 'guvenli'\|'kestirme'}` | `gunduz`, card in hand, enough Time; a sharing task opens that Showcase item | self |
| `gorevDegistir` | `{kart}` | `gunduz`, sharing task in hand: it goes to the bottom of the deck | self |
| `kelimeCek` | — | `gunduz`, 1 Time | self |
| `parolaKoy` | `{hesap, kelimeyle, kelime?}` | `gunduz`; costs a word card, a free use, or 1 Time | self |
| `kilitTak` | `{hesap}` | `gunduz`, 1 Time | self |
| `yardimEt` | `{oyuncu, hesap, tur: 'kilit'\|'parola'}` | `gunduz`, 1 Time or a free use | self |
| `kurtar` | `{hesap}` | `gunduz`, account fallen, 2 Time | self |
| `hazirim` | `{deger?: boolean}` | `kurulum`, `sabah`, `gunduz`, `gece`; when all are ready the phase advances | self |
| `ilkTahmin` | `{deger: 'olta'\|'gercek'}` | message step `tahmin` | target |
| `kararaGec` ★ | — | step `tartisma` (end the discussion early) | target |
| `sor` | — | step `tartisma`, not targeted, the sender is a player (`sorulabilir`), not asked yet | target |
| `cevapVer` | `{benYazdim}` | after `sor`, if the answer card says the player picked up | the asked player |
| `karar` | `{deger: 'uy'\|'dogrula'\|'engelle'}` | step `tartisma` or `karar`; `engelle` needs a report token | target |
| `devam` ★ | — | step `mercek` (lens shown) → next message | target or host |
| `evreIlerlet` | — | `kurulum`, `sabah`, `gunduz`, `gece`, or step `mercek` | host |
| `sureDoldu` ★ | `{anahtar}` | key matches `durum.sayac.anahtar` and `zaman >= bitis` | any member |

Evening message steps: `tahmin` (target reads and secretly guesses) → `tartisma` (discussion countdown; "Sor" possible) → `karar` (decision countdown) → `mercek` (truth revealed, result applied) → next message. Timeouts: no guess → discussion starts anyway; discussion → decision step; no decision → Verify; lens → next message.

**Validation by context instead of a global version number (D-006).** Each action may carry `baglam` (day, phase, message number). The referee rejects an action if its `baglam` doesn't match the current state, or if the rules engine rejects it. It does **not** reject an action just because `durum.surum` has moved on. Otherwise, during the day phase, when everyone acts at once, most actions would be rejected for no reason.

**Rejection codes** (`islenen.neden`): `odaDolu`, `yanlisEvre`, `sirasiDegil`, `yetersizZaman`, `gecersizHedef`, `jetonYok`, `eskiBaglam`, `sureDolmadi`, `yetkiYok`, `kuralDisi`, `bilinmeyenEylem`, `oyuncuYok`.

## 8. Referee contract

```ts
// motor/uygula.ts — pure
type Oyun = { durum: Durum; ozel: Record<string, Ozel>; hakem: HakemDurum };
function uygula(oyun: Oyun, eylem: Eylem, kd: KartDizini):
  { kabul: true; oyun: Oyun } | { kabul: false; neden: RedNedeni };

// hakem/depo.ts — implemented twice: client SDK now (ag/depoIstemci.ts), Admin SDK later
interface Depo {
  oyunuGuncelle(kod: string, f: (ham: unknown) => unknown): Promise<{ yazildi: boolean }>;
  metaOku(kod: string): Promise<OdaMeta | null>;
  metaGuncelle(kod: string, alanlar: Partial<OdaMeta>): Promise<void>;
  makbuzYaz(kod: string, eylemId: string, makbuz: Makbuz): Promise<void>;
  lobiYaz(kod: string, kayit: LobiKaydi | null): Promise<void>;
  uyeSil(kod: string, uid: string): Promise<void>;
}

// hakem/hakem.ts
async function eylemiIsle(depo: Depo, kd: KartDizini, kod: string, eylemId: string, ham: unknown):
  Promise<{ makbuz: Makbuz; oyun: Oyun | null }>;
```

Order inside `eylemiIsle`: normalise the raw action → transaction on `oyun` (restore the shape with `normallestir`, apply `uygula`, return the new value or abort) → side effects (`meta.asama`, lobby entry, removing a member when the room is full) → write the receipt. The receipt comes **last** so that a client that sees it also sees the side effects. If the transaction function sees `null` (the local cache isn't loaded yet), it returns `null` unchanged and the database retries with the real value. An exception inside processing produces a rejection receipt with reason `hata` instead of a stuck action.

- `eylemiIsle` is the **only** entry point the host loop (now) and the Cloud Function (later) call.
- It must be **idempotent**. The client loop (`hakemDongusu`) skips actions that already have a receipt in `islenen`; the server version must check the same before calling it, because Cloud Function triggers can fire more than once.
- The host loop processes actions in push-key order, one at a time. The server version may run them concurrently, and the transaction keeps that safe.
- When a client becomes referee (on room creation, page reload or takeover), it first processes every action in `eylemler` that has no receipt yet.

## 9. Host continuity (client-referee mode)

- The host client asks for a Screen Wake Lock during the game, and the lobby shows the warning "keep this tab open".
- If the host reloads, it resumes as referee: the uid is the same, and §8 catch-up processing runs.
- **Cut for the midterm (D-012), kept here for later:** `hakemDevral` (referee takeover). Security rules let a member set `meta.hakemUid` to their own uid if the current referee's `uyeler/{hakemUid}/bagli` is `false` and `sonGorulme` is more than 30 s in the past. The next player in seat order tries first; the others wait an extra 10 s per seat before trying.

## 10. Security rules (outline)

Implemented in `database.rules.json` and tested in [test/kurallar.test.ts](../test/kurallar.test.ts) (`npm run test:rules`, 17 tests against the Database emulator). Everything not listed is denied, including reading the root or `odalar`. Write rules also validate field names and types for `lobi`, `meta` and `uyeler`.

| Path | Read | Write |
|---|---|---|
| `lobi` | any signed-in user | `auth.uid == odalar/{kod}/meta/hakemUid` |
| `odalar/{kod}` (whole room) | — | delete only, by `hakemUid` |
| `odalar/{kod}/meta` | any signed-in user (needed to join by code) | create: when it doesn't exist yet and `olusturan == hakemUid == auth.uid`; update: only `hakemUid` |
| `odalar/{kod}/uyeler/{uid}` | members | `auth.uid == $uid` (create requires `meta/asama == 'lobi'`); `hakemUid` may delete (room full, kick) |
| `odalar/{kod}/eylemler/{id}` | `hakemUid` | create only (no update/delete), `oyuncu == auth.uid`, writer is a member, `zaman == now`, payload ≤ 2 KB |
| `odalar/{kod}/islenen` | members | `hakemUid` |
| `odalar/{kod}/oyun/durum` | members | `hakemUid` |
| `odalar/{kod}/oyun/ozel/{uid}` | `auth.uid == $uid` or `hakemUid` | `hakemUid` |
| `odalar/{kod}/oyun/hakem` | `hakemUid` | `hakemUid` |

Members are users for whom `odalar/{kod}/uyeler/{auth.uid}` exists. In server mode, every "`hakemUid`" in the read and write columns is replaced by "nobody" (the Admin SDK bypasses rules), except reading your own `ozel`.

## 11. Rooms and lobby

- **Code generation:** random 4 characters from `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`. Claim the code with a transaction on `odalar/{kod}/meta` that succeeds only if the node is null. Retry up to 5 times.
- **Join flow:** (1) write own `uyeler/{uid}`, which makes the user a member; (2) push `katil`; (3) the referee adds the player to `durum.oyuncular`, or rejects with `odaDolu` and deletes the `uyeler` entry. Capacity is enforced by the referee because security rules cannot count children. The referee creates `oyun/durum` with `evre: 'lobi'` when the room is created, so seat and character choices are ordinary actions in both referee modes.
- **Join link:** `https://<user>.github.io/<repo>/#/oda/{kod}`, also shown as a QR code (generated on the client).
- **Leaving:** in `lobi`, a member deletes their own `uyeler` entry. During the game, seats are permanent, and an absent player is handled by timeouts.
- **Lobby listing:** query `lobi` ordered by `sonAktivite`, limited to the 50 newest, and hide entries more than 15 minutes old. The referee refreshes `sonAktivite` whenever a player joins.
- **Room end:** at `bitis`, `meta.asama = 'bitti'`. The room stays readable for the end-of-week summary. Lazy cleanup: when a referee creates a new room, it may delete its own previous rooms.

## 12. Time

- Clients read `.info/serverTimeOffset` once they connect and use `serverNow = Date.now() + offset` only to **display** countdowns.
- The referee uses only `eylem.zaman`, which the security rules force to be the server timestamp.
- Every countdown is `{anahtar, bitis}`. `anahtar` is unique per countdown, for example `g2-aksam-m3-tartisma`.
- The host client sends `sureDoldu` automatically when a deadline passes. Other clients send it too if they are still waiting 3 s after the deadline (which covers a slow host). Duplicates are rejected with `eskiBaglam`.
- Accessibility setting: all durations × 1.5 (GDD). It is set per room by the host and stored in `durum`.

## 13. Content data

- `veri/kartlar.json` is the source. It is edited only through `veri/build_cards.py`, never by hand.
- The client imports a typed copy. Its schema version (`surum`, currently `0.3.0`) is checked when the app loads.
- **Topic tags (D-014).** Every sender, pretext and request has `konu: string[]` from `banka, kargo, devlet, sehir, saglik, okul, sosyal, odul, kisi, genel`; `genel` matches any topic. The builder (`mesajKur`, mirrored by `mesaj_uret` in the Python script) draws a sender, then a pretext that fits it (`uygun`) and shares a topic, then a request that fits and shares a topic with both. If a topic filter is empty it falls back to the fit-only filter; the build checks make that unreachable (every sender has ≥ 2 pretexts, every sender + pretext pair ≥ 2 requests, every registered institution can send both a scam and a real message). Mert's ability uses the `kargo` topic.
- **Placeholders.** `{SAG}` (next player's name), `{VITRIN}` (a Showcase value), and since D-014 `{IBAN}`, `{TC}`, `{KOD}`, which the engine fills from the seeded RNG with values that can never be valid (`src/motor/sahte.ts`: IBAN check digits fail mod-97, T.C. numbers fail the checksum). No placeholder may carry a suffix; the build script checks this.
- Message deck sizes are 26 senders / 34 pretexts / 33 requests (GDD: 24 / 30 / 24; D-014).
- In server mode, truth tables (`tablo`, `kanca`, `gizli_iz.dogrulaninca`) move into a server-only file (OI-008).

## 14. UI implementation notes

These follow GDD "Ekranlar" and the [design handoff notes](design_handoff.md):

- Designs are drawn for a 390 × 844 screen. Leave the safe areas with `env(safe-area-inset-*)`. Don't draw the device frame or status bar.
- On screens wider than 600 px, centre the phone-sized layout. A real desktop layout is an open issue (OI-007).
- Fonts are self-hosted: Inter for the screens that imitate a phone, Fraunces and IBM Plex Sans for the game's own screens. Latin and Latin-ext subsets only.
- Never attach a Turkish suffix to a variable name in UI strings. Write "Sıra sende, Elif" ("Your turn, Elif"), not "Elif'in sırası" ("Elif's turn").
- Body text is at least 16 px, strip text 17 px, with text scaling up to 130%. Honour `prefers-reduced-motion`. The lens opens with a tap ("Öğrenmek için tıkla", D-014), plus a text button.
- **Colour meaning (D-014):** red means olta, green means gerçek, nothing else uses them. Decision buttons: Uy green, Doğrula grey, Engelle ve bildir red, each with an icon. General calls to action are ink (`btn koyu`).
- **Other players' phones** (the table view and the lens for non-targets) sit inside a "screen share" / "screenshot" frame (`PaylasimCercevesi`), so they never look like your own messages.
- Character portraits and Showcase icons are SVG drawn in code (`src/ekran/gorseller.tsx`).

## 15. Testing

| Level | What | Tooling |
|---|---|---|
| Engine unit | Every action, valid and invalid | Vitest |
| Determinism | Same seed and actions → same final state (deep equal) | Vitest |
| Smoke simulation (midterm, D-012) | Random bots finish many games without breaking invariants; careful/obey/verify/block bots report win rates | Vitest + `src/sim/` |
| Simulation parity (deferred, OI-005) | Win rate per strategy over 1,000 games within 3 points of `referans/sim.py` | Vitest + `src/sim/` |
| Referee | `eylemiIsle` with an in-memory `Depo`: idempotency, receipts, catch-up | Vitest |
| Security rules | The table in §10, including negative cases | `@firebase/rules-unit-testing` + emulator |
| Integration | Four Node clients play a full game against the emulator (`test/uctanuca.test.ts`). The test must use the namespace `oltaya-gelme-234f8-default-rtdb`: the emulator applies our rules only there | Vitest + emulator (`npm run test:rules`) |
| Screens | Every phase screen renders for every player, from states of three bot games (`src/ekran/ekran.test.tsx`, server-side rendering) | Vitest + preact-render-to-string |
| Device | iOS Safari, Android Chrome, one low-end Android; campus Wi-Fi; host tab backgrounded | Manual checklist |

## 16. Non-functional requirements

- An accepted action shows up on other clients in under 500 ms on a normal network (client mode).
- Data per full 5-player game: measured in M2. The target is under 5 MB per client.
- Free-tier limits: up to 100 simultaneous connections on Spark, so about 20 concurrent 5-player games. That's enough for the course.
