import { describe, expect, it } from "vitest";
import {
  buildImprovementInput,
  buildImprovementInstructions,
  normalizeImprovedText,
} from "@/lib/prompts";

describe("note improvement prompts", () => {
  it("includes the expected sections in the instructions", () => {
    expect(buildImprovementInstructions()).toContain("Summary");
    expect(buildImprovementInstructions()).toContain("Action Items");
    expect(buildImprovementInstructions()).toContain("plain text only");
  });

  it("builds a source-aware prompt payload", () => {
    const prompt = buildImprovementInput({
      original_text: "raw bullet list",
      source_provider: "manual_entry",
      source_type: "manual",
      title: "Planning sync",
    });

    expect(prompt).toContain("Title: Planning sync");
    expect(prompt).toContain("Source provider: manual_entry");
    expect(prompt).toContain("raw bullet list");
  });

  it("removes markdown stars from improved text", () => {
    const improved = normalizeImprovedText(
      "**Summary:**\n* Cleaned up note\n* Next step\n",
    );

    expect(improved).toContain("Summary:");
    expect(improved).toContain("- Cleaned up note");
    expect(improved).not.toContain("*");
  });
});
