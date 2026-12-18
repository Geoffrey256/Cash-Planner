import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { toast } from "sonner";

import { lovable } from "@/integrations/lovable/index";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

/** Google's multicolour "G", reproduced exactly per Google's branding guidelines. */
function GoogleMark() {
  return (
    <svg
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={18}
      height={18}
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

const GOOGLE_BUTTON_STYLE = {
  backgroundColor: "#FFFFFF",
  borderColor: "#747775",
  color: "#1F1F1F",
  paddingLeft: "12px",
  paddingRight: "12px",
  gap: "10px",
} as const;

/**
 * The sign-in gate. Shown by AppShell whenever there is no session, so every
 * page stays protected without each route repeating the check.
 */
export function SignInScreen() {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [busy, setBusy] = useState<"google" | "lovable" | "credentials" | null>(null);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [contact, setContact] = useState("");

  async function submitCredentials(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy("credentials");

    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim().toLowerCase(),
          password,
          options: {
            data: { full_name: fullName.trim(), contact: contact.trim() },
            emailRedirectTo: window.location.origin,
          },
        });

        if (error) {
          toast.error(error.message);
          return;
        }

        toast.success(
          data.session
            ? "Your account has been created."
            : "Account created. Check your email to confirm your address before signing in.",
        );
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (error) {
        toast.error(error.message);
        return;
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Authentication failed. Please try again.",
      );
    } finally {
      setBusy(null);
    }
  }

  async function signIn(provider: "google" | "lovable") {
    setBusy(provider);
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: window.location.origin,
    });

    if (result.error) {
      toast.error(result.error.message ?? "Sign-in didn't complete. Please try again.");
      setBusy(null);
      return;
    }

    // The browser is on its way to the provider; nothing else to do here.
    if (result.redirected) return;

    setBusy(null);
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-primary p-12 text-primary-foreground lg:flex">
        <div className="flex items-center gap-2">
          <CompassMark />
          <span className="display text-lg">Cash Flow Compass</span>
        </div>

        <div className="space-y-6">
          <h1 className="display text-5xl leading-[1.05]">
            Every shilling,
            <br />
            accounted for.
          </h1>
          <p className="max-w-md text-sm leading-relaxed opacity-80">
            Define each cash inflow by stream, source, amount and frequency. Then watch expected
            income against what actually arrived — across your personal and business money.
          </p>

          <p className="text-xs opacity-70">Illustrative example — not your financial records.</p>
          <dl className="max-w-md space-y-3 border-t border-primary-foreground/20 pt-6 text-sm">
            <div className="flex items-baseline justify-between">
              <dt className="opacity-70">Expected this month</dt>
              <dd className="num">UGX 4,850,000</dd>
            </div>
            <div className="flex items-baseline justify-between">
              <dt className="opacity-70">Actually received</dt>
              <dd className="num">UGX 3,610,000</dd>
            </div>
            <div className="flex items-baseline justify-between">
              <dt className="opacity-70">Cash out</dt>
              <dd className="num">UGX 2,140,000</dd>
            </div>
          </dl>
        </div>

        <p className="text-xs opacity-60">
          Personal and business money, kept apart but seen together.
        </p>
      </div>

      <div className="flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-sm space-y-8">
          <div className="space-y-2 lg:hidden">
            <div className="flex items-center gap-2">
              <CompassMark />
              <span className="display text-lg">Cash Flow Compass</span>
            </div>
          </div>

          <div className="space-y-1">
            <h2 className="display text-3xl">
              {mode === "signup" ? "Create your account" : "Sign in"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {mode === "signup"
                ? "Use your email and password to get started. Your records stay private to your account."
                : "Sign in with your email and password. Your records stay private to your account."}
            </p>
          </div>

          <form className="space-y-4" onSubmit={submitCredentials}>
            {mode === "signup" ? (
              <>
                <div className="space-y-2">
                  <Label htmlFor="full-name">Full name</Label>
                  <Input
                    id="full-name"
                    name="full-name"
                    autoComplete="name"
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contact">Contact number</Label>
                  <Input
                    id="contact"
                    name="contact"
                    type="tel"
                    autoComplete="tel"
                    value={contact}
                    onChange={(event) => setContact(event.target.value)}
                    required
                  />
                </div>
              </>
            ) : null}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                minLength={6}
              />
            </div>
            {mode === "signin" ? (
              <div className="text-right">
                <Link
                  to="/forgot-password"
                  className="text-sm font-medium text-primary underline-offset-4 hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
            ) : null}
            <Button type="submit" className="h-11 w-full" disabled={busy !== null}>
              {busy === "credentials"
                ? mode === "signup"
                  ? "Creating account…"
                  : "Signing in…"
                : mode === "signup"
                  ? "Create account"
                  : "Sign in with email"}
            </Button>
          </form>

          <p className="text-center text-sm text-muted-foreground">
            {mode === "signup" ? "Already have an account?" : "New to Cash Flow Compass?"}{" "}
            <button
              type="button"
              className="font-medium text-primary underline-offset-4 hover:underline"
              onClick={() => setMode(mode === "signup" ? "signin" : "signup")}
            >
              {mode === "signup" ? "Sign in" : "Create an account"}
            </button>
          </p>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">Or continue with</span>
            </div>
          </div>

          <div className="space-y-3">
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full"
              style={GOOGLE_BUTTON_STYLE}
              disabled={busy !== null}
              onClick={() => signIn("google")}
            >
              <GoogleMark />
              Continue with Google
            </Button>

            <Button
              type="button"
              variant="outline"
              className="h-11 w-full"
              disabled={busy !== null}
              onClick={() => signIn("lovable")}
            >
              <LovableMark />
              Continue with Lovable
            </Button>
          </div>

          <p className="text-xs text-muted-foreground">
            Amounts are recorded in Ugandan shillings (UGX).
          </p>
        </div>
      </div>
    </div>
  );
}

function CompassMark() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width={22}
      height={22}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="m15.5 8.5-2.1 5-5 2.1 2.1-5z" />
    </svg>
  );
}
