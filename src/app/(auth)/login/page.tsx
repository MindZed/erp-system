// src/app/(auth)/login/page.tsx

"use client";

import { useState, useEffect, Suspense } from "react";
import { useSession, signIn, signOut } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import ForgotPasswordModal from "@/app/components/ForgotPasswordModal";

function LoginPageContent() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [passwordChanged, setPasswordChanged] = useState(false);

  useEffect(() => {
    // Check if password was just changed (via sessionStorage or query param)
    const hasSessionFlag =
      typeof window !== "undefined" &&
      sessionStorage.getItem("mindzed_pwd_changed") === "1";
    const hasQueryParam = searchParams.get("passwordChanged") === "1";

    if (hasSessionFlag || hasQueryParam) {
      setPasswordChanged(true);
      if (typeof window !== "undefined") {
        sessionStorage.removeItem("mindzed_pwd_changed");
        // Hide passwordChanged parameter from browser URL bar immediately
        if (window.location.search.includes("passwordChanged")) {
          const cleanUrl = window.location.pathname;
          window.history.replaceState({}, document.title, cleanUrl);
        }
      }
    }
  }, [searchParams]);

  const [error, setError] = useState<string | null>(() =>
    searchParams.get("error") === "deactivated"
      ? "Your account has been deactivated. Please contact your administrator."
      : null
  );
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    const target = e.target as typeof e.target & {
      email: { value: string };
      password: { value: string };
    };
    const email = target.email.value;
    const password = target.password.value;

    try {
      const result = await signIn("credentials", {
        redirect: false,
        email,
        password,
      });

      if (result?.error) {
        setError("Invalid work email or password. Please verify your credentials.");
      } else if (result?.ok) {
        router.push("/dashboard");
      }
    } catch {
      setError("An unexpected authentication error occurred. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#060010] text-text-primary">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-border-subtle border-t-action-red"></div>
          <p className="text-xs font-mono text-text-muted">Loading session...</p>
        </div>
      </div>
    );
  }

  if (session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#060010] p-4">
        <div className="w-full max-w-[420px] rounded-xl border border-border-subtle border-t-2 border-t-primary-container bg-surface-card p-8 text-center shadow-2xl space-y-6">
          <div className="flex justify-center">
            <img
              src="/logos/MindZedLogo.png"
              alt="MindZed Technologies"
              className="h-8 w-auto object-contain"
            />
          </div>

          <div>
            <h1 className="text-lg font-display font-semibold text-text-primary">
              Active Session Detected
            </h1>
            <p className="text-xs text-text-secondary mt-1">
              Signed in as: <span className="font-mono text-text-primary">{session.user?.email}</span>
            </p>
          </div>

          <div className="flex flex-col gap-2.5 pt-2">
            <Link
              href="/dashboard"
              className="w-full h-10 rounded-lg bg-action-red hover:bg-action-red-hover text-white text-xs font-semibold flex items-center justify-center transition-colors"
            >
              Go to Dashboard →
            </Link>
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/login" })}
              className="w-full h-10 rounded-lg bg-surface-elevated hover:bg-surface-elevated/80 border border-border-subtle text-xs font-medium text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-[#060010] text-text-primary p-4 sm:p-6 overflow-hidden">
      {/* Background Ambience: Subtle 24px grid & radial crimson glow */}
      <div
        className="fixed inset-0 pointer-events-none opacity-40"
        style={{
          backgroundImage: "radial-gradient(circle at 1px 1px, rgba(255, 255, 255, 0.03) 1px, transparent 0)",
          backgroundSize: "24px 24px",
        }}
      ></div>
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[550px] bg-[#B33030]/10 rounded-full blur-[140px] pointer-events-none"></div>

      <main className="relative z-10 w-full max-w-[420px] flex flex-col items-center">
        {/* Header Lockup above card */}
        <div className="flex flex-col items-center text-center mb-8">
          <Link href="/" className="mb-3 hover:opacity-95 transition-opacity">
            <img
              src="/logos/MindZedLogo.png"
              alt="MindZed Technologies"
              className="h-8 w-auto object-contain"
            />
          </Link>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-surface-card border border-border-subtle">
            <span className="w-1.5 h-1.5 rounded-full bg-status-success"></span>
            <span className="font-mono text-[11px] text-text-muted tracking-tight">INFINITY ERP v2.0</span>
          </div>
        </div>

        {/* Centered Sign-in Card */}
        <div className="w-full bg-surface-card border border-border-subtle border-t-2 border-t-primary-container rounded-xl p-6 sm:p-8 shadow-2xl">
          <div className="mb-6">
            <h1 className="font-display text-xl sm:text-2xl font-semibold text-text-primary tracking-tight">
              Sign In
            </h1>
            <p className="text-xs text-text-secondary mt-1">
              MindZed Technologies Internal Workspace
            </p>
          </div>

          {passwordChanged && (
            <div className="p-3.5 rounded-lg bg-status-success/10 border border-status-success/30 text-xs text-status-success flex items-start gap-2.5 text-left mb-4">
              <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5 text-status-success">
                check_circle
              </span>
              <div className="space-y-0.5">
                <span className="font-semibold block text-status-success">Password Updated Successfully</span>
                <span className="text-text-secondary text-[11px] block">
                  Your temporary credentials have been rotated. Please sign in with your new permanent password to access the command center.
                </span>
              </div>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            {/* Work Email Input */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-text-secondary" htmlFor="work-email">
                Work Email
              </label>
              <div className="relative">
                <input
                  id="work-email"
                  name="email"
                  type="email"
                  required
                  placeholder="noor@mindzed.tech"
                  className="w-full h-10 bg-canvas-alt border border-border-subtle rounded-lg px-3.5 pr-10 text-xs font-body text-text-primary placeholder:text-text-muted focus:outline-none focus:border-action-red focus:ring-1 focus:ring-action-red transition-all"
                />
                <span className="material-symbols-outlined absolute right-3 top-2.5 text-[18px] text-text-muted pointer-events-none">
                  mail
                </span>
              </div>
            </div>

            {/* Password Input */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-medium text-text-secondary" htmlFor="auth-password">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(true)}
                  className="text-xs text-text-muted hover:text-text-primary transition-colors cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  id="auth-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  placeholder="••••••••••••"
                  className="w-full h-10 bg-canvas-alt border border-border-subtle rounded-lg px-3.5 pr-10 text-xs font-mono text-text-primary placeholder:text-text-muted focus:outline-none focus:border-action-red focus:ring-1 focus:ring-action-red transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label="Toggle password visibility"
                  className="absolute right-2.5 top-2 p-1 text-text-muted hover:text-text-primary rounded transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    {showPassword ? "visibility_off" : "visibility"}
                  </span>
                </button>
              </div>
            </div>

            {/* Remember Device */}
            <div className="pt-1 pb-1">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  defaultChecked
                  className="w-4 h-4 rounded bg-canvas-alt border border-border-strong text-action-red focus:ring-0 focus:ring-offset-0 transition cursor-pointer accent-[#E40014]"
                />
                <span className="text-xs text-text-secondary">Remember this device (30 days)</span>
              </label>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-status-danger/10 border border-status-danger/30 text-status-danger text-xs flex items-center gap-2">
                <span className="material-symbols-outlined text-[16px] shrink-0">info</span>
                <span>{error}</span>
              </div>
            )}

            {/* Primary CTA Button */}
            <button
              id="submit-btn"
              type="submit"
              disabled={isSubmitting}
              className="w-full h-10 bg-action-red hover:bg-action-red-hover active:scale-[0.99] disabled:opacity-70 text-white font-semibold text-xs rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-action-red/50 shadow-sm"
            >
              {isSubmitting ? (
                <>
                  <span className="material-symbols-outlined text-[16px] animate-spin">refresh</span>
                  <span>Signing in...</span>
                </>
              ) : (
                <span>Sign In to Workspace →</span>
              )}
            </button>
          </form>
        </div>

        {/* Below Card Footer */}
        <div className="mt-6 text-center space-y-1">
          <p className="text-xs text-text-muted">
            Internal staff access only — accounts are provisioned by administrators
          </p>
          <p className="text-[11px] text-text-muted/70 font-mono">
            &copy; 2026 MindZed Technologies Pvt Ltd
          </p>
        </div>
      </main>

      <ForgotPasswordModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#060010]" />}>
      <LoginPageContent />
    </Suspense>
  );
}
