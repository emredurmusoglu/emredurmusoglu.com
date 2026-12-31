import type { MoveId, Prop } from "./moves";

/**
 * Evde antrenman programı. İki gün sırayla dönüyor: A sırt ve ön kol, B göğüs,
 * omuz ve arka kol. İkisi de üst üste üç hareketlik bir karın bölümüyle bitiyor,
 * ip setlerin arasına dağılıyor. Her günün dambıl ağırlığı ayrı.
 *
 * Ağırlık hafif gelince plaka eklenmiyor: önce tekrar artıyor, sınır dolunca aynı
 * ağırlıkla daha zor çeşide geçiliyor.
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
  /** Bu çeşit tek tek mi yapılıyor; verilmezse hareketinki, null ise iki taraf birden */
  sides?: "kol" | "taraf" | null;
  cues: string[];
};

export type Exercise = {
  id: string;
  muscles: string;
  unit: "rep" | "sec";
  /** Her kol/taraf için ayrı yapılıyor */
  sides?: "kol" | "taraf";
  /** Karın bölümündeki hareketlerde yok: orada tur sayısı günün `coreSets`i */
  sets?: number;
  step: number;
  /** Bu harekete uygun ağırlık; takılı olan bunu çok aşıyorsa az tekrarla başlanıyor */
  startKg?: number;
  /**
   * Çeşitler kolaydan zora sıralı ve hepsi aynı ağırlıkla; `first` ilk antrenmanda
   * hangisinden başlanacağı.
   */
  variants: Variant[];
  first?: string;
  /** Karın hareketi: "az geldi" diye işaretlenmedikçe hiç artmıyor */
  core?: true;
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
      {
        v: "hold",
        name: "Duraklamalı tek kol çekiş",
        move: "row-hold",
        gear: "dumbbell",
        lo: 10,
        hi: 14,
        cues: ["Dirseğin tepedeyken ikiye kadar bekle.", "Beklerken gövden dönmesin."],
      },
      {
        v: "both",
        name: "Eğilerek iki kol çekiş",
        move: "row-both",
        gear: "dumbbell",
        lo: 8,
        hi: 16,
        sides: null,
        cues: ["Kalçadan eğil, dizlerin bükülü, belin düz.", "Karnını sık. Belin yorulursa bırak."],
      },
    ],
  },
  "side-plank": {
    id: "side-plank",
    muscles: "Yanlar",
    unit: "sec",
    sides: "taraf",
    sets: 2,
    step: 5,
    first: "full",
    core: true,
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
        lo: 30,
        hi: 50,
        cues: ["Dirseğin omzunun tam altında.", "Kalçanı düşürme, nefesini tutma."],
      },
      {
        v: "dip",
        name: "Kalça indirmeli yan plank",
        move: "side-plank-dip",
        gear: "body",
        lo: 20,
        hi: 50,
        cues: ["Kalçanı yere değmeden indir, sonra yukarı it.", "Acele etme, omzun kulağına çıkmasın."],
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
      {
        v: "hold",
        name: "Yarıda beklemeli curl",
        move: "curl-hold",
        gear: "dumbbell",
        lo: 9,
        hi: 13,
        cues: ["Dirseğin doksan dereceyken ikiye kadar bekle.", "Beklerken omuzlarını kaldırma."],
      },
      {
        v: "half",
        name: "Bir buçuk curl",
        move: "curl-half",
        gear: "dumbbell",
        lo: 8,
        hi: 14,
        cues: ["Tepeye çık, yarıya in, tekrar tepeye çık, sonra sonuna kadar indir.", "Bunların hepsi bir tekrar."],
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
      {
        v: "hold",
        name: "Duraklamalı öne eğilip yana açış",
        move: "reverse-fly-hold",
        gear: "dumbbell",
        lo: 8,
        hi: 16,
        cues: ["Kolların açıkken ikiye kadar bekle.", "Bekleyemiyorsan savuruyorsundur, tekrarı azalt."],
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
      {
        v: "slow",
        name: "Yavaş inişli hammer curl",
        move: "hammer-slow",
        gear: "dumbbell",
        lo: 9,
        hi: 16,
        cues: ["Dört saniyede indir.", "Bir kol inmeden diğerini kaldırma."],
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
      {
        v: "march",
        name: "Dambılla yerinde diz çekme",
        move: "suitcase-march",
        gear: "dumbbell",
        lo: 30,
        hi: 60,
        cues: ["Dambıl tek elinde, dizlerini sırayla yavaşça kalçana çek.", "Zıplama yok. Gövden dimdik, ağırlığa eğilme."],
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
    sets: 2,
    step: 1,
    core: true,
    variants: [
      {
        v: "body",
        name: "Dead bug",
        move: "deadbug",
        gear: "body",
        lo: 10,
        hi: 16,
        cues: ["Sırtüstü yat, belini yere bastır.", "Çapraz kol ve bacağı uzat, belin yerden kalkarsa daha az uzat."],
      },
      {
        v: "hold",
        name: "Beklemeli dead bug",
        move: "deadbug-hold",
        gear: "body",
        lo: 8,
        hi: 16,
        cues: ["Kol ve bacağın uzaktayken üçe kadar bekle.", "Belin yerden kalkarsa daha az uzat."],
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
      {
        v: "slow",
        name: "Yavaş inişli omuz press",
        move: "press-slow",
        gear: "dumbbell",
        lo: 8,
        hi: 12,
        cues: ["Dört saniyede indir, bir saniyede it.", "Karnını sık, belini geriye verme."],
      },
      {
        v: "alt",
        name: "Sırayla omuz press",
        move: "press-alt",
        gear: "dumbbell",
        lo: 6,
        hi: 14,
        sides: "kol",
        cues: ["Bir kol yukarıda beklerken diğerini indirip it.", "Yukarıdaki kolun bükülmesin."],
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
      {
        v: "hold",
        name: "Altta beklemeli triceps",
        move: "triceps-hold",
        gear: "dumbbell",
        lo: 8,
        hi: 16,
        cues: ["Ağırlık başının arkasındayken ikiye kadar bekle.", "Dirseklerin yana açılmasın."],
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
      {
        v: "hold",
        name: "Tepede beklemeli yana açış",
        move: "lateral-hold",
        gear: "dumbbell",
        lo: 8,
        hi: 16,
        cues: ["Omuz hizasında ikiye kadar bekle.", "Bekleyemiyorsan savuruyorsundur, tekrarı azalt."],
      },
    ],
  },
  "reverse-crunch": {
    id: "reverse-crunch",
    muscles: "Alt karın",
    unit: "rep",
    sets: 2,
    step: 1,
    core: true,
    variants: [
      {
        v: "body",
        name: "Ters mekik",
        move: "reverse-crunch",
        gear: "body",
        lo: 12,
        hi: 18,
        cues: ["Dizlerini göğsüne çekip kalçanı yerden kaldır.", "Bacaklarını savurma, yavaş indir."],
      },
      {
        v: "lift",
        name: "Bacaklar tavanda kalça kaldırma",
        move: "hip-lift",
        gear: "body",
        lo: 8,
        hi: 18,
        cues: ["Bacakların dik, ayak tabanlarını tavana it.", "Savurma, kalçanı yavaşça indir."],
      },
    ],
  },
  "leg-lower": {
    id: "leg-lower",
    muscles: "Alt karın",
    unit: "rep",
    first: "straight",
    step: 1,
    core: true,
    variants: [
      {
        v: "bent",
        name: "Dizler bükülü bacak indirme",
        move: "leg-lower-bent",
        gear: "body",
        lo: 10,
        hi: 16,
        cues: ["Belini yere bastır, topukların yere değip dönsün.", "Belin yerden kalkarsa daha az indir."],
      },
      {
        v: "straight",
        name: "Düz bacak indirme",
        move: "leg-lower",
        gear: "body",
        lo: 10,
        hi: 16,
        cues: ["Belini yere bastır, bacaklarını yavaşça indir.", "Belin yerden kalkmaya başladığı yerde dur."],
      },
      {
        v: "slow",
        name: "5 saniyede bacak indirme",
        move: "leg-lower-slow",
        gear: "body",
        lo: 8,
        hi: 18,
        cues: ["Beş saniyede indir, yere değdirme.", "Belin yerden kalkarsa dizlerini biraz bük."],
      },
    ],
  },
  crunch: {
    id: "crunch",
    muscles: "Üst karın",
    unit: "rep",
    startKg: 7.5,
    step: 1,
    core: true,
    variants: [
      {
        v: "db",
        name: "Dambıllı mekik",
        move: "crunch",
        gear: "dumbbell",
        lo: 12,
        hi: 20,
        cues: ["Tek dambılı iki elinle göğsünde tut.", "Çeneni göğsüne yapıştırma, karnınla kalk."],
      },
      {
        v: "high",
        name: "Kollar yukarıda dambıllı mekik",
        move: "crunch-high",
        gear: "dumbbell",
        lo: 10,
        hi: 22,
        cues: ["Tek dambılı iki elinle sıkıca tut, tavana doğru it.", "Kolların hep dik, yüzünün üstüne getirme."],
      },
    ],
  },
  plank: {
    id: "plank",
    muscles: "Bütün karın",
    unit: "sec",
    step: 5,
    core: true,
    variants: [
      {
        v: "front",
        name: "Plank",
        move: "plank",
        gear: "body",
        lo: 40,
        hi: 60,
        cues: ["Dirseklerin omzunun altında, kalçanı sık.", "Belin çökmesin, nefesini tutma."],
      },
      {
        v: "saw",
        name: "İleri geri plank",
        move: "plank-saw",
        gear: "body",
        lo: 30,
        hi: 50,
        cues: ["Ayak parmaklarından öne ve geriye kay.", "Küçük ve yavaş, belin hep düz."],
      },
      {
        v: "long",
        name: "Dirsekler önde plank",
        move: "plank-long",
        gear: "body",
        lo: 25,
        hi: 60,
        cues: ["Dirseklerini omzunun bir karış önüne koy.", "Belin çöktüğü an bırak."],
      },
    ],
  },
  bicycle: {
    id: "bicycle",
    muscles: "Karın ve yanlar",
    unit: "rep",
    sides: "taraf",
    step: 1,
    core: true,
    variants: [
      {
        v: "body",
        name: "Yavaş bisiklet mekik",
        move: "bicycle",
        gear: "body",
        lo: 12,
        hi: 20,
        cues: ["Omzunu çapraz dizine götür, dirseğini değil.", "Ensenden çekme, bacağını yere değdirme."],
      },
      {
        v: "hold",
        name: "Beklemeli bisiklet mekik",
        move: "bicycle-hold",
        gear: "body",
        lo: 10,
        hi: 22,
        cues: ["Her dönüşte ikiye kadar bekle.", "Uzaktaki bacağın yere değmesin."],
      },
    ],
  },
  "side-bend": {
    id: "side-bend",
    muscles: "Yanlar",
    unit: "rep",
    sides: "taraf",
    step: 1,
    core: true,
    variants: [
      {
        v: "db",
        name: "Dambılla yana eğilme",
        move: "side-bend",
        gear: "dumbbell",
        lo: 12,
        hi: 18,
        cues: ["Ayakta dur. Dambıl bir elinde, öbür elin belinde.", "Dambılın olduğu yana yavaşça eğil, sonra doğrul. Öne kaçma."],
      },
      {
        v: "slow",
        name: "Yavaş inişli yana eğilme",
        move: "side-bend-slow",
        gear: "dumbbell",
        lo: 10,
        hi: 20,
        cues: ["Dört saniyede eğil, bir saniyede doğrul.", "Gövden hep aynı düzlemde, öne kaçma."],
      },
    ],
  },
  hollow: {
    id: "hollow",
    muscles: "Bütün karın",
    unit: "sec",
    first: "tuck",
    step: 5,
    core: true,
    variants: [
      {
        v: "tuck",
        name: "Dizler çekik hollow hold",
        move: "hollow-tuck",
        gear: "body",
        lo: 20,
        hi: 40,
        cues: ["Belini yere bastır, omuzların ve ayakların havada.", "Kısa kısa nefes al."],
      },
      {
        v: "full",
        name: "Hollow hold",
        move: "hollow",
        gear: "body",
        lo: 20,
        hi: 50,
        cues: ["Kolların başının arkasında, bacakların uzun, belin yere yapışık.", "Belin kalkarsa bacaklarını biraz yükselt."],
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
  {
    title: string;
    pairs: [ExerciseId, ExerciseId][];
    /** Sondaki karın bölümü: üçü dinlenmeden üst üste */
    core: ExerciseId[];
    coreSets: number;
    /** Seçilmediyse dambıllarda takılı ağırlık */
    kg: number;
  }
> = {
  A: {
    title: "Sırt ve ön kol",
    pairs: [
      ["row", "side-plank"],
      ["curl", "reverse-fly"],
      ["hammer", "suitcase"],
    ],
    core: ["leg-lower", "crunch", "plank"],
    coreSets: 3,
    kg: 7.5,
  },
  B: {
    title: "Göğüs, omuz, arka kol",
    pairs: [
      ["pushup", "deadbug"],
      ["press", "triceps"],
      ["lateral", "reverse-crunch"],
    ],
    // Ayakta yapılan başta: arada yerden kalkılmasın
    core: ["side-bend", "bicycle", "hollow"],
    coreSets: 2,
    // Omuz ve arka kola 7,5 çok geldi
    kg: 5,
  },
};

export const dayExercises = (day: DayId): ExerciseId[] => [...DAYS[day].pairs.flat(), ...DAYS[day].core];

export const sidesOf = (exercise: Exercise, variant: Variant) =>
  variant.sides === undefined ? exercise.sides : (variant.sides ?? undefined);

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
 * Evdeki dambıllar plakalı: iki sap, 4 tane 2,5'luk ve 8 tane 1,25'lik plaka.
 * Hareket arasında plaka değiştirmek zor olduğu için bir antrenman baştan sona
 * tek ağırlıkla yapılıyor. Kilolar plakaların toplamı, sapın kendisi hariç.
 */
export const MOUNTS: { kg: number; plates: string }[] = [
  { kg: 5, plates: "Her uca bir 2,5’luk." },
  { kg: 7.5, plates: "Her uca bir 2,5’luk, bir 1,25’lik." },
  { kg: 10, plates: "Her uca bir 2,5’luk, iki 1,25’lik." },
];

/** Kayıtlarda geçebilecek ağırlıklar, kg */
export const KG_OPTIONS = [1, 2, 2.5, 3, 4, 5, 6, 7.5, 8, 10, 12.5, 15, 17.5, 20];

/**
 * Programdan çıkan çanta, şişe ve pike çeşitleri. Yeni antrenmanda gelmiyorlar;
 * telefonda gönderilmeyi bekleyen eski bir kayıt varsa yine de kabul edilsin.
 */
export const RETIRED_VARIANTS = ["bag", "bottle", "pike"];

/** Programdan tamamen çıkan hareketler; eski kayıtta varsa o satır atlanıyor */
export const RETIRED_EXERCISES = ["twist"];
