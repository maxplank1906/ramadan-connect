import { LogOut } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { useToast } from "../../../components/ui/Toast";
import { useAuth } from "../AuthProvider";

interface SignOutButtonProps {
  className?: string;
  label?: string;
  iconOnly?: boolean;
  role?: string;
}

export function SignOutButton({ className = "", iconOnly = false, label = "Log out", role }: SignOutButtonProps) {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const { notify } = useToast();
  const [pending, setPending] = useState(false);

  async function handleSignOut() {
    setPending(true);
    const error = await signOut();
    setPending(false);
    if (error) {
      notify({ tone: "error", title: "Could not log out", description: error });
      return;
    }
    notify({ tone: "success", title: "You have been logged out." });
    navigate("/");
  }

  return (
    <button
      aria-label={iconOnly ? label : undefined}
      className={className}
      disabled={pending}
      onClick={() => void handleSignOut()}
      role={role}
      title={iconOnly ? label : undefined}
      type="button"
    >
      <LogOut aria-hidden="true" size={17} />
      {iconOnly ? null : <span>{pending ? "Logging out…" : label}</span>}
    </button>
  );
}
