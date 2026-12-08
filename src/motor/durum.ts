// Game state, split in three (docs/technical_spec.md §6):
//   Durum      public, every member may read it          -> oyun/durum
//   Ozel       one player's hidden data                  -> oyun/ozel/{uid}
//   HakemDurum referee-only: seed, decks, true answers   -> oyun/hakem

export type HesapTuru = 'eposta' | 'banka' | 'sosyal';
export const HESAPLAR: readonly HesapTuru[] = ['eposta', 'banka', 'sosyal'];

export type VitrinTuru = 'okul' | 'semt' | 'is_yeri' | 'dogum_gunu' | 'evcil' | 'takim';

export type Evre = 'lobi' | 'kurulum' | 'sabah' | 'gunduz' | 'aksam' | 'gece' | 'bitis';
export type MesajAdimi = 'tahmin' | 'tartisma' | 'karar' | 'mercek';
export type Karar = 'uy' | 'dogrula' | 'engelle';
export type Tahmin = 'olta' | 'gercek';

export type Hesap = {
  tur: HesapTuru;
  parola: number; // 0 weak (1 word) .. 3 (4 words)
  kilit: boolean; // two-factor lock
  dustu: boolean; // compromised
};

export type Oyuncu = {
  id: string; // Firebase uid
  ad: string;
  koltuk: number; // seat index; the player "on the right" is koltuk + 1
  karakter: string | null;
  hesaplar: Hesap[];
  vitrin: VitrinTuru[]; // opened Showcase items
  kestirme: number; // permanent bag tokens from shortcuts
  yarinEksik: number; // Time owed tomorrow (from Verify)
  sessizAksam: number; // evenings in a row without a message
  zaman: number; // Time left today
  hazir: boolean;
  kelimeSayisi: number; // public count of word cards
  bedava: { parola: number; yardim: number; dogrula: number }; // free uses left today
  gorevSayisi: number; // tasks this player completed
};

/** Message as shown on a phone. Placeholders are already filled in. */
export type MesajMetni = {
  kanal: string;
  gonderenAd: string;
  gonderenAlt: string;
  bahane: string;
  istek: string;
  /** For code-stealing requests: the real service's code SMS that arrived just before (D-014). */
  kodBildirimi: { kimden: string; metin: string } | null;
};

export type AktifMesaj = {
  no: number; // index in aksamSirasi
  hedef: string; // target uid
  hedefli: boolean; // personalised with the target's Showcase
  adim: MesajAdimi;
  kanal: string;
  metin: MesajMetni | null; // public copy; only after the guess and never for targeted messages
  sorulabilir: string | null; // uid of the player whose name is on the message
  soru: { kime: string; ulasildi: boolean; cevap: 'yazdim' | 'yazmadim' | null } | null;
  tartismaSn: number;
  karar: Karar | null;
  bedavaDogrula: boolean; // Nermin's free Verify was used
  // revealed at 'mercek':
  olta: boolean | null;
  altinKural: number | null;
  gizliIz: { gorunen: string; gercek: string } | null;
  ilkTahminDogru: boolean | null;
  sonuc: string[];
};

export type GeceSonucu = {
  dusenler: { oyuncu: string; hesap: HesapTuru; tarama: string }[];
  dusmusToplam: number;
  endeksOnce: number;
  endeksSonra: number;
};

export type Istatistik = {
  mesaj: number;
  olta: number;
  oltaUyuldu: number;
  oltaEngellendi: number;
  oltaDogrulandi: number;
  yanlisAlarm: number;
  gercekUyuldu: number;
  gercekDogrulandi: number;
  dusenHesap: number;
  hedefli: number;
  soru: number;
};

export type Sayac = { anahtar: string; bitis: number };

export type Durum = {
  surum: number;
  kod: string;
  evSahibi: string;
  mod: 'tam' | 'ders';
  kapasite: number;
  sureCarpani: number; // 1, or 1.5 for the accessibility setting
  gun: number; // 0-based
  gunSayisi: number;
  evre: Evre;
  sayac: Sayac | null;
  endeks: number;
  gorev: number;
  gorevHedefi: number;
  gunKarti: string | null;
  taramalar: string[];
  oyuncular: Oyuncu[]; // seat order
  aksamSirasi: string[];
  aktifMesaj: AktifMesaj | null;
  bildirJetonu: number;
  yardimBonusuAlindi: boolean; // the group's first help today already raised the index
  ilkBildirBonusuAlindi: boolean; // day card D07
  geceSonucu: GeceSonucu | null;
  endeksGecmisi: number[]; // index at the end of each night
  istatistik: Istatistik;
  sonuc: 'kazandi' | 'kaybetti' | null;
  bitisNedeni: 'endeks' | 'gorev' | 'tamam' | null;
};

export type Ozel = {
  parolaKelimeleri: Record<HesapTuru, string[]>;
  kelimeler: string[];
  eldekiGorevler: string[]; // task card ids, max 2
  mesaj: MesajMetni | null; // the target's own copy of the active message
  ilkTahmin: Tahmin | null;
  soruIpucu: { benYazdim: boolean } | null; // shown only to the asked player
  gizliIz: { gorunen: string; gercek: string } | null; // revealed to the target by Verify
  tahminGecmisi: { gun: number; dogru: boolean; tur: string }[];
};

export type HakemDurum = {
  tohum: number;
  rng: number; // generator state
  gorevDestesi: string[];
  gunDestesi: string[];
  ele: string[]; // hijack queue: uids whose account fell; their name sends a fake message
  mesaj: {
    gonderen: string; // card id, or 'ELE:<uid>' for a hijack message
    bahane: string;
    istek: string;
    olta: boolean;
    altinKural: number;
    benYazdim: boolean | null;
  } | null;
};

export type Oyun = { durum: Durum; ozel: Record<string, Ozel>; hakem: HakemDurum };

export function bosIstatistik(): Istatistik {
  return {
    mesaj: 0, olta: 0, oltaUyuldu: 0, oltaEngellendi: 0, oltaDogrulandi: 0, yanlisAlarm: 0,
    gercekUyuldu: 0, gercekDogrulandi: 0, dusenHesap: 0, hedefli: 0, soru: 0,
  };
}

export function bosOzel(): Ozel {
  return {
    parolaKelimeleri: { eposta: [], banka: [], sosyal: [] },
    kelimeler: [], eldekiGorevler: [], mesaj: null, ilkTahmin: null, soruIpucu: null, gizliIz: null,
    tahminGecmisi: [],
  };
}

export function bosOyuncu(id: string, ad: string, koltuk: number): Oyuncu {
  return {
    id, ad, koltuk, karakter: null, hesaplar: [], vitrin: [], kestirme: 0, yarinEksik: 0,
    sessizAksam: 0, zaman: 0, hazir: false, kelimeSayisi: 0,
    bedava: { parola: 0, yardim: 0, dogrula: 0 }, gorevSayisi: 0,
  };
}
