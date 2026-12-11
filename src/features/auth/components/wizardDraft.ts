export function readWizardDraft<T>(key: string): { step: number; values: Partial<T> } | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { step?: unknown; values?: unknown };
    if (!parsed.values || typeof parsed.values !== "object") return null;
    return {
      step: typeof parsed.step === "number" && Number.isInteger(parsed.step) ? parsed.step : 0,
      values: parsed.values as Partial<T>,
    };
  } catch {
    return null;
  }
}

export function writeWizardDraft<T>(key: string, step: number, values: T) {
  try {
    window.localStorage.setItem(key, JSON.stringify({ step, values }));
    return true;
  } catch {
    return false;
  }
}

export function clearWizardDraft(key: string) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Draft storage is optional; the form still works when storage is disabled.
  }
}
