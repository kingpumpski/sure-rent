"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { makeSureRentId, useSureRent, type Role, type User } from "@/lib/store";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

function safeNextPath(value: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return "/dashboard";
  }
  return value;
}

export default function RegisterPage() {
  const { data, signIn, addNotice } = useSureRent();
  const router = useRouter();
  const cloudAuthEnabled = isSupabaseConfigured();
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmationSent, setConfirmationSent] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setConfirmationSent(false);
    setSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    const phone = String(formData.get("phone") ?? "").trim();
    const role = String(formData.get("role") ?? "tenant") as Role;
    const password = String(formData.get("password") ?? "");

    if (name.length < 2 || name.length > 160 || !["owner", "tenant"].includes(role) || phone.length < 6 || phone.length > 32) {
      setError("Enter a valid name and phone number, then select an available account type.");
      setSubmitting(false);
      return;
    }
    if (password.length < 10) {
      setError("Use a password with at least 10 characters.");
      setSubmitting(false);
      return;
    }

    try {
      if (cloudAuthEnabled) {
        const supabase = createSupabaseBrowserClient();
        if (!supabase) throw new Error("Cloud authentication is not configured.");
        const next = safeNextPath(new URLSearchParams(window.location.search).get("next"));
        const redirectTo = new URL("/auth/callback", window.location.origin);
        redirectTo.searchParams.set("next", next);
        const { data: authData, error: authError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: name, phone, account_type: role },
            emailRedirectTo: redirectTo.toString(),
          },
        });
        if (authError) {
          setError("We couldn't create your account. Check the details and try again, or sign in if you already registered.");
          return;
        }
        if (authData.session) {
          router.replace(next);
          router.refresh();
        } else {
          setConfirmationSent(true);
        }
        return;
      }

      if (data.users.some((user) => user.email.toLowerCase() === email)) {
        setError("An account already uses this email. Please sign in instead.");
        return;
      }
      if (password.length < 8) {
        setError("Use a password with at least 8 characters.");
        return;
      }
      const user: User = {
        id: makeSureRentId("USER"),
        name,
        email,
        phone,
        role,
        createdAt: new Date().toISOString(),
      };
      signIn(user);
      addNotice(user.id, "Welcome to SureRent", "Your demo account is ready. This workspace stores data only in this browser.", "/account");
      router.push(user.role === "owner" ? "/dashboard" : "/properties");
    } catch {
      setError("Registration is temporarily unavailable. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-visual">
        <div className="auth-slideshow">{[0, 1, 2].map((slide) => <div className={`auth-slide slide-${slide}`} key={slide}/>)}</div><div className="auth-visual-shade"/>
        <div className="auth-visual-content"><Link className="auth-logo" href="/"><span>Sure<span>Rent</span></span></Link><div className="auth-quote"><span><ShieldCheck size={16}/> Your next chapter starts here</span><h1>Move with<br/>confidence.</h1><p>Join a more transparent property community for Ghana.</p></div><div className="auth-slide-dots"><i/><i/><i/></div></div>
      </section>
      <section className="auth-panel">
        <div className="auth-form-wrap register-form-wrap">
          <span className="auth-kicker">Get started</span><h2>Create your account</h2><p className="auth-lead">Set up your tenant or property owner profile.</p>
          {!cloudAuthEnabled && <div className="demo-warning"><strong>Prototype account storage</strong><span>Profile details are stored in this browser only. Passwords are never stored. Do not enter real identity documents or sensitive data.</span></div>}
          {cloudAuthEnabled && <div className="demo-warning"><strong>Secure account registration</strong><span>Owner or tenant is a self-declared account category. Review officer and finance permissions are assigned separately by an authorised administrator.</span></div>}
          <form className="auth-form" onSubmit={submit}>
            <label>Full name<input name="name" autoComplete="name" minLength={2} maxLength={160} placeholder="Your full name" required/></label>
            <label>Email address<input name="email" type="email" autoComplete="email" placeholder="you@example.com" required/></label>
            <label>Telephone<input name="phone" type="tel" autoComplete="tel" minLength={6} maxLength={32} placeholder="+233 ..." required/></label>
            <label>Account type<select name="role" defaultValue="tenant" required><option value="tenant">Looking for a home</option><option value="owner">Property owner</option></select></label>
            <label>Password<input name="password" type="password" autoComplete="new-password" minLength={cloudAuthEnabled ? 10 : 8} placeholder={cloudAuthEnabled ? "At least 10 characters" : "At least 8 characters"} required/></label>
            {error && <p className="form-error" role="alert">{error}</p>}
            {confirmationSent && <p className="form-feedback" role="status">Your account request has been received. Check your email for the confirmation link before signing in.</p>}
            <button type="submit" disabled={submitting}>{submitting ? "Creating account…" : "Create account"} <ArrowRight size={17}/></button>
          </form>
          <p className="auth-switch">Already have an account? <Link href="/auth/sign-in">Sign in</Link></p>
          <Link className="auth-back" href="/">← Back to property search</Link>
        </div>
      </section>
    </main>
  );
}
