"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { Suspense, useState, type FormEvent } from "react";
import { useSureRent, type Role } from "@/lib/store";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

const demoEmails: Record<Role, string> = {
  owner: "owner@surerent.demo",
  tenant: "tenant@surerent.demo",
  officer: "officer@surerent.demo",
  finance: "finance@surerent.demo",
};

function safeNextPath(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return "/dashboard";
  }
  return value;
}

export default function SignInPage() {
  return (
    <Suspense fallback={<main className="auth-page"><section className="auth-panel"><div className="auth-form-wrap">Loading sign-in…</div></section></main>}>
      <SignInForm />
    </Suspense>
  );
}

function SignInForm() {
  const { data, signIn } = useSureRent();
  const router = useRouter();
  const searchParams = useSearchParams();
  const cloudAuthEnabled = isSupabaseConfigured();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const confirmationError = searchParams.get("error") === "confirmation"
    ? "That confirmation link could not be verified. Please register again or request a fresh email link."
    : "";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      if (cloudAuthEnabled) {
        const supabase = createSupabaseBrowserClient();
        if (!supabase) throw new Error("Cloud authentication is not configured.");
        const { error: authError } = await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });
        if (authError) {
          setError("We couldn't sign you in. Check your email and password, and confirm your email address if required.");
          return;
        }
        const next = safeNextPath(new URLSearchParams(window.location.search).get("next"));
        router.replace(next);
        router.refresh();
        return;
      }

      const user = data.users.find((item) => item.email.toLowerCase() === email.trim().toLowerCase());
      if (!user) {
        setError("We couldn't find a local demo profile for that email. Create an account or choose a demo profile below.");
        return;
      }
      if (password.length < 8) {
        setError("Enter a password with at least 8 characters.");
        return;
      }
      signIn(user);
      router.push(safeNextPath(new URLSearchParams(window.location.search).get("next")));
    } catch {
      setError("Sign-in is temporarily unavailable. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function quickSignIn(role: Role) {
    const user = data.users.find((item) => item.email === demoEmails[role]);
    if (user) {
      signIn(user);
      router.push(role === "tenant" ? "/properties" : role === "officer" ? "/review" : role === "finance" ? "/reports" : "/dashboard");
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-visual">
        <div className="auth-slideshow">
          {[0, 1, 2].map((slide) => <div className={`auth-slide slide-${slide}`} key={slide}/>)}
        </div>
        <div className="auth-visual-shade"/>
        <div className="auth-visual-content">
          <Link className="auth-logo" href="/"><span>Sure<span>Rent</span></span></Link>
          <div className="auth-quote"><span><ShieldCheck size={16}/> A better way to rent</span><h1>Find a home.<br/>Feel at home.</h1><p>Verified listings, fair prices, and a clear path from viewing to tenancy.</p></div>
          <div className="auth-slide-dots"><i/><i/><i/></div>
        </div>
      </section>
      <section className="auth-panel">
        <div className="auth-form-wrap">
          <span className="auth-kicker">Welcome back</span>
          <h2>Sign in to SureRent</h2>
          <p className="auth-lead">Access your account, saved homes and rental activity.</p>
          {!cloudAuthEnabled && <div className="demo-warning"><strong>Local demo sign-in</strong><span>Passwords are only checked for length and are never saved or verified. Do not enter a real password.</span></div>}
          <form className="auth-form" onSubmit={submit}>
            <label>Email address<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required/></label>
            <label>Password<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} placeholder="At least 8 characters" required/></label>
            {(error || confirmationError) && <p className="form-error" role="alert">{error || confirmationError}</p>}
            <button type="submit" disabled={submitting}>{submitting ? "Signing in…" : "Sign in"} <ArrowRight size={17}/></button>
          </form>
          {!cloudAuthEnabled && <div className="demo-logins"><span>Or open a demo workspace</span><div><button onClick={() => quickSignIn("owner")}>Owner</button><button onClick={() => quickSignIn("tenant")}>Tenant</button><button onClick={() => quickSignIn("officer")}>Review officer</button><button onClick={() => quickSignIn("finance")}>Account officer</button></div></div>}
          <p className="auth-switch">New to SureRent? <Link href="/auth/register">Create an account</Link></p>
          <Link className="auth-back" href="/">← Back to property search</Link>
        </div>
      </section>
    </main>
  );
}
