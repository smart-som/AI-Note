import OpenAI from "openai";
import { AIRequestError, GeminiAPIError } from "@/lib/ai-errors";
import { env, getAIProviderLabel, isAIConfigured } from "@/lib/env";
import {
  buildImprovementInput,
  buildImprovementInstructions,
  normalizeImprovedText,
} from "@/lib/prompts";
import type { NoteRecord } from "@/lib/types";

const AI_REQUEST_TIMEOUT_MS = 45_000;
const MAX_GEMINI_AUDIO_BYTES = 20 * 1024 * 1024;
const MAX_IMPROVEMENT_SOURCE_CHARS = 20_000;

type GeminiGenerateContentResponse = {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
  error?: {
    code?: number;
    message?: string;
    status?: string;
  };
};

let openAiClient: OpenAI | null = null;

function createTimeoutSignal(timeoutMs: number) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  return {
    clear: () => clearTimeout(timeoutId),
    signal: controller.signal,
  };
}

function assertAIConfigured() {
  if (!isAIConfigured()) {
    throw new Error(
      `${getAIProviderLabel()} is not configured. Add the required API key for the selected AI provider to continue.`,
    );
  }
}

function getOpenAIClient() {
  assertAIConfigured();

  openAiClient ??= new OpenAI({
    apiKey: env.openAiApiKey,
    maxRetries: 1,
    timeout: AI_REQUEST_TIMEOUT_MS,
  });

  return openAiClient;
}

function assertImprovementInputSize(
  note: Pick<NoteRecord, "original_text">,
) {
  if ((note.original_text ?? "").length > MAX_IMPROVEMENT_SOURCE_CHARS) {
    throw new AIRequestError(
      `This note is too long to improve safely in one request. Shorten it to ${MAX_IMPROVEMENT_SOURCE_CHARS.toLocaleString()} characters or less, then try again.`,
      { provider: env.aiProvider, status: 400 },
    );
  }
}

function getGeminiEndpoint(model: string) {
  return `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
}

async function callGemini<T>(model: string, payload: object): Promise<T> {
  assertAIConfigured();
  const { clear, signal } = createTimeoutSignal(AI_REQUEST_TIMEOUT_MS);

  let response: Response;

  try {
    response = await fetch(getGeminiEndpoint(model), {
      body: JSON.stringify(payload),
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": env.geminiApiKey,
      },
      method: "POST",
      signal,
    });
  } catch (error) {
    clear();

    if (error instanceof Error && error.name === "AbortError") {
      throw new GeminiAPIError("Gemini request timed out.", { cause: error, status: 504 });
    }

    throw error;
  }

  clear();

  const json = (await response.json().catch(() => null)) as GeminiGenerateContentResponse | null;

  if (!response.ok) {
    const message =
      json?.error?.message || `${getAIProviderLabel("gemini")} request failed with status ${response.status}.`;

    throw new GeminiAPIError(message, {
      details: json,
      status: response.status,
    });
  }

  return json as T;
}

function extractGeminiText(response: GeminiGenerateContentResponse) {
  const text = response.candidates
    ?.flatMap((candidate) => candidate.content?.parts ?? [])
    .map((part) => part.text ?? "")
    .join("")
    .trim();

  if (!text) {
    throw new GeminiAPIError("Gemini returned an empty response.", { status: 502 });
  }

  return text;
}

async function improveWithGemini(
  note: Pick<NoteRecord, "title" | "source_provider" | "source_type" | "original_text">,
) {
  assertImprovementInputSize(note);

  const response = await callGemini<GeminiGenerateContentResponse>(env.geminiNoteModel, {
    contents: [
      {
        role: "user",
        parts: [
          {
            text: `${buildImprovementInstructions()}\n\n${buildImprovementInput(note)}`,
          },
        ],
      },
    ],
  });

  return extractGeminiText(response);
}

async function transcribeWithGemini(file: File) {
  if (file.size > MAX_GEMINI_AUDIO_BYTES) {
    throw new GeminiAPIError(
      "Gemini inline audio prompts currently support files up to 20 MB in this app. Use a smaller recording or switch AI_PROVIDER back to openai for larger uploads.",
      { status: 400 },
    );
  }

  const data = Buffer.from(await file.arrayBuffer()).toString("base64");
  const response = await callGemini<GeminiGenerateContentResponse>(env.geminiTranscriptionModel, {
    contents: [
      {
        role: "user",
        parts: [
          {
            text: "Generate a verbatim transcript of this speech. Return only the transcript text with no summary, headings, or commentary.",
          },
          {
            inline_data: {
              data,
              mime_type: file.type || "audio/webm",
            },
          },
        ],
      },
    ],
  });

  return extractGeminiText(response);
}

export async function transcribeAudio(file: File) {
  if (env.aiProvider === "gemini") {
    return transcribeWithGemini(file);
  }

  const openai = getOpenAIClient();
  const result = await openai.audio.transcriptions.create({
    file,
    model: env.openAiTranscriptionModel,
  });

  return result.text.trim();
}

export async function improveNote(
  note: Pick<NoteRecord, "title" | "source_provider" | "source_type" | "original_text">,
) {
  assertImprovementInputSize(note);

  if (env.aiProvider === "gemini") {
    return normalizeImprovedText(await improveWithGemini(note));
  }

  const openai = getOpenAIClient();
  const response = await openai.responses.create({
    instructions: buildImprovementInstructions(),
    input: buildImprovementInput(note),
    model: env.openAiNoteModel,
  });

  return normalizeImprovedText(response.output_text.trim());
}
