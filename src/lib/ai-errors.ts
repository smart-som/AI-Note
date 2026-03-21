import { APIConnectionError, APIConnectionTimeoutError, APIError, RateLimitError } from "openai";
import { env, type AIProvider } from "@/lib/env";

type AIAction = "improve" | "transcribe";

const actionLabels: Record<AIAction, string> = {
  improve: "improve the note",
  transcribe: "transcribe the audio",
};

function getProviderLabel(provider: AIProvider) {
  return provider === "gemini" ? "Gemini" : "OpenAI";
}

export class GeminiAPIError extends Error {
  details?: unknown;
  status: number;

  constructor(message: string, options?: { cause?: unknown; details?: unknown; status?: number }) {
    super(message, options);
    this.name = "GeminiAPIError";
    this.details = options?.details;
    this.status = options?.status ?? 500;
  }
}

export class AIRequestError extends Error {
  provider: AIProvider;
  retryable: boolean;
  status: number;

  constructor(
    message: string,
    options?: { cause?: unknown; provider?: AIProvider; retryable?: boolean; status?: number },
  ) {
    super(message, options);
    this.name = "AIRequestError";
    this.provider = options?.provider ?? env.aiProvider;
    this.retryable = options?.retryable ?? false;
    this.status = options?.status ?? 500;
  }
}

function getQuotaMessage(action: AIAction, provider: AIProvider) {
  return `${getProviderLabel(provider)} quota has been exceeded, so we could not ${actionLabels[action]}. Check the API project's billing or credits, then try again.`;
}

function getRateLimitMessage(action: AIAction, provider: AIProvider) {
  return `${getProviderLabel(provider)} is rate limiting requests right now, so we could not ${actionLabels[action]}. Wait a moment and try again.`;
}

function getGatewayMessage(action: AIAction, provider: AIProvider) {
  return `${getProviderLabel(provider)} is temporarily unavailable, so we could not ${actionLabels[action]}. Please retry in a moment.`;
}

function getConnectionMessage(action: AIAction, provider: AIProvider) {
  return `We could not reach ${getProviderLabel(provider)} to ${actionLabels[action]}. Check the network connection and try again.`;
}

function getForbiddenMessage(provider: AIProvider) {
  return `${getProviderLabel(provider)} denied access for this request. Confirm the API project can use the selected model.`;
}

function getUnauthorizedMessage(provider: AIProvider) {
  return `${getProviderLabel(provider)} rejected the API key. Check the configured API key and try again.`;
}

function normalizeOpenAIError(error: unknown, action: AIAction) {
  if (error instanceof RateLimitError || (error instanceof APIError && error.status === 429)) {
    const message = error.message.toLowerCase().includes("quota")
      ? getQuotaMessage(action, "openai")
      : getRateLimitMessage(action, "openai");

    return new AIRequestError(message, {
      cause: error,
      provider: "openai",
      retryable: !error.message.toLowerCase().includes("quota"),
      status: 429,
    });
  }

  if (error instanceof APIConnectionTimeoutError || error instanceof APIConnectionError) {
    return new AIRequestError(getConnectionMessage(action, "openai"), {
      cause: error,
      provider: "openai",
      retryable: true,
      status: 502,
    });
  }

  if (error instanceof APIError && [502, 503, 504].includes(error.status ?? 0)) {
    return new AIRequestError(getGatewayMessage(action, "openai"), {
      cause: error,
      provider: "openai",
      retryable: true,
      status: error.status,
    });
  }

  if (error instanceof APIError && error.status === 401) {
    return new AIRequestError(getUnauthorizedMessage("openai"), {
      cause: error,
      provider: "openai",
      status: 401,
    });
  }

  if (error instanceof APIError && error.status === 403) {
    return new AIRequestError(getForbiddenMessage("openai"), {
      cause: error,
      provider: "openai",
      status: 403,
    });
  }

  return error instanceof Error ? error : new AIRequestError(`Unable to ${actionLabels[action]}.`, { cause: error });
}

function normalizeGeminiError(error: unknown, action: AIAction) {
  if (error instanceof GeminiAPIError) {
    const lowerMessage = error.message.toLowerCase();

    if (error.status === 429) {
      const message = lowerMessage.includes("quota") || lowerMessage.includes("billing")
        ? getQuotaMessage(action, "gemini")
        : getRateLimitMessage(action, "gemini");

      return new AIRequestError(message, {
        cause: error,
        provider: "gemini",
        retryable: !lowerMessage.includes("quota") && !lowerMessage.includes("billing"),
        status: 429,
      });
    }

    if ([502, 503, 504].includes(error.status)) {
      return new AIRequestError(getGatewayMessage(action, "gemini"), {
        cause: error,
        provider: "gemini",
        retryable: true,
        status: error.status,
      });
    }

    if (error.status === 401) {
      return new AIRequestError(getUnauthorizedMessage("gemini"), {
        cause: error,
        provider: "gemini",
        status: 401,
      });
    }

    if (error.status === 403) {
      return new AIRequestError(getForbiddenMessage("gemini"), {
        cause: error,
        provider: "gemini",
        status: 403,
      });
    }

    if (error.status === 400) {
      return new AIRequestError(error.message, {
        cause: error,
        provider: "gemini",
        status: 400,
      });
    }
  }

  return error instanceof Error ? error : new AIRequestError(`Unable to ${actionLabels[action]}.`, { cause: error });
}

export function normalizeAIError(
  error: unknown,
  action: AIAction,
  provider: AIProvider = env.aiProvider,
) {
  if (error instanceof AIRequestError) {
    return error;
  }

  return provider === "gemini"
    ? normalizeGeminiError(error, action)
    : normalizeOpenAIError(error, action);
}

export function getErrorStatus(error: unknown, fallbackStatus = 500) {
  if (error instanceof AIRequestError) {
    return error.status;
  }

  return fallbackStatus;
}
