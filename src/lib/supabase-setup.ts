export type SupabaseSetupIssue =
  | "notes_table_missing"
  | "audio_bucket_missing"
  | "storage_policy_missing";

export class SupabaseSetupError extends Error {
  issue: SupabaseSetupIssue;

  constructor(issue: SupabaseSetupIssue, message = getSupabaseSetupMessage(issue)) {
    super(message);
    this.issue = issue;
    this.name = "SupabaseSetupError";
  }
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === "object" && error !== null && "message" in error) {
    const message = (error as { message?: unknown }).message;

    if (typeof message === "string") {
      return message;
    }
  }

  return "";
}

export function getSupabaseSetupIssue(error: unknown): SupabaseSetupIssue | null {
  const message = getErrorMessage(error);

  if (!message) {
    return null;
  }

  if (
    /Could not find the table ['"]?public\.notes['"]? in the schema cache/i.test(message) ||
    /relation ['"]?public\.notes['"]? does not exist/i.test(message)
  ) {
    return "notes_table_missing";
  }

  if (/bucket/i.test(message) && /not found/i.test(message)) {
    return "audio_bucket_missing";
  }

  if (/row-level security policy/i.test(message) && /storage\.objects|objects/i.test(message)) {
    return "storage_policy_missing";
  }

  return null;
}

export function isSupabaseSetupError(error: unknown) {
  return error instanceof SupabaseSetupError || getSupabaseSetupIssue(error) !== null;
}

export function getSupabaseSetupMessage(
  issueOrError: SupabaseSetupIssue | SupabaseSetupError | unknown,
) {
  const issue =
    typeof issueOrError === "string"
      ? issueOrError
      : issueOrError instanceof SupabaseSetupError
        ? issueOrError.issue
        : getSupabaseSetupIssue(issueOrError);

  switch (issue) {
    case "notes_table_missing":
      return "Supabase is connected, but this project is missing the Signal Notes table. Run supabase/schema.sql in the Supabase SQL editor, then reload the app.";
    case "audio_bucket_missing":
      return "Supabase is connected, but this project is missing the Signal Notes audio bucket. Run supabase/schema.sql in the Supabase SQL editor, then reload the app.";
    case "storage_policy_missing":
      return "Supabase is connected, but this project is missing the Signal Notes storage policies. Run supabase/schema.sql in the Supabase SQL editor, then reload the app.";
    default:
      return "Supabase is connected, but this project is missing required Signal Notes database or storage setup. Run supabase/schema.sql in the Supabase SQL editor, then reload the app.";
  }
}

export function normalizeSupabaseError(
  error: unknown,
  fallbackMessage = "Unable to complete the Supabase request.",
) {
  const issue = getSupabaseSetupIssue(error);

  if (issue) {
    return new SupabaseSetupError(issue);
  }

  const message = getErrorMessage(error);
  return new Error(message || fallbackMessage);
}
