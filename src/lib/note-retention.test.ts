import { describe, expect, it } from "vitest";
import { NOTE_RETENTION_DAYS, getNoteExpiryCutoff, isNoteExpired } from "@/lib/note-retention";

describe("note retention", () => {
  it("uses a seven-day retention window", () => {
    expect(NOTE_RETENTION_DAYS).toBe(7);
  });

  it("computes the retention cutoff from the current time", () => {
    const now = new Date("2026-03-21T12:00:00.000Z");

    expect(getNoteExpiryCutoff(now).toISOString()).toBe("2026-03-14T12:00:00.000Z");
  });

  it("marks notes older than the cutoff as expired", () => {
    const now = new Date("2026-03-21T12:00:00.000Z");

    expect(isNoteExpired("2026-03-13T11:59:59.000Z", now)).toBe(true);
    expect(isNoteExpired("2026-03-15T00:00:00.000Z", now)).toBe(false);
  });
});
