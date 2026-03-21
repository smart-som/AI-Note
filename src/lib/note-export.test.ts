import { describe, expect, it } from "vitest";
import { buildNoteExportText } from "@/lib/note-export";
import type { NoteRecord } from "@/lib/types";

describe("buildNoteExportText", () => {
  it("exports the active note version with title and metadata", () => {
    const note: NoteRecord = {
      accepted_version: "improved",
      audio_path: null,
      created_at: "2026-03-20T10:00:00.000Z",
      id: "note-1",
      improved_text: "Polished recap",
      original_text: "Raw recap",
      source_metadata: {},
      source_provider: "manual_entry",
      source_type: "manual",
      status: "ready",
      title: "Planning sync",
      updated_at: "2026-03-21T10:00:00.000Z",
      user_id: "user-1",
    };

    const exported = buildNoteExportText(note);

    expect(exported).toContain("Planning sync");
    expect(exported).toContain("Version: Improved");
    expect(exported).toContain("Polished recap");
    expect(exported).not.toContain("Raw recap");
  });
});
