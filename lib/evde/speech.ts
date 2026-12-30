/** Uygulamanın kendi sesi: Türkçe anlatım ve geri sayım sesleri. */

let context: AudioContext | null = null;
let voice: SpeechSynthesisVoice | null = null;
let onTalking: ((talking: boolean) => void) | null = null;
let quietTimer: ReturnType<typeof setTimeout> | undefined;

/** Uygulama konuşurken haber verir; dinleyici o sırada susturuluyor */
export function onSpeaking(listener: ((talking: boolean) => void) | null) {
  onTalking = listener;
}

function pickVoice() {
  const voices = speechSynthesis.getVoices().filter((item) => item.lang.startsWith("tr"));
  voice = voices.find((item) => item.localService) ?? voices[0] ?? null;
}

/** iOS sesi ancak bir dokunuşun içinden açılırsa çalıyor */
export function unlockAudio() {
  context ??= new AudioContext();
  void context.resume().catch(() => {});
  if ("speechSynthesis" in window) {
    pickVoice();
    speechSynthesis.addEventListener?.("voiceschanged", pickVoice);
  }
}

function talking(ms: number) {
  onTalking?.(true);
  clearTimeout(quietTimer);
  quietTimer = setTimeout(() => onTalking?.(false), ms);
}

export function speak(text: string) {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const line = new SpeechSynthesisUtterance(text);
  line.lang = "tr-TR";
  if (voice) line.voice = voice;
  line.rate = 1.02;
  // "Bitti" olayı bazı iPhone'larda gelmiyor; süreyi uzunluktan tahmin edip
  // olay gelirse erken bitiriyoruz.
  talking(1200 + text.length * 85);
  line.onend = () => talking(300);
  speechSynthesis.speak(line);
}

export function hush() {
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  talking(150);
}

export function beep(kind: "tick" | "start" | "end") {
  if (!context || context.state !== "running") return;
  const now = context.currentTime;
  const notes = { tick: [[660, 0.09]], start: [[990, 0.28]], end: [[880, 0.14], [1175, 0.3]] }[kind];
  let at = now;
  for (const [frequency, length] of notes) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.28, at + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(at);
    oscillator.stop(at + length);
    at += length;
  }
}
