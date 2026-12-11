import { useAuth } from "../AuthProvider";

export function AuthServiceNotice() {
  const { configured } = useAuth();
  if (configured) return null;

  return (
    <p className="mb-5 rounded-md border border-gold/50 bg-cream px-4 py-3 text-sm leading-6 text-ink/75" role="status">
      Supabase Auth is not configured in this environment. No credentials will be sent. Add the environment values and apply the documented migration to enable authentication.
    </p>
  );
}
