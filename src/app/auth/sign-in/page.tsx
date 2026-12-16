"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { FormEvent, useState } from "react";
import { useSureRent, type Role } from "@/lib/store";

const demoEmails: Record<Role, string> = {
  owner: "owner@surerent.demo",
  tenant: "tenant@surerent.demo",
  officer: "officer@surerent.demo",
  finance: "finance@surerent.demo",
};

export default function SignInPage() {
  const { data, signIn } = useSureRent();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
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
    const next = new URLSearchParams(window.location.search).get("next");
    router.push(next?.startsWith("/") ? next : "/dashboard");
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
          <div className="demo-warning"><strong>Local demo sign-in</strong><span>Passwords are only checked for length and are never saved or verified. Do not enter a real password.</span></div>
          <form className="auth-form" onSubmit={submit}>
            <label>Email address<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required/></label>
            <label>Password<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} minLength={8} placeholder="At least 8 characters" required/></label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button type="submit">Sign in <ArrowRight size={17}/></button>
          </form>
          <div className="demo-logins"><span>Or open a demo workspace</span><div><button onClick={() => quickSignIn("owner")}>Owner</button><button onClick={() => quickSignIn("tenant")}>Tenant</button><button onClick={() => quickSignIn("officer")}>Review officer</button><button onClick={() => quickSignIn("finance")}>Account officer</button></div></div>
          <p className="auth-switch">New to SureRent? <Link href="/auth/register">Create an account</Link></p>
          <Link className="auth-back" href="/">← Back to property search</Link>
        </div>
      </section>
    </main>
  );
}
