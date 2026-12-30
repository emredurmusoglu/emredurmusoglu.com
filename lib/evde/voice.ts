import type { Command } from "./commands";

/**
 * Sesli komut dinleyicisi. Mikrofonu sürekli dinliyor ama sesi sürekli
 * göndermiyor: ortam gürültüsünün üstüne çıkan kısa bir konuşma bitince sadece
 * o parça (en çok 4 saniye) /evde/komut adresine gidiyor.
 */

export type VoiceState =
  | "off"
  | "starting"
  | "listening"
  | "hearing"
  | "thinking"
  | "denied"
  | "failed";

const RATE = 16_000;
const MAX_MS = 4_000;
const MIN_MS = 120;
const SILENCE_MS = 550;
const PRE_ROLL_MS = 350;
/** Sık nefes ve ip sesleri art arda istek üretmesin */
const PER_MINUTE = 20;

function rms(chunk: Float32Array): number {
  let sum = 0;
  for (const sample of chunk) sum += sample * sample;
  return Math.sqrt(sum / chunk.length);
}

/** Parçaları birleştirip 16 kHz, 16 bit tek kanallı WAV'a çevirir */
export function encodeWav(chunks: Float32Array[], rate: number): ArrayBuffer {
  const length = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const joined = new Float32Array(length);
  let at = 0;
  for (const chunk of chunks) {
    joined.set(chunk, at);
    at += chunk.length;
  }

  const ratio = rate / RATE;
  const count = Math.floor(length / ratio);
  const buffer = new ArrayBuffer(44 + count * 2);
  const view = new DataView(buffer);
  const ascii = (offset: number, value: string) =>
    [...value].forEach((char, i) => view.setUint8(offset + i, char.charCodeAt(0)));

  ascii(0, "RIFF");
  view.setUint32(4, 36 + count * 2, true);
  ascii(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, RATE, true);
  view.setUint32(28, RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  ascii(36, "data");
  view.setUint32(40, count * 2, true);

  for (let i = 0; i < count; i++) {
    // Aralığın ortalaması: basit ama konuşma için yeterli bir süzgeç
    const from = Math.floor(i * ratio);
    const to = Math.max(from + 1, Math.floor((i + 1) * ratio));
    let sum = 0;
    for (let j = from; j < to; j++) sum += joined[j] ?? 0;
    const value = Math.max(-1, Math.min(1, sum / (to - from)));
    view.setInt16(44 + i * 2, value * 0x7fff, true);
  }
  return buffer;
}

/** Konuşmanın başını ve sonunu bulur; tarayıcıdan bağımsız, denenebilir. */
export class SpeechCutter {
  private noise = 0.004;
  private recent: Float32Array[] = [];
  private current: Float32Array[] | null = null;
  private loud = 0;
  private quietMs = 0;
  private spokenMs = 0;
  private overflow = false;
  readonly chunkMs: number;

  constructor(
    private readonly rate: number,
    chunkSize = 2048,
  ) {
    this.chunkMs = (chunkSize / rate) * 1000;
  }

  get hearing(): boolean {
    return this.current !== null;
  }

  reset() {
    this.recent = [];
    this.current = null;
    this.loud = 0;
  }

  push(chunk: Float32Array): Float32Array[] | null {
    const level = rms(chunk);
    const threshold = Math.max(0.01, this.noise * 3);
    const speaking = level > threshold;

    if (!this.current) {
      this.recent.push(chunk);
      while (this.recent.length * this.chunkMs > PRE_ROLL_MS) this.recent.shift();
      if (!speaking) {
        this.loud = 0;
        this.noise = this.noise * 0.95 + level * 0.05;
        return null;
      }
      this.loud += 1;
      // Tek bir tıkırtı değil, art arda iki parça ses olsun
      if (this.loud < 2) return null;
      this.current = [...this.recent];
      this.recent = [];
      this.quietMs = 0;
      this.spokenMs = 2 * this.chunkMs;
      this.overflow = false;
      return null;
    }

    this.current.push(chunk);
    if (speaking) {
      this.quietMs = 0;
      this.spokenMs += this.chunkMs;
    } else {
      this.quietMs += this.chunkMs;
    }

    if (this.current.length * this.chunkMs > MAX_MS) {
      // Komut bu kadar uzun olmaz: sohbet ya da müzik. Gürültü seviyesini
      // yukarı çekip susmasını bekliyoruz.
      this.overflow = true;
      this.current = this.current.slice(-1);
      this.noise = Math.min(0.08, this.noise * 1.5 + level * 0.1);
    }

    if (this.quietMs < SILENCE_MS) return null;
    const clip = this.current;
    const keep = !this.overflow && this.spokenMs >= MIN_MS;
    this.current = null;
    this.loud = 0;
    return keep ? clip : null;
  }
}

export class VoiceListener {
  private stream: MediaStream | null = null;
  private context: AudioContext | null = null;
  private cutter: SpeechCutter | null = null;
  private muted = false;
  private busy = false;
  private stopped = true;
  private sent: number[] = [];
  private failures = 0;

  constructor(
    private readonly onState: (state: VoiceState) => void,
    private readonly onCommand: (command: Command) => void,
  ) {}

  /** İzin penceresi için bir dokunuşun içinden çağrılmalı */
  async start(): Promise<void> {
    if (!this.stopped) return;
    this.stopped = false;
    this.failures = 0;
    this.onState("starting");
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("mikrofon yok");
      const context = new AudioContext();
      this.context = context;
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      if (this.stopped) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      this.stream = stream;
      await context.audioWorklet.addModule("/evde-mikrofon.js");
      await context.resume();
      const node = new AudioWorkletNode(context, "evde-mikrofon", { numberOfOutputs: 1 });
      const silent = context.createGain();
      silent.gain.value = 0;
      context.createMediaStreamSource(stream).connect(node).connect(silent).connect(context.destination);
      this.cutter = new SpeechCutter(context.sampleRate);
      node.port.onmessage = (event: MessageEvent<Float32Array>) => this.feed(event.data);
      this.onState("listening");
    } catch (error) {
      const denied = error instanceof DOMException && error.name === "NotAllowedError";
      this.stop();
      this.onState(denied ? "denied" : "failed");
    }
  }

  stop() {
    this.stopped = true;
    this.stream?.getTracks().forEach((track) => track.stop());
    void this.context?.close().catch(() => {});
    this.stream = null;
    this.context = null;
    this.cutter = null;
    this.onState("off");
  }

  /** Uygulama konuşurken kendi sesini komut sanmasın */
  setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) this.cutter?.reset();
  }

  /** Arka plandan dönünce: iOS mikrofonu kapatmış olabilir */
  async wake() {
    if (this.stopped) return;
    const track = this.stream?.getAudioTracks()[0];
    if (!track || track.readyState === "ended") {
      this.stop();
      await this.start();
      return;
    }
    await this.context?.resume().catch(() => {});
  }

  private feed(chunk: Float32Array) {
    if (this.stopped || this.muted || this.busy || !this.cutter || !this.context) return;
    const before = this.cutter.hearing;
    const clip = this.cutter.push(chunk);
    if (clip) void this.send(encodeWav(clip, this.context.sampleRate));
    else if (before !== this.cutter.hearing) {
      this.onState(this.cutter.hearing ? "hearing" : "listening");
    }
  }

  private async send(wav: ArrayBuffer) {
    const now = Date.now();
    this.sent = this.sent.filter((time) => now - time < 60_000);
    if (this.sent.length >= PER_MINUTE) {
      this.onState("listening");
      return;
    }
    this.sent.push(now);
    this.busy = true;
    this.onState("thinking");
    try {
      const response = await fetch("/evde/komut", {
        method: "POST",
        headers: { "Content-Type": "audio/wav" },
        body: wav,
        signal: AbortSignal.timeout(6_000),
      });
      if (!response.ok) throw new Error(String(response.status));
      const { command } = (await response.json()) as { command: Command | null };
      this.failures = 0;
      if (command && !this.stopped) this.onCommand(command);
    } catch {
      this.failures += 1;
    } finally {
      this.busy = false;
      this.cutter?.reset();
      if (!this.stopped) {
        if (this.failures >= 3) {
          this.stop();
          this.onState("failed");
        } else this.onState("listening");
      }
    }
  }
}
