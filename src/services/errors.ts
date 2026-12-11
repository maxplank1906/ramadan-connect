export interface ServiceResult<T> {
  data: T | null;
  error: string | null;
}

export function getSupabaseErrorMessage(error: unknown, fallback: string) {
  if (error && typeof error === "object" && "message" in error) {
    const message = String((error as { message?: unknown }).message ?? "").trim();
    if (message) return message;
  }
  return fallback;
}

export function isExpiredSessionError(error: unknown) {
  const message = error && typeof error === "object" && "message" in error
    ? String((error as { message?: unknown }).message ?? "").toLowerCase()
    : "";
  return message.includes("jwt") || message.includes("session") || message.includes("401") || message.includes("expired");
}
