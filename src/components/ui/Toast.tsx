import { CheckCircle2, CircleAlert, X } from "lucide-react";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

type ToastTone = "success" | "error" | "info";
interface ToastItem { id: number; title: string; description?: string; tone: ToastTone }
interface ToastContextValue { notify: (toast: Omit<ToastItem, "id">) => void }

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => setToasts((items) => items.filter((item) => item.id !== id)), []);
  const notify = useCallback((toast: Omit<ToastItem, "id">) => {
    const id = Date.now() + Math.random();
    setToasts((items) => [...items.slice(-2), { ...toast, id }]);
    window.setTimeout(() => dismiss(id), 4500);
  }, [dismiss]);
  const value = useMemo(() => ({ notify }), [notify]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed bottom-6 right-6 z-[1000] grid w-full max-w-sm gap-3">
        {toasts.map((toast) => (
          <div className="animate-toast pointer-events-auto flex items-start gap-3 rounded-2xl border border-forest/10 bg-white p-4 shadow-lift" key={toast.id} role={toast.tone === "error" ? "alert" : "status"}>
            {toast.tone === "error"
              ? <CircleAlert aria-hidden="true" className="mt-0.5 shrink-0 text-red-700" size={19} />
              : <CheckCircle2 aria-hidden="true" className="mt-0.5 shrink-0 text-forest-secondary" size={19} />}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-forest">{toast.title}</p>
              {toast.description ? <p className="mt-0.5 text-sm leading-5 text-ink/65">{toast.description}</p> : null}
            </div>
            <button aria-label="Dismiss notification" className="rounded-full p-1 text-ink/45 hover:bg-cream hover:text-forest" onClick={() => dismiss(toast.id)} type="button">
              <X aria-hidden="true" size={15} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside ToastProvider.");
  return context;
}
