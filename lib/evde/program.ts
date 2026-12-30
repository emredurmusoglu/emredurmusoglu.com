import type { MoveId, Prop } from "./moves";

/**
 * Evde antrenman programı. İki gün sırayla dönüyor: A sırt ve ön kol, B göğüs,
 * omuz ve arka kol. Ağırlıklı hareketlerin hepsi dambılla; şınav, plank ve karın
 * hareketleri vücut ağırlığıyla.
 */

export type DayId = "A" | "B";
export type Gear = "dumbbell" | "body";

export type Variant = {
  v: string;
  name: string;
  move: MoveId;
  gear: Gear;
  lo: number;
  hi: number;
  /** İlk seferki hedef; verilmezse `lo` */
  start?: number;
  cues: string[];
};

export type Exercise = {
  id: string;
  muscles: string;
  unit: "rep" | "sec";
  /** Her kol/taraf için ayrı yapılıyor */
  sides?: "kol" | "taraf";
  sets: number;
  step: number;
  /** Bu harekete uygun ağırlık; takılı olan bunu çok aşıyorsa az tekrarla başlanıyor */
  startKg?: number;
  /**
   * Vücut ağırlığıyla yapılan çeşitler kolaydan zora sıralı; `first` ilk antrenmanda
   * hangisinden başlanacağı.
   */
  variants: Variant[];
  first?: string;
};

