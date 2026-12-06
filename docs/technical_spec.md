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
    eylem.ts          action types and validation
    uygula.ts         (state, action, rng) -> new state
    mesaj.ts          message builder and verdict (hüküm)
    aksam.ts          evening draw order
    gece.ts           night scan
    rng.ts            mulberry32, serialisable position
    kartlar.ts        typed loader for kartlar.json
  hakem/            referee — pure apart from an injected storage adapter
    hakemle.ts        hakemle(oyun, eylem) -> Sonuc
    depo.ts           storage adapter interface + transaction helper
    zaman.ts          deadline and timeout logic
  ag/               Firebase client wiring
    firebase.ts       app init, emulator switch
    kimlik.ts         anonymous auth
    oda.ts            create/join/leave room, lobby
    kanal.ts          subscriptions, send action, receipts
    varlik.ts         presence (onDisconnect)
    hostDongusu.ts    starts the referee loop when this client is hakemUid
    depoIstemci.ts    storage adapter for the client SDK
  ekran/            Preact screens and components
  veri/             kartlar.json (copied from /veri at build time)
  sim/              TypeScript port of the reference simulation strategies (tests/CI only)
functions/          (later) Cloud Functions entry + Admin SDK storage adapter
database.rules.json
firebase.json
```

The code uses the Turkish domain names from the GDD (see [decisions.md](decisions.md) D-010). Comments and documentation are in English.

## 4. Firebase project

- One project. Realtime Database instance in **`europe-west1`**. Anonymous Auth enabled; all other providers disabled.
- Emulator ports are fixed in `firebase.json` so every team member uses the same ones.
- `VITE_FIREBASE_*` environment variables hold the web config, and `VITE_USE_EMULATOR=1` switches the client to the emulators.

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

This is based on the GDD "Durum modeli" (state model) section, split into three parts.

```ts
type Evre = 'lobi' | 'kurulum' | 'sabah' | 'gunduz' | 'aksam' | 'gece' | 'bitis';
type HesapTuru = 'eposta' | 'banka' | 'sosyal';
type Hesap = { tur: HesapTuru; parola: 0 | 1 | 2 | 3; kilit: boolean; dustu: boolean };

type OyuncuAcik = {                    // public part of a player
  id: string;                          // = Firebase uid
  ad: string; koltuk: number; karakter: string;
  hesaplar: Hesap[]; vitrin: string[]; // opened showcase categories
  kestirme: number; yarinEksik: number; sessizAksam: number;
  zaman: number; hazir: boolean;       // day-phase budget and readiness
  kelimeSayisi: number;                // count only; the words themselves are private
};

type MesajAcik = {                     // what everyone may see right now
  no: number; hedef: string;
  hedefli: boolean;
  seritler?: { gonderen: string; bahane: string; istek: string }; // ids; omitted while targeted/unread
  adim: 'kur' | 'tahmin' | 'tartisma' | 'karar' | 'mercek' | 'sonuc';
  karar?: 'uy' | 'dogrula' | 'engelle';
  olta?: boolean;                      // revealed only from 'mercek' on
  soruldu?: { cevap: 'acti' | 'ulasilamadi'; benYazdim?: boolean };
};

type PublicState = {
  surum: number; mod: 'tam' | 'ders';
  gun: number; evre: Evre;
  sayac?: { anahtar: string; bitis: number };   // deadline in server ms
  endeks: number; gorev: number; gorevHedefi: number;
  gunKarti?: string; taramalar: string[];
  oyuncular: OyuncuAcik[];                       // in seat order
  aksamSirasi: string[]; aktifMesaj?: MesajAcik;
  bildirJetonu: number; gunlukYardimKullanildi: boolean;
  sonuc?: 'kazandi' | 'kaybetti';
  ozet?: HaftaFisi;                              // filled at 'bitis'
};

type PrivateState = {                  // per player
  parolaKelimeleri: Record<HesapTuru, string[]>;
  kelimeKartlari: string[];
  eldekiGorevler: string[];            // task card ids
  aktifMesajMetni?: { gonderen: string; bahane: string; istek: string; vitrin?: string }; // the target's own copy
  ilkTahmin?: 'olta' | 'gercek';
  ilkTahminGecmisi: { gun: number; dogru: boolean; tur: string }[];
};

