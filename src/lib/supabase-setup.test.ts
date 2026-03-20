import { describe, expect, it } from "vitest";
import {
  SupabaseSetupError,
  getSupabaseSetupIssue,
  getSupabaseSetupMessage,
  isSupabaseSetupError,
  normalizeSupabaseError,
} from "@/lib/supabase-setup";

describe("supabase setup helpers", () => {
  it("detects a missing notes table", () => {
    const error = new Error("Could not find the table 'public.notes' in the schema cache");

    expect(getSupabaseSetupIssue(error)).toBe("notes_table_missing");
    expect(isSupabaseSetupError(error)).toBe(true);
  });

  it("detects a missing storage bucket", () => {
    const error = new Error("Bucket not found");

    expect(getSupabaseSetupIssue(error)).toBe("audio_bucket_missing");
    expect(getSupabaseSetupMessage(error)).toContain("audio bucket");
  });

  it("wraps setup errors in a typed error", () => {
    const error = normalizeSupabaseError(
      new Error("Could not find the table 'public.notes' in the schema cache"),
    );

    expect(error).toBeInstanceOf(SupabaseSetupError);
    expect(error.message).toContain("Signal Notes table");
  });

  it("leaves non-setup errors as regular errors", () => {
    const error = normalizeSupabaseError(new Error("Permission denied"), "Fallback");

    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(SupabaseSetupError);
    expect(error.message).toBe("Permission denied");
  });
});
