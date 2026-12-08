# Glossary

The GDD, card data and code use Turkish terms. This table gives their English meanings. Add any new term the first time it shows up in code or documentation.

## Game terms

| Turkish | English | Notes |
|---|---|---|
| Oltaya Gelme! | "Don't take the bait!" | Game title |
| olta | bait / scam | A phishing message. Opposite: *gerçek* (genuine) |
| Şehir Güven Endeksi, endeks | City Trust Index | Shared score from 0 to 12, starts at 6. The group loses if it reaches 0 |
| görev, görev sayacı, görev hedefi | task, task counter, task target | Target is 24 for 4 players, scaled by player count |
| Zaman | Time | Action points, 3 per day |
| güvenli yol / kestirme | safe way / shortcut | Two ways to do a task: 2 Time, or 1 Time plus a risk |
| paylaş, Vitrin | share, Showcase | Personal information a player has made public; enables targeted messages |
| hesap: e-posta, banka, sosyal | account: email, bank, social media | Each player has all three |
| parola, kelime kartı | password, word card | Password strength rises with the number of words |
| kilit (iki adımlı doğrulama) | lock (two-factor authentication) | |
| düşmek / düştü, kurtar | (an account) falls / is compromised, recover | |
| yardım et | help | Act on another player's account |
| Yarın (rozeti), yarınEksik | Tomorrow (badge) | Start the next day with 1 Time less (the cost of Verify) |
| torba, pul | bag, token | Decides who receives evening messages |
| sessiz akşam | quiet evening | An evening without a message; 2 in a row guarantees a message |
| mesaj şeritleri: Gönderen, Bahane, İstek | message strips: Sender, Pretext, Request | Three strips make one message |
| hitap, hedefli mesaj | form of address, targeted message | A message personalised with the target's Showcase info |
| hüküm | verdict | Whether a message is a scam |
| zayıf işaret, kanca | weak signal, hook | Red flags that are added up when deciding the verdict |
| kalkan | shield | A request that sends you to your own app, which is harmless |
| gizli iz | hidden trace | A link's real address, revealed by Verify |
| ilk tahmin | first guess | The target's secret guess: scam or genuine |
| tartışma | discussion | 30 seconds of table discussion |
| Sor, Cevap kartı | Ask, Answer card | Ask the player whose name is on the message |
| sağdaki ({SAG}) | the player on the right | Seat neighbour; online, the next seat (OI-002) |
| karar: Uy / Doğrula / Engelle ve bildir | decision: Obey / Verify / Block and report | |
| bildir jetonu | report token | 2 per evening for the group |
| mercek | lens | The red filter that reveals the truth about a message |
| Altın Kural | Golden Rule | Five rules that explain the verdicts |
| gece taraması, tarama | night scan | Each night, accounts in the announced category fall |
| şehir payı | city share | Fixed index loss every night |
| gün kartı | day card | One special rule for the day |
| Hafta Fişi | Week Receipt | End-of-game summary screen |
| tam mod / ders modu | full mode / lesson mode | 5 days / 3 days |
| karakter, yetenek | character, ability | |
| tema | week theme | Phase 2 |
| ileri deste | advanced deck | Phase 2 |
| masa ekranı | table (projector) screen | Phase 2 |

## Game flow

| Turkish | English |
|---|---|
| evre | phase |
| lobi, kurulum, sabah, gündüz, akşam, gece, bitiş | lobby, setup, morning, day, evening, night, end |
| Hazırım | I'm ready |
| sayaç, sayacBitis | timer, timer deadline |

## Code and architecture terms

| Turkish | English | Where |
|---|---|---|
| motor | engine | `src/motor/`, the pure rules |
| hakem, hakemle | referee, "referee it" | `src/hakem/`, validates and applies actions |
| ag | network | `src/ag/` |
| ekran | screen | `src/ekran/` |
| veri | data | `src/veri/`, `/veri` |
| durum | state | Public game state |
| ozel | private | Per-player hidden state |
| eylem, eylemler | action, actions | The queue in the database |
| islenen | processed | Action receipts |
| makbuz | receipt | |
| baglam | context | Day, phase and message number an action refers to |
| surum | version | State version counter |
| tohum, rngKonum | seed, generator position | |
| deste | deck | |
| oda, kod | room, code | |
| uyeler | members | |
| ev sahibi | host | The room creator, and the referee in client mode |
| hakemModu: istemci / sunucu | referee mode: client / server | |
| gorunurluk: acik / ozel | visibility: public / private | |
| asama | stage | Room lifecycle: lobi / oyunda / bitti (lobby / in game / finished) |
| koltuk, koltukDiz | seat, arrange seats | |
| bagli, sonGorulme | connected, last seen | Presence |
| sureDoldu | time is up | Timeout action |
| hakemDevral | take over as referee | Optional |
| depo | store / storage adapter | |
| uygula | apply | `uygula(oyun, eylem, kartlar)`, the engine entry point |
| normallestir | normalise | Restore the state shape after a database round trip |
| tahmin | guess | Message step where the target guesses |
| kararaGec | go to decision | End the discussion early |
| devam | continue | Leave the lens step, next message |
| sorulabilir | can be asked | The player whose name is on a message |
| ele (geçirilmiş) | hijacked | Queue of players whose account fell; their name sends a fake message |
| bedava | free (use) | Daily free actions from characters and day cards |
| zamanlama | timing | Countdown lengths |
| sonuc (mesaj) | result codes | e.g. `endeks-1`, `hesapDustu:banka` |
| kabul / red, neden | accepted / rejected, reason | |
| hakem döngüsü (`hakemDongusu`) | referee loop | Listens to `eylemler` and calls `eylemiIsle` for each unprocessed action |
| zamanlayıcı (`zamanlayici`) | timer | Client helper that sends `sureDoldu` when a deadline passes |
| kalıcı (`kalici`) | persistent | Where the player's name and last room are stored in the browser |
| istemci (`depoIstemci`) | client | Storage adapter for the client SDK |
| uçtan uca (`uctanuca`) | end to end | Full-game emulator test |
| ekran | screen | `src/ekran/`, one component per phase |
| HaftaFisi | Week Receipt (screen) | End-of-game summary screen |
| konu | topic | Topic tag on message cards; `genel` matches all (D-014) |
| sahte | fake | `sahte.ts`: never-valid IBAN, T.C. number and code generators |
| kodBildirimi | code notification | The real service's code SMS shown above a code-stealing request |
| PaylasimCercevesi (ekran paylaşımı / ekran görüntüsü) | share frame (screen share / screenshot) | How other players' phones are shown |
| Portre, VitrinIkon | portrait, Showcase icon | SVG pictures in `gorseller.tsx` |
