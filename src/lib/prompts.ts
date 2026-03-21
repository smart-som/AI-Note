import type { NoteRecord } from "@/lib/types";

export function buildImprovementInstructions() {
  return [
    "You convert rough notes or transcripts into clean, factual notes.",
    "Preserve meaning and concrete details from the source.",
    "Do not invent attendees, decisions, or action items.",
    "Use this structure when relevant: Summary, Key Points, Action Items.",
    "If there are no action items, write 'Action Items: None noted.'",
    "Write plain text only, not Markdown.",
    "Do not use asterisks for bullets, emphasis, or headings.",
    "If a list is helpful, use lines that begin with a hyphen.",
    "Use headings like 'Summary:' and 'Action Items:' as plain text.",
    "Keep the tone concise and useful for someone reviewing the session later.",
  ].join(" ");
}

export function buildImprovementInput(note: Pick<NoteRecord, "title" | "source_type" | "source_provider" | "original_text">) {
  return [
    `Title: ${note.title}`,
    `Source type: ${note.source_type}`,
    `Source provider: ${note.source_provider}`,
    "",
    "Original note or transcript:",
    note.original_text ?? "",
  ].join("\n");
}

export function normalizeImprovedText(text: string) {
  return text
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/(^|\s)\*(.*?)\*(?=\s|$)/g, "$1$2")
    .replace(/^\s*\*\s+/gm, "- ")
    .trim();
}
