import { APIConnectionError, APIError, RateLimitError } from "openai";
import { describe, expect, it } from "vitest";
import { AIRequestError, GeminiAPIError, getErrorStatus, normalizeAIError } from "@/lib/ai-errors";

describe("normalizeAIError", () => {
  it("maps OpenAI quota-related 429 errors to a billing message", () => {
    const error = new RateLimitError(
      429,
      { error: { message: "You exceeded your current quota" } },
      "You exceeded your current quota, please check your plan and billing details.",
      new Headers(),
    );

    const normalized = normalizeAIError(error, "improve", "openai");

    expect(normalized).toBeInstanceOf(AIRequestError);
    expect(normalized.message).toContain("OpenAI quota has been exceeded");
    expect(getErrorStatus(normalized)).toBe(429);
  });

  it("maps Gemini gateway failures to a retryable service message", () => {
    const error = new GeminiAPIError("Bad Gateway", { status: 502 });

    const normalized = normalizeAIError(error, "transcribe", "gemini");

    expect(normalized).toBeInstanceOf(AIRequestError);
    expect(normalized.message).toContain("Gemini is temporarily unavailable");
    expect(getErrorStatus(normalized)).toBe(502);
  });

  it("maps OpenAI connection issues to a retryable network message", () => {
    const error = new APIConnectionError({ message: "Connection failed" });

    const normalized = normalizeAIError(error, "transcribe", "openai");

    expect(normalized).toBeInstanceOf(AIRequestError);
    expect(normalized.message).toContain("could not reach OpenAI");
    expect((normalized as AIRequestError).retryable).toBe(true);
    expect(getErrorStatus(normalized)).toBe(502);
  });

  it("keeps Gemini bad request messages intact for actionable feedback", () => {
    const error = new GeminiAPIError("Gemini inline audio prompts currently support files up to 20 MB.", {
      status: 400,
    });

    const normalized = normalizeAIError(error, "transcribe", "gemini");

    expect(normalized).toBeInstanceOf(AIRequestError);
    expect(normalized.message).toContain("20 MB");
    expect(getErrorStatus(normalized)).toBe(400);
  });

  it("maps generic OpenAI gateway responses", () => {
    const error = new APIError(502, { error: { message: "Bad Gateway" } }, "Bad Gateway", new Headers());

    const normalized = normalizeAIError(error, "transcribe", "openai");

    expect(normalized).toBeInstanceOf(AIRequestError);
    expect(normalized.message).toContain("temporarily unavailable");
    expect(getErrorStatus(normalized)).toBe(502);
  });
});