type RefereeState = {
  tohum: number; rngKonum: number;     // seed + generator position
  desteler: Record<string, string[]>;  // shuffled remaining deck ids
  torba: string[];                     // token bag
  aktifMesajGercek?: { olta: boolean; gizliIz?: string };
};
```

The exact fields are finished during M1. Any change here must be reflected in this section.

## 7. Actions

All actions have the shape `{ oyuncu, tur, veri, baglam, zaman }`. The list comes from the GDD "Eylemler" section, plus the additions marked ★.

| `tur` | `veri` | Valid when | Who |
|---|---|---|---|
| `katil` ★ | `{ad}` | stage `lobi`; sender already wrote own `uyeler` entry | joining player |
| `ayril` ★ | — | stage `lobi` | self |
| `koltukDiz` | `{sira: uid[]}` | `lobi` | host |
| `karakterSec` | `{karakter}` | `lobi`, character not taken | self |
| `ayarla` ★ | `{mod, gorunurluk, kapasite}` | `lobi` | host |
| `basla` | — | `lobi`, 2..5 players, all have characters | host |
| `gorevYap` | `{kart, yol: 'guvenli'\|'kestirme'}` | `gunduz`, enough Zaman | self |
| `paylas` | `{kart}` | `gunduz`, task requires sharing | self |
| `gorevDegistir` | `{kart}` | `gunduz`, task requires sharing | self |
| `kelimeCek` | — | `gunduz`, 1 Zaman | self |
| `parolaKoy` | `{hesap, kelimeyle: boolean}` | `gunduz` | self |
| `kilitTak` | `{hesap}` | `gunduz` | self |
| `yardimEt` | `{oyuncu, hesap, tur: 'kilit'\|'parola'}` | `gunduz` | self |
| `kurtar` | `{hesap}` | `gunduz`, account fallen | self |
| `hazirim` | — | `gunduz` | self |
| `sesliOkudum` | — | `aksam`, step `kur` | message target |
| `ilkTahmin` | `{deger}` | step `tahmin` | target |
| `sor` | — | step `tartisma`, sender is the `{SAG}` player | target |
| `cevapVer` | `{benYazdim}` | after `sor` | the asked player |
| `karar` | `{deger}` | step `karar`, report token available for `engelle` | target |
| `mercekAc` | — | step `mercek` | target |
| `evreIlerlet` | — | phases the host advances (GDD "Oyun akışı") | host |
| `sureDoldu` ★ | `{anahtar}` | `zaman >= durum.sayac.bitis` and key matches | any member |
| `hakemDevral` ★ | — | optional; see §9 | any member |

**Validation by context instead of a global version number (D-006).** Each action carries `baglam` (day, phase, message number, countdown key). The referee rejects an action if its `baglam` doesn't match the current state, or if the rules engine rejects it. It does **not** reject an action just because `durum.surum` has moved on. Otherwise, during the day phase, when everyone acts at once, most actions would be rejected for no reason.

**Rejection codes** (`islenen.neden`): `odaDolu`, `yanlisEvre`, `sirasiDegil`, `yetersizZaman`, `gecersizHedef`, `jetonYok`, `eskiBaglam`, `sureDolmadi`, `yetkiYok`, `kuralDisi`.

## 8. Referee contract

```ts
// hakem/hakemle.ts — pure
type Oyun = { durum: PublicState; ozel: Record<string, PrivateState>; hakem: RefereeState };
type Sonuc =
  | { kabul: true;  oyun: Oyun }
  | { kabul: false; neden: RedNedeni };
function hakemle(oyun: Oyun | null, uyeler: Record<string, Uye>, eylem: Eylem, kartlar: Kartlar): Sonuc;

