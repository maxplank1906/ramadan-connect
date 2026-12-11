import { Navigate, Outlet, useLocation } from "react-router";
import { ErrorMessage } from "../../components/ui/ErrorMessage";
import { Loading } from "../../components/ui/Loading";
import { useAuth } from "./AuthProvider";
import type { AppRole } from "./authSchemas";

function GuardStatus() {
  const { accountError, refreshAccount } = useAuth();

  if (accountError) {
    return (
      <section className="mx-auto max-w-3xl px-5 py-16 sm:px-8">
        <ErrorMessage message={accountError} title="Could not verify access" />
        <button className="mt-4 text-sm font-semibold text-forest underline underline-offset-2" onClick={() => void refreshAccount()} type="button">
          Try again
        </button>
      </section>
    );
  }

  return <Outlet />;
}

export function RequireAuth() {
  const { configured, isLoading, user } = useAuth();
  const location = useLocation();

  if (isLoading) return <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8"><Loading label="Checking your session..." /></div>;
  if (!configured) {
    return (
      <section className="mx-auto max-w-3xl px-5 py-16 sm:px-8">
        <ErrorMessage message="Supabase Auth and the profile migration must be configured before protected pages can be used." title="Authentication is not configured" />
      </section>
    );
  }
  if (!user) return <Navigate replace state={{ from: location }} to="/sign-in" />;
  return <GuardStatus />;
}

export function RequireRole({ role }: { role: AppRole }) {
  const { accountError, isLoading, roles, user } = useAuth();
  const location = useLocation();

  if (isLoading) return <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8"><Loading label="Checking your permissions..." /></div>;
  if (!user) return <Navigate replace state={{ from: location }} to="/sign-in" />;
  if (accountError) return <GuardStatus />;
  if (!roles.includes(role)) return <Navigate replace to="/dashboard" />;
  return <Outlet />;
}
