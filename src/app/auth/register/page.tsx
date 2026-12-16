"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { FormEvent, useState } from "react";
import { makeSureRentId, useSureRent, type Role, type User } from "@/lib/store";

export default function RegisterPage() {
  const { data, signIn, addNotice } = useSureRent();
  const router = useRouter();
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    if (data.users.some((user) => user.email.toLowerCase() === email)) {
      setError("An account already uses this email. Please sign in instead.");
      return;
    }
    const password = String(formData.get("password") ?? "");
    if (password.length < 8) {
      setError("Use a password with at least 8 characters.");
      return;
    }
    const user: User = {
      id: makeSureRentId("USER"),
      name: String(formData.get("name") ?? "").trim(),
      email,
      phone: String(formData.get("phone") ?? "").trim(),
      role: String(formData.get("role")) as Role,
      createdAt: new Date().toISOString(),
    };
    if (user.name.length < 2 || !["owner", "tenant"].includes(user.role)) {
      setError("Enter your name and select an account type.");
      return;
    }
    signIn(user);
    addNotice(user.id, "Welcome to SureRent", "Your demo account is ready. This workspace stores data only in this browser.", "/account");
    router.push(user.role === "owner" ? "/dashboard" : "/properties");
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
          <div className="demo-warning"><strong>Prototype account storage</strong><span>Profile details are stored in this browser only. Passwords are never stored. Do not enter real identity documents or sensitive data.</span></div>
          <form className="auth-form" onSubmit={submit}>
            <label>Full name<input name="name" autoComplete="name" minLength={2} placeholder="Your full name" required/></label>
            <label>Email address<input name="email" type="email" autoComplete="email" placeholder="you@example.com" required/></label>
            <label>Telephone<input name="phone" type="tel" autoComplete="tel" placeholder="+233 ..." required/></label>
            <label>Account type<select name="role" defaultValue="tenant" required><option value="tenant">Looking for a home</option><option value="owner">Property owner</option></select></label>
            <label>Password<input name="password" type="password" autoComplete="new-password" minLength={8} placeholder="At least 8 characters" required/></label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button type="submit">Create account <ArrowRight size={17}/></button>
          </form>
          <p className="auth-switch">Already have an account? <Link href="/auth/sign-in">Sign in</Link></p>
          <Link className="auth-back" href="/">← Back to property search</Link>
        </div>
      </section>
    </main>
  );
}
