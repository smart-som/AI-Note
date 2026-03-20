import { describe, expect, it } from "vitest";
import { buildAudioPath, deriveNoteTitle, formatDuration, getAcceptedText, mergeSourceMetadata } from "@/lib/note-utils";

describe("note utils", () => {
  it("prefers an explicit title", () => {
    expect(deriveNoteTitle("Weekly review", undefined, "manual")).toBe("Weekly review");
  });

  it("derives a title from original text when title is missing", () => {
    expect(
      deriveNoteTitle(undefined, "This is a rough transcript from a long customer call", "manual"),
    ).toContain("This is a rough transcript");
  });

  it("returns the improved text when it is accepted", () => {
    expect(
      getAcceptedText({
        accepted_version: "improved",
        improved_text: "Polished note",
        original_text: "Raw note",
      }),
    ).toBe("Polished note");
  });

  it("formats durations as minutes and seconds", () => {
    expect(formatDuration(125)).toBe("02:05");
  });

  it("merges metadata patches without losing earlier keys", () => {
    expect(
      mergeSourceMetadata(
        { file_name: "clip.webm", mime_type: "audio/webm" },
        { recording_seconds: 90 },
      ),
    ).toEqual({
      file_name: "clip.webm",
      mime_type: "audio/webm",
      recording_seconds: 90,
    });
  });

  it("builds a user-scoped storage path", () => {
    const path = buildAudioPath("note-1", "user-1", "Customer Call.m4a");
    expect(path.startsWith("user-1/note-1/")).toBe(true);
    expect(path.endsWith("customer-call.m4a")).toBe(true);
  });
});
