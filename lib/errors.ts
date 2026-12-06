/** Turns any thrown value (Error, PostgrestError, fetch error) into a user-facing message. */
export function getErrorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (!error) return fallback;
  if (typeof error === "string") return error;
  if (typeof error === "object" && error !== null && "message" in error) {
    const message = String((error as { message: unknown }).message ?? "");
    if (!message) return fallback;
    if (/permission denied|row-level security/i.test(message)) {
      return "You don't have permission to do that.";
    }
    if (/JWT expired|invalid jwt/i.test(message)) {
      return "Your session expired. Please sign in again.";
    }
    if (/duplicate key value.*username/i.test(message)) {
      return "That username is already taken.";
    }
    return message;
  }
  return fallback;
}

/** Error carrying an HTTP status from our own API routes. */
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}
