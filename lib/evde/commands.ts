/**
 * Söylenen cümleyi komuta çeviriyor. Hem sunucuda (ses yazıya dökülünce) hem
 * testlerde kullanılıyor. Odadaki sohbet ya da televizyon komut sanılmasın
 * diye uzun cümleler hiç dikkate alınmıyor, "tamam" gibi her yerde geçen
 * sözler de ancak tek başına söylenince sayılıyor.
 */

export type Command =
  | "next"
  | "back"
  | "pause"
  | "go"
  | "skip"
  | "explain"
  | "finish"
  | "easy"
  | "good"
  | "hard";

/**
 * Tek heceli komutları model bazen yanlış yazıyor ("Dur" → "Düş", "Bitti" →
 * "Biti"). Denemelerde çıkanlar burada; sadece tek başına söylenince geçerli.
 */
const ALONE: Record<string, Command> = {
  düş: "pause",
  tur: "pause",
  dor: "pause",
  durdur: "pause",
  biti: "next",
  bitsin: "next",
  devamı: "go",
  devamlı: "go",
  devan: "go",
  iyidi: "good",
  iyidir: "good",
  zorladım: "hard",
};

export function matchCommand(spoken: string): Command | null {
  const words = spoken
    .toLocaleLowerCase("tr")
    .replace(/[^a-zçğıöşüâî\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length || words.length > 8) return null;
  if (words.length === 1 && Object.hasOwn(ALONE, words[0])) return ALONE[words[0]];
  const text = ` ${words.join(" ")} `;
  const has = (pattern: RegExp) => pattern.test(text);
  const short = words.length <= 3;

  if (has(/ antrenman[ıi]? (bitir|bitirelim|sonland[ıi]r) /)) return "finish";
  if (has(/ (önceki\S*|geri) /)) return "back";
  if (has(/ (atla|atlayal[ıi]m|pas) /) && !has(/ ip atla /)) return "skip";
  if (has(/ (anlat\S*|göster\S*) /) || has(/ nas[ıi]l yap/)) return "explain";
  if (has(/ (sonraki\S*|s[ıi]radaki\S*|geçelim|geçiyoruz|ilerle|ileri) /)) return "next";
  if (has(/ (duraklat|dur|durur musun|bekle|mola) /)) return "pause";

  // "Zorlamadı", "ağır gelmedi", "zor değildi" iyi demek
  const denied = has(/ (de[ğg]il\S*|gelmedi|zorlamad[ıi]) /);
  if (has(/ (zor|zordu|zorlad[ıi]|zorland[ıi]m|zorlamad[ıi]|a[ğg][ıi]r|a[ğg][ıi]rd[ıi]) /)) {
    return denied ? "good" : "hard";
  }
  if (has(/ (kolay|kolayd[ıi]|hafif|hafifti|az geldi) /)) return denied ? "good" : "easy";
  if (has(/ (iyi|iyiydi|güzel|güzeldi) /) && !denied) return "good";

  if (has(/ (devam|başla|başlayal[ıi]m|başlat) /)) return "go";
  if (short && has(/ (geç|bitti|bitirdim|tamam|tamamd[ıi]r|haz[ıi]r[ıi]m|yapt[ıi]m|oldu) /)) return "next";
  if (short && has(/ tekrar /)) return "explain";
  return null;
}
