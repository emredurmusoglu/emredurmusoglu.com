import { getCloudflareContext } from "@opennextjs/cloudflare";

import { matchCommand } from "@/lib/evde/commands";

/**
 * Sesli komut: telefonun yakaladığı kısa ses parçası burada yazıya dökülüp
 * komuta çevriliyor. iOS, ana ekrana eklenen uygulamalarda tarayıcının kendi
 * ses tanımasını çalıştırmadığı için bu yol gerekiyor.
 *
 * Ses hiçbir yere kaydedilmiyor ve duyulan söz geri dönmüyor, sadece komutun
 * adı dönüyor. Böylece adres dışarıdan bedava bir yazıya dökme servisi gibi
 * de kullanılamıyor.
 */

const MODEL = "@cf/openai/whisper-large-v3-turbo";
/** 16 kHz, 16 bit, tek kanal: 5 saniye ≈ 160 KB */
const MAX_BYTES = 200_000;

type Env = {
  AI?: {
    run(
      model: string,
      input: { audio: string; language: string; vad_filter: boolean },
    ): Promise<{ text?: string }>;
  };
  KOMUT_LIMIT?: { limit(options: { key: string }): Promise<{ success: boolean }> };
};

const reply = (body: object, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") !== "same-origin") {
    return reply({ error: "origin" }, 403);
  }
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BYTES) {
    return reply({ error: "size" }, 413);
  }

  let env: Env;
  try {
    env = getCloudflareContext().env as unknown as Env;
  } catch {
    // next dev: Worker bağlantıları yok
    return reply({ error: "unavailable" }, 503);
  }
  if (!env.AI) return reply({ error: "unavailable" }, 503);

  const visitor = request.headers.get("cf-connecting-ip") ?? "yerel";
  if (env.KOMUT_LIMIT && !(await env.KOMUT_LIMIT.limit({ key: visitor })).success) {
    return reply({ error: "limit" }, 429);
  }

  const audio = Buffer.from(await request.arrayBuffer());
  if (audio.length < 1000 || audio.length > MAX_BYTES || audio.toString("latin1", 0, 4) !== "RIFF") {
    return reply({ error: "audio" }, 400);
  }

  try {
    const { text } = await env.AI.run(MODEL, {
      audio: audio.toString("base64"),
      language: "tr",
      vad_filter: true,
    });
    return reply({ command: matchCommand(text ?? "") });
  } catch (error) {
    console.error("Sesli komut çözülemedi", error);
    return reply({ error: "model" }, 502);
  }
}