export const EXERCISES = {
  row: {
    id: "row",
    muscles: "Sırt",
    unit: "rep",
    sides: "kol",
    sets: 3,
    step: 1,
    startKg: 10,
    variants: [
      {
        v: "db",
        name: "Tek kol dambıl çekiş",
        move: "row",
        gear: "dumbbell",
        lo: 10,
        hi: 14,
        cues: ["Bir elin sandalyede, sırtın düz.", "Ağırlığı omzuna değil kalçana doğru çek."],
      },
    ],
  },
  "side-plank": {
    id: "side-plank",
    muscles: "Yanlar",
    unit: "sec",
    sides: "taraf",
    sets: 3,
    step: 5,
    first: "full",
    variants: [
      {
        v: "knee",
        name: "Dizden yan plank",
        move: "side-plank-knee",
        gear: "body",
        lo: 20,
        hi: 35,
        cues: ["Dirseğin omzunun tam altında, dizlerin bükülü.", "Kalçanı düşürme."],
      },
      {
        v: "full",
        name: "Yan plank",
        move: "side-plank",
        gear: "body",
        lo: 20,
        hi: 50,
        cues: ["Dirseğin omzunun tam altında.", "Kalçanı düşürme, nefesini tutma."],
      },
    ],
  },
  curl: {
    id: "curl",
    muscles: "Ön kol",
    unit: "rep",
    sets: 3,
    step: 1,
    startKg: 7.5,
    variants: [
      {
        v: "db",
        name: "Biceps curl",
        move: "curl",
        gear: "dumbbell",
        lo: 10,
        hi: 13,
        cues: ["Dirseklerin gövdene yapışık kalsın.", "İndirirken üçe kadar say, sallanma."],
      },
    ],
  },
  "reverse-fly": {
    id: "reverse-fly",
    muscles: "Arka omuz, duruş",
    unit: "rep",
    sets: 3,
    step: 1,
    startKg: 4,
    variants: [
      {
        v: "db",
        name: "Öne eğilip yana açış",
        move: "reverse-fly",
        gear: "dumbbell",
        lo: 10,
        hi: 15,
        cues: ["Kalçadan eğil, sırtın düz, dizlerin hafif bükülü.", "Kürek kemiklerini birbirine yaklaştır, savurma."],
      },
    ],
  },
  hammer: {
    id: "hammer",
    muscles: "Ön kol, bilek",
    unit: "rep",
    sides: "kol",
    sets: 2,
    step: 1,
    startKg: 7.5,
    variants: [
      {
        v: "db",
        name: "Hammer curl",
        move: "hammer",
        gear: "dumbbell",
        lo: 10,
        hi: 13,
        cues: ["Avuç içlerin birbirine baksın.", "Kolları sırayla kaldır, sallanma."],
      },
    ],
  },
  suitcase: {
    id: "suitcase",
    muscles: "Yanlar, bilek",
    unit: "sec",
    sides: "taraf",
    sets: 2,
    step: 5,
    startKg: 12.5,
    variants: [
      {
        v: "db",
        name: "Tek elde dambılla yürüyüş",
        move: "suitcase",
        gear: "dumbbell",
        lo: 30,
        hi: 50,
        cues: ["En ağır dambılını tek elinde taşı.", "Ağırlık seni yana çekmesin, dimdik yürü."],
      },
    ],
  },
  pushup: {
    id: "pushup",
    muscles: "Göğüs, arka kol",
    unit: "rep",
    sets: 3,
    step: 1,
    first: "full",
    variants: [
      {
        v: "knee",
        name: "Diz üstünde şınav",
        move: "pushup-knee",
        gear: "body",
        lo: 8,
        hi: 14,
        cues: ["Dizden omuza düz bir çizgi.", "Göğsünü yere yaklaştır, belini çökertme."],
      },
      {
        v: "incline",
        name: "Eller yüksekte şınav",
        move: "pushup-incline",
        gear: "body",
        lo: 8,
        hi: 14,
        cues: ["Ellerin sağlam, kaymayan bir yerde olsun.", "Vücudun düz, dirseklerin gövdene yakın."],
      },
      {
        v: "full",
        name: "Şınav",
        move: "pushup",
        gear: "body",
        lo: 8,
        hi: 14,
        cues: ["Ellerin omzundan biraz geniş, karnın sıkı.", "Dirseklerin gövdene yakın, yavaş in."],
      },
      {
        v: "slow",
        name: "Yavaş inişli şınav",
        move: "pushup-slow",
        gear: "body",
        lo: 8,
        hi: 14,
        cues: ["Üç saniyede in, bir saniyede kalk.", "Karnın sıkı, belin düz."],
      },
      {
        v: "decline",
        name: "Ayaklar yüksekte şınav",
        move: "pushup-decline",
        gear: "body",
        lo: 6,
        hi: 14,
        cues: ["Ayakların sağlam bir sandalyede.", "Belini çökertme, yavaş in."],
      },
    ],
  },
  deadbug: {
    id: "deadbug",
    muscles: "Karın",
    unit: "rep",
    sides: "taraf",
    sets: 3,
    step: 1,
    variants: [
      {
        v: "body",
        name: "Dead bug",
        move: "deadbug",
        gear: "body",
        lo: 7,
        hi: 14,
        cues: ["Sırtüstü yat, belini yere bastır.", "Çapraz kol ve bacağı uzat, belin yerden kalkarsa daha az uzat."],
      },
    ],
  },
  press: {
    id: "press",
    muscles: "Omuz",
    unit: "rep",
    sets: 3,
    step: 1,
    startKg: 7.5,
    variants: [
      {
        v: "db",
        name: "Omuz press",
        move: "press",
        gear: "dumbbell",
        lo: 8,
        hi: 12,
        cues: ["Karnını sık, belini geriye verme.", "Dambılları başının üstünde birleştir, yavaş indir."],
      },
    ],
  },
  triceps: {
    id: "triceps",
    muscles: "Arka kol",
    unit: "rep",
    sets: 3,
    step: 1,
    startKg: 5,
    variants: [
      {
        v: "db",
        name: "Baş üstü triceps",
        move: "triceps",
        gear: "dumbbell",
        lo: 10,
        hi: 14,
        cues: ["Dirseklerin öne baksın ve kıpırdamasın.", "Ağırlığı başının arkasına yavaşça indir."],
      },
    ],
  },
  lateral: {
    id: "lateral",
    muscles: "Yan omuz",
    unit: "rep",
    sets: 3,
    step: 1,
    startKg: 4,
    variants: [
      {
        v: "db",
        name: "Yana açış",
        move: "lateral",
        gear: "dumbbell",
        lo: 12,
        hi: 16,
        cues: ["Omuz hizasını geçme, dirseklerin hafif bükülü.", "Savurma, iki saniyede indir."],
      },
    ],
  },
  "reverse-crunch": {
    id: "reverse-crunch",
    muscles: "Alt karın",
    unit: "rep",
    sets: 2,
    step: 1,
    variants: [
      {
        v: "body",
        name: "Ters mekik",
        move: "reverse-crunch",
        gear: "body",
        lo: 10,
        hi: 18,
        cues: ["Dizlerini göğsüne çekip kalçanı yerden kaldır.", "Bacaklarını savurma, yavaş indir."],
      },
    ],
  },
} satisfies Record<string, Exercise>;

