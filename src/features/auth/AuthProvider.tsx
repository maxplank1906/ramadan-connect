import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase } from "../../lib/supabase";
import type { AppRole, LoginValues, ProfileSetupValues, RequestedActivity, SignUpValues } from "./authSchemas";
import * as authService from "../../services/authService";
import * as profileService from "../../services/profileService";

export interface UserProfile {
  user_id: string;
  full_name: string;
  phone: string | null;
  preferred_city: string;
  requested_activities: RequestedActivity[];
  organizer_status: "not_requested" | "pending" | "verified" | "rejected";
  created_at: string;
}

interface AuthContextValue {
  configured: boolean;
  isLoading: boolean;
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  roles: AppRole[];
  accountError: string | null;
  signUp: (values: SignUpValues) => Promise<{ error: string | null; needsEmailConfirmation: boolean }>;
  signIn: (values: LoginValues) => Promise<string | null>;
  resendEmailConfirmation: (email: string) => Promise<string | null>;
  sendPasswordReset: (email: string) => Promise<string | null>;
  updatePassword: (password: string) => Promise<string | null>;
  updateProfile: (values: ProfileSetupValues) => Promise<string | null>;
  signOut: () => Promise<string | null>;
  refreshAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function friendlyAuthError(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  const normalized = message.toLowerCase();

  if (normalized.includes("email not confirmed") || normalized.includes("email_not_confirmed")) return "Confirm your email address before signing in. Check your inbox or resend the confirmation link.";
  if (normalized.includes("invalid login credentials")) return "Email or password is incorrect.";
  if (normalized.includes("already registered") || normalized.includes("user already exists")) return "An account with this email already exists. Try signing in instead.";
  if (normalized.includes("password") && normalized.includes("weak")) return "Choose a stronger password and try again.";
  if (normalized.includes("rate limit") || normalized.includes("too many requests")) return "Too many attempts. Wait a few minutes and try again.";
  if (normalized.includes("network") || normalized.includes("fetch")) return "We could not reach the authentication service. Check your connection and try again.";
  return "Authentication could not be completed. Check your details and try again.";
}

function isRequestedActivity(value: string): value is RequestedActivity {
  return ["donor", "volunteer", "organizer", "assistance_seeker"].includes(value);
}

function isAppRole(value: string): value is AppRole {
  return value === "donor" || value === "volunteer" || value === "organizer" || value === "admin";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [accountError, setAccountError] = useState<string | null>(null);
  const activeUserId = useRef<string | null>(null);

  async function loadAccount(userId: string) {
    if (!supabase) return;
    activeUserId.current = userId;
    setIsLoading(true);

    let profileResult: Awaited<ReturnType<typeof profileService.getProfile>>;
    let rolesResult: Awaited<ReturnType<typeof profileService.getRoles>>;
    try {
      [profileResult, rolesResult] = await Promise.all([
        profileService.getProfile(userId),
        profileService.getRoles(userId),
      ]);
    } catch {
      if (activeUserId.current !== userId) return;
      setProfile(null);
      setRoles([]);
      setAccountError("We could not reach Supabase to verify your account permissions. Check the connection and try again; protected areas remain unavailable.");
      setIsLoading(false);
      return;
    }

    if (activeUserId.current !== userId) return;
    if (profileResult.error || rolesResult.error) {
      setProfile(null);
      setRoles([]);
      setAccountError("We could not verify your account permissions. Protected areas remain unavailable; try again or sign out.");
      setIsLoading(false);
      return;
    }

    const profileRow = profileResult.data as {
      user_id: string;
      full_name: string;
      phone: string | null;
      preferred_city: string;
      requested_activities: string[];
      organizer_status: "not_requested" | "pending" | "verified" | "rejected";
      created_at: string;
    } | null;
    setProfile(profileRow ? {
      ...profileRow,
      preferred_city: profileRow.preferred_city,
      requested_activities: Array.isArray(profileRow.requested_activities)
        ? profileRow.requested_activities.filter((activity: string) => isRequestedActivity(activity))
        : [],
      organizer_status: profileRow.organizer_status,
    } as UserProfile : null);
    const databaseRoles = (rolesResult.data ?? [])
      .map((role) => role as string)
      .filter(isAppRole);
    const requestedMemberRoles = (profileRow?.requested_activities ?? [])
      .filter((activity: string): activity is AppRole => activity === "donor" || activity === "volunteer");
    setRoles([...new Set([...databaseRoles, ...requestedMemberRoles])]);
    setAccountError(null);
    setIsLoading(false);
  }

  useEffect(() => {
    if (!supabase) {
      setIsLoading(false);
      return;
    }

    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setAccountError(null);
      if (!nextSession) {
        activeUserId.current = null;
        setProfile(null);
        setRoles([]);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      queueMicrotask(() => {
        if (active) void loadAccount(nextSession.user.id);
      });
    });

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) {
        setAccountError("Your session could not be restored. Please sign in again.");
        setSession(null);
        setIsLoading(false);
        return;
      }

      setSession(data.session);
      if (data.session) {
        void loadAccount(data.session.user.id);
      } else {
        activeUserId.current = null;
        setIsLoading(false);
      }
    }).catch(() => {
      if (!active) return;
      setAccountError("Your session could not be restored because Supabase could not be reached. Please try signing in again.");
      setSession(null);
      setIsLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  async function signUp(values: SignUpValues) {
    if (!supabase) {
      return { error: "Authentication is not configured. Add the Supabase environment variables and apply the auth migration.", needsEmailConfirmation: false };
    }

    try {
      const result = await authService.signUp(values);
      if (result.error) return { error: friendlyAuthError(new Error(result.error)), needsEmailConfirmation: false };
      if (result.data?.needsEmailConfirmation) return { error: null, needsEmailConfirmation: true };
      if (session?.user) void loadAccount(session.user.id);
      return { error: null, needsEmailConfirmation: false };
    } catch (error) {
      return { error: friendlyAuthError(error), needsEmailConfirmation: false };
    }

  }

  async function signIn(values: LoginValues) {
    try {
      const result = await authService.signIn(values);
      return result.error ? friendlyAuthError(new Error(result.error)) : null;
    } catch (error) {
      return friendlyAuthError(error);
    }
  }

  async function resendEmailConfirmation(email: string) {
    try {
      const result = await authService.resendEmailConfirmation(email);
      return result.error ? friendlyAuthError(new Error(result.error)) : null;
    } catch (error) {
      return friendlyAuthError(error);
    }
  }

  async function sendPasswordReset(email: string) {
    try {
      const result = await authService.sendPasswordReset(email);
      return result.error ? friendlyAuthError(new Error(result.error)) : null;
    } catch (error) {
      return friendlyAuthError(error);
    }
  }

  async function updatePassword(password: string) {
    if (!session) return "Your password reset session has expired. Request a new reset link.";
    try {
      const result = await authService.updatePassword(password);
      return result.error ? friendlyAuthError(new Error(result.error)) : null;
    } catch (error) {
      return friendlyAuthError(error);
    }
  }

  async function updateProfile(values: ProfileSetupValues) {
    if (!session) return "Your session has expired. Sign in again to update your profile.";
    try {
      const result = await profileService.updateProfile(session.user.id, values);
      if (result.error) return friendlyAuthError(new Error(result.error));
      await loadAccount(session.user.id);
      return null;
    } catch (error) {
      return friendlyAuthError(error);
    }
  }

  async function signOut() {
    try {
      const result = await authService.signOut();
      return result.error ? friendlyAuthError(new Error(result.error)) : null;
    } catch (error) {
      return friendlyAuthError(error);
    }
  }

  async function refreshAccount() {
    if (session?.user) await loadAccount(session.user.id);
  }

  const value: AuthContextValue = {
    configured: isSupabaseConfigured,
    isLoading,
    user: session?.user ?? null,
    session,
    profile,
    roles,
    accountError,
    signUp,
    signIn,
    resendEmailConfirmation,
    sendPasswordReset,
    updatePassword,
    updateProfile,
    signOut,
    refreshAccount,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider.");
  return context;
}