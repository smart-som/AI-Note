import { describe, expect, it } from "vitest";
import { buildImprovementInput, buildImprovementInstructions } from "@/lib/prompts";

describe("note improvement prompts", () => {
  it("includes the expected sections in the instructions", () => {
    expect(buildImprovementInstructions()).toContain("Summary");
    expect(buildImprovementInstructions()).toContain("Action Items");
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
});
