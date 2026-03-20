import OpenAI from "openai";
import { env, isOpenAIConfigured } from "@/lib/env";
import { buildImprovementInput, buildImprovementInstructions } from "@/lib/prompts";
import type { NoteRecord } from "@/lib/types";

let client: OpenAI | null = null;

function getOpenAIClient() {
  if (!isOpenAIConfigured()) {
    throw new Error("OpenAI is not configured. Add OPENAI_API_KEY to continue.");
  }

  client ??= new OpenAI({
    apiKey: env.openAiApiKey,
  });

  return client;
}

export async function transcribeAudio(file: File) {
  const openai = getOpenAIClient();
  const result = await openai.audio.transcriptions.create({
    file,
    model: env.transcriptionModel,
  });

  return result.text.trim();
}

export async function improveNote(
  note: Pick<NoteRecord, "title" | "source_provider" | "source_type" | "original_text">,
) {
  const openai = getOpenAIClient();
  const response = await openai.responses.create({
    instructions: buildImprovementInstructions(),
    input: buildImprovementInput(note),
    model: env.noteModel,
  });

  return response.output_text.trim();
}
