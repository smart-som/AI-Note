import { getAcceptedText, getSourceLabel } from "@/lib/note-utils";
import type { NoteRecord } from "@/lib/types";

const PDF_PAGE_HEIGHT = 792;
const PDF_PAGE_WIDTH = 612;
const PDF_MARGIN = 54;
const PDF_LINE_HEIGHT = 16;
const PDF_FONT_SIZE = 12;
const PDF_MAX_CHARS_PER_LINE = 82;
const textEncoder = new TextEncoder();

function getUtf8Length(value: string) {
  return textEncoder.encode(value).length;
}

function sanitizeFilenamePart(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function sanitizePdfText(value: string) {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/[^\x20-\x7E]/g, "?");
}

function wrapLine(line: string, maxChars = PDF_MAX_CHARS_PER_LINE) {
  const trimmed = line.trimEnd();

  if (!trimmed) {
    return [""];
  }

  const words = trimmed.split(/\s+/);
  const wrapped: string[] = [];
  let current = "";

  for (const word of words) {
    if (word.length > maxChars) {
      if (current) {
        wrapped.push(current);
        current = "";
      }

      for (let index = 0; index < word.length; index += maxChars) {
        wrapped.push(word.slice(index, index + maxChars));
      }

      continue;
    }

    const next = current ? `${current} ${word}` : word;

    if (next.length > maxChars) {
      wrapped.push(current);
      current = word;
      continue;
    }

    current = next;
  }

  if (current) {
    wrapped.push(current);
  }

  return wrapped.length ? wrapped : [""];
}

function paginateText(text: string) {
  const maxLinesPerPage = Math.floor((PDF_PAGE_HEIGHT - PDF_MARGIN * 2) / PDF_LINE_HEIGHT);
  const lines = text
    .split(/\r?\n/)
    .flatMap((line) => wrapLine(line));
  const pages: string[][] = [];

  for (let index = 0; index < lines.length; index += maxLinesPerPage) {
    pages.push(lines.slice(index, index + maxLinesPerPage));
  }

  return pages.length ? pages : [[""]];
}

function buildPdfContentStream(lines: string[]) {
  const startY = PDF_PAGE_HEIGHT - PDF_MARGIN - PDF_FONT_SIZE;
  const operations = [
    "q",
    "0.9 g",
    "BT",
    "/F1 44 Tf",
    "0.7071 0.7071 -0.7071 0.7071 170 320 Tm",
    "(smart-som) Tj",
    "ET",
    "Q",
    "BT",
    `/F1 ${PDF_FONT_SIZE} Tf`,
    `${PDF_MARGIN} ${startY} Td`,
    `${PDF_LINE_HEIGHT} TL`,
  ];

  lines.forEach((line, index) => {
    const command = `(${sanitizePdfText(line)}) Tj`;
    operations.push(index === 0 ? command : `T* ${command}`);
  });

  operations.push("ET");
  return operations.join("\n");
}

function buildPdfDocument(text: string) {
  const pages = paginateText(text);
  const objects = new Map<number, string>();
  const pageIds = pages.map((_, index) => 3 + index * 2);
  const contentIds = pages.map((_, index) => 4 + index * 2);
  const fontId = 3 + pages.length * 2;

  objects.set(1, "<< /Type /Catalog /Pages 2 0 R >>");
  objects.set(
    2,
    `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`,
  );

  pages.forEach((page, index) => {
    const content = buildPdfContentStream(page);
    const contentId = contentIds[index];
    const pageId = pageIds[index];

    objects.set(
      contentId,
      `<< /Length ${getUtf8Length(content)} >>\nstream\n${content}\nendstream`,
    );
    objects.set(
      pageId,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PDF_PAGE_WIDTH} ${PDF_PAGE_HEIGHT}] /Resources << /Font << /F1 ${fontId} 0 R >> >> /Contents ${contentId} 0 R >>`,
    );
  });

  objects.set(fontId, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");

  let pdf = "%PDF-1.4\n";
  const offsets = [0];

  for (let index = 1; index <= fontId; index += 1) {
    offsets[index] = getUtf8Length(pdf);
    pdf += `${index} 0 obj\n${objects.get(index)}\nendobj\n`;
  }

  const xrefStart = getUtf8Length(pdf);
  pdf += `xref\n0 ${fontId + 1}\n`;
  pdf += "0000000000 65535 f \n";

  for (let index = 1; index <= fontId; index += 1) {
    pdf += `${String(offsets[index]).padStart(10, "0")} 00000 n \n`;
  }

  pdf += `trailer\n<< /Size ${fontId + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
  return pdf;
}

export function buildNoteExportText(note: NoteRecord) {
  const acceptedText = getAcceptedText(note).trim() || "No note content has been saved yet.";

  return [
    note.title,
    "",
    `Source: ${getSourceLabel(note.source_type, note.source_provider)}`,
    `Version: ${note.accepted_version === "improved" ? "Improved" : "Original"}`,
    `Updated: ${new Date(note.updated_at).toISOString()}`,
    "",
    acceptedText,
  ].join("\n");
}

export function copyNoteToClipboard(note: NoteRecord) {
  return navigator.clipboard.writeText(buildNoteExportText(note));
}

export function downloadNoteAsPdf(note: NoteRecord) {
  const pdf = buildPdfDocument(buildNoteExportText(note));
  const blob = new Blob([pdf], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = `${sanitizeFilenamePart(note.title) || "note"}.pdf`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  setTimeout(() => URL.revokeObjectURL(url), 0);
}