// hakem/depo.ts — implemented twice: client SDK now, Admin SDK later
interface Depo {
  oyunuGuncelle(kod: string, f: (oyun: Oyun | null) => Oyun | undefined): Promise<{ yazildi: boolean; oyun: Oyun | null }>;
  uyeleriOku(kod: string): Promise<Record<string, Uye>>;
  makbuzYaz(kod: string, eylemId: string, makbuz: Makbuz): Promise<void>;
  lobiGuncelle(kod: string, kayit: LobiKaydi | null): Promise<void>;
}
async function eylemiIsle(depo: Depo, kod: string, eylemId: string, eylem: Eylem): Promise<void>;
```

- `eylemiIsle` is the **only** entry point the host loop (now) and the Cloud Function (later) call.
- It must be **idempotent**: if `islenen/{eylemId}` already exists, it returns without doing anything. Cloud Function triggers can fire more than once.
- The host loop processes actions in push-key order, one at a time. The server version may run them concurrently, and the transaction keeps that safe.
- When a client becomes referee (on room creation, page reload or takeover), it first processes every action in `eylemler` that has no receipt yet.

## 9. Host continuity (client-referee mode)

- The host client asks for a Screen Wake Lock during the game, and the lobby shows the warning "keep this tab open".
- If the host reloads, it resumes as referee: the uid is the same, and §8 catch-up processing runs.
- **Optional (stretch goal for the midterm):** `hakemDevral` (referee takeover). Security rules let a member set `meta.hakemUid` to their own uid if the current referee's `uyeler/{hakemUid}/bagli` is `false` and `sonGorulme` is more than 30 s in the past. The next player in seat order tries first; the others wait an extra 10 s per seat before trying.

## 10. Security rules (outline)

`database.rules.json` must implement the following. It is tested with `@firebase/rules-unit-testing`.

| Path | Read | Write |
|---|---|---|
| `lobi` | any signed-in user | `auth.uid == odalar/{kod}/meta/hakemUid` |
| `odalar/{kod}/meta` | any signed-in user (needed to join by code) | create: when it doesn't exist yet and `olusturan == auth.uid`; update: only `hakemUid` (and `hakemDevral` per §9) |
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
- In server mode, truth tables (`tablo`, `kanca`, `gizli_iz.dogrulaninca`) move into a server-only file (OI-008).

## 14. UI implementation notes

These follow GDD "Ekranlar" and the [design handoff notes](design_handoff.md):

- Designs are drawn for a 390 × 844 screen. Leave the safe areas with `env(safe-area-inset-*)`. Don't draw the device frame or status bar.
- On screens wider than 600 px, centre the phone-sized layout. A real desktop layout is an open issue (OI-007).
- Fonts are self-hosted: Inter for the screens that imitate a phone, Fraunces and IBM Plex Sans for the game's own screens. Latin and Latin-ext subsets only.
- Never attach a Turkish suffix to a variable name in UI strings. Write "Sıra sende, Elif" ("Your turn, Elif"), not "Elif'in sırası" ("Elif's turn").
- Body text is at least 16 px, strip text 17 px, with text scaling up to 130%. Honour `prefers-reduced-motion`. Provide a button alternative to the press-and-hold lens.

## 15. Testing

| Level | What | Tooling |
|---|---|---|
| Engine unit | Every action, valid and invalid | Vitest |
| Determinism | Same seed and actions → same final state (deep equal) | Vitest |
| Simulation parity | Win rate per strategy over 1,000 games within 3 points of `referans/sim.py` | Vitest + `src/sim/`, run in CI |
| Referee | `eylemiIsle` with an in-memory `Depo`: idempotency, receipts, catch-up | Vitest |
| Security rules | The table in §10, including negative cases | `@firebase/rules-unit-testing` + emulator |
| Integration | Five simulated clients play a full game against the emulator | Vitest + emulator |
| Device | iOS Safari, Android Chrome, one low-end Android; campus Wi-Fi; host tab backgrounded | Manual checklist |

## 16. Non-functional requirements

- An accepted action shows up on other clients in under 500 ms on a normal network (client mode).
- Data per full 5-player game: measured in M2. The target is under 5 MB per client.
- Free-tier limits: up to 100 simultaneous connections on Spark, so about 20 concurrent 5-player games. That's enough for the course.
