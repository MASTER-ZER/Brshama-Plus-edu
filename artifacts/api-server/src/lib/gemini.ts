import { GoogleGenerativeAI } from "@google/generative-ai";

const KEYS = [
  process.env.GOOGLE_API_KEY1,
  process.env.GOOGLE_API_KEY2,
  process.env.GEMINI_KEY_3,
].filter(Boolean) as string[];

if (KEYS.length === 0) {
  console.warn("[Gemini] No API keys found. AI features will be unavailable.");
}

let currentIndex = 0;

function getNextKey(): { key: string; index: number } {
  const index = currentIndex % KEYS.length;
  currentIndex = (currentIndex + 1) % KEYS.length;
  return { key: KEYS[index], index };
}

export interface GeminiRequest {
  prompt: string;
  systemInstruction?: string;
  temperature?: number;
  maxOutputTokens?: number;
}

export interface GeminiResponse {
  text: string;
  keyIndex: number;
}

export async function callGemini(
  request: GeminiRequest,
  attempt = 0
): Promise<GeminiResponse> {
  if (KEYS.length === 0) {
    throw new Error("No Gemini API keys configured.");
  }

  const { key, index } = getNextKey();
  const keyLabel = `GEMINI_KEY_${index + 1}`;

  console.log(`[Gemini] Using key: ${keyLabel} (attempt ${attempt + 1})`);

  try {
    const genAI = new GoogleGenerativeAI(key);
    const model = genAI.getGenerativeModel({
      model: "gemini-1.5-flash",
      systemInstruction: request.systemInstruction,
      generationConfig: {
        temperature: request.temperature ?? 0.7,
        maxOutputTokens: request.maxOutputTokens ?? 2048,
      },
    });

    const result = await model.generateContent(request.prompt);
    const text = result.response.text();

    console.log(`[Gemini] Success with ${keyLabel} — ${text.length} chars returned`);
    return { text, keyIndex: index };
  } catch (err: any) {
    const isRateLimit =
      err?.status === 429 ||
      err?.message?.includes("429") ||
      err?.message?.toLowerCase().includes("quota") ||
      err?.message?.toLowerCase().includes("rate limit");

    if (isRateLimit && attempt < KEYS.length - 1) {
      console.warn(`[Gemini] Rate limit hit on key ${keyLabel}, rotating to next key...`);
      return callGemini(request, attempt + 1);
    }

    console.error(`[Gemini] Error on key ${keyLabel}:`, err?.message || err);
    throw err;
  }
}

export async function streamGemini(
  request: GeminiRequest,
  onChunk: (text: string) => void,
  attempt = 0
): Promise<void> {
  if (KEYS.length === 0) throw new Error("No Gemini API keys configured.");

  const { key, index } = getNextKey();
  const keyLabel = `GEMINI_KEY_${index + 1}`;

  console.log(`[Gemini] Streaming with key: ${keyLabel} (attempt ${attempt + 1})`);

  try {
    const genAI = new GoogleGenerativeAI(key);
    const model = genAI.getGenerativeModel({
      model: "gemini-1.5-flash",
      systemInstruction: request.systemInstruction,
      generationConfig: {
        temperature: request.temperature ?? 0.7,
        maxOutputTokens: request.maxOutputTokens ?? 2048,
      },
    });

    const result = await model.generateContentStream(request.prompt);
    for await (const chunk of result.stream) {
      const text = chunk.text();
      if (text) onChunk(text);
    }

    console.log(`[Gemini] Stream complete with ${keyLabel}`);
  } catch (err: any) {
    const isRateLimit =
      err?.status === 429 ||
      err?.message?.includes("429") ||
      err?.message?.toLowerCase().includes("quota");

    if (isRateLimit && attempt < KEYS.length - 1) {
      console.warn(`[Gemini] Rate limit on stream with ${keyLabel}, rotating...`);
      return streamGemini(request, onChunk, attempt + 1);
    }

    console.error(`[Gemini] Stream error on ${keyLabel}:`, err?.message || err);
    throw err;
  }
}