export type ExerciseId = keyof typeof EXERCISES;

export function getExercise(id: ExerciseId): Exercise {
  return EXERCISES[id];
}

export const DAYS: Record<
  DayId,
  { title: string; pairs: [ExerciseId, ExerciseId][] }
> = {
  A: {
    title: "Sırt ve ön kol",
    pairs: [
      ["row", "side-plank"],
      ["curl", "reverse-fly"],
      ["hammer", "suitcase"],
    ],
  },
  B: {
    title: "Göğüs, omuz, arka kol",
    pairs: [
      ["pushup", "deadbug"],
      ["press", "triceps"],
      ["lateral", "reverse-crunch"],
    ],
  },
};

export type Drill = {
  id: string;
  name: string;
  move: MoveId;
  sec: number;
  sides?: "taraf";
  cues: string[];
};

export const WARMUP: Drill[] = [
  { id: "march", name: "Yerinde yürüyüş", move: "march", sec: 45, cues: ["Kollarını da salla, nefesin açılsın."] },
  { id: "arm-circles", name: "Kol çevirme", move: "arm-circles", sec: 30, cues: ["Yavaş ve büyük daireler."] },
  { id: "cat-cow", name: "Kedi deve", move: "cat-cow", sec: 40, cues: ["Nefesinle birlikte, acele etmeden."] },
];

export const COOLDOWN: Drill[] = [
  { id: "chest-stretch", name: "Kapıda göğüs esnetme", move: "chest-stretch", sec: 30, sides: "taraf", cues: ["Kolun pervazda, göğsünü öne ver."] },
  { id: "child", name: "Çocuk pozu", move: "child", sec: 40, cues: ["Topuklarına otur, öne uzan, sırtını bırak."] },
];

export type CardioId = "rope" | "shadow";

export const CARDIO: Record<CardioId, { name: string; short: string; move: MoveId; cues: string[] }> = {
  rope: {
    name: "İp atlama",
    short: "İp",
    move: "rope",
    cues: ["Parmak ucunda, küçük zıpla.", "İp takılırsa dert etme, devam et."],
  },
  shadow: {
    name: "Gölge boksu",
    short: "Gölge boksu",
    move: "shadow",
    cues: ["Hafif tempo, gardın yüksek.", "Konuşabilecek kadar nefesin kalsın."],
  },
};

export const GEAR_PROP: Record<Gear, Prop | undefined> = {
  dumbbell: "dumbbell",
  body: undefined,
};

/**
 * Evdeki dambıllar plakalı: iki sap, 4 tane 2,5'luk ve 6 tane 1,25'lik plaka.
 * Hareket arasında plaka değiştirmek zor olduğu için bütün antrenman tek
 * ağırlıkla yapılıyor. Kilolar plakaların toplamı, sapın kendisi hariç.
 */
export const MOUNTS: { kg: number; plates: string }[] = [
  { kg: 5, plates: "Her uca bir 2,5’luk." },
  { kg: 7.5, plates: "Her uca bir 2,5’luk, bir 1,25’lik." },
  {
    kg: 10,
    plates:
      "Her uca bir 2,5’luk, iki 1,25’lik. İki dambılı da 10 yapmak için iki tane daha 1,25’lik lazım.",
  },
];

/** Kayıtlarda geçebilecek ağırlıklar, kg */
export const KG_OPTIONS = [1, 2, 2.5, 3, 4, 5, 6, 7.5, 8, 10, 12.5, 15, 17.5, 20];

/**
 * Programdan çıkan çanta, şişe ve pike çeşitleri. Yeni antrenmanda gelmiyorlar;
 * telefonda gönderilmeyi bekleyen eski bir kayıt varsa yine de kabul edilsin.
 */
export const RETIRED_VARIANTS = ["bag", "bottle", "pike"];
