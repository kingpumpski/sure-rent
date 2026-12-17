"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { Heart, ShieldCheck, UserRound } from "lucide-react";
import { PropertyCard } from "@/components/PropertyCard";
import { useSureRent } from "@/lib/store";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default function AccountPage() {
  const { data, currentUser, updateData, addNotice } = useSureRent();
  const [message, setMessage] = useState("");
  const cloudAccount = isSupabaseConfigured();
  const [saving, setSaving] = useState(false);
  const [supabaseStatus, setSupabaseStatus] = useState<{ configured: boolean; reachable: boolean; message: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/supabase-status", { cache: "no-store" })
      .then((response) => response.json())
      .then((status: { configured: boolean; reachable: boolean; message: string }) => {
        if (!cancelled) setSupabaseStatus(status);
      })
      .catch(() => {
        if (!cancelled) setSupabaseStatus({ configured: false, reachable: false, message: "Supabase status could not be checked." });
      });
    return () => { cancelled = true; };
  }, []);

  if (!currentUser) {
    return <main className="workspace-page"><section className="empty-state"><UserRound size={30}/><strong>Sign in to manage your account</strong><span>Your profile and saved homes are connected to your demo account.</span><Link className="primary-button" href="/auth/sign-in?next=/account">Sign in</Link></section></main>;
  }
  const user = currentUser;
  const savedProperties = data.properties.filter((property) => data.favorites.some((favorite) => favorite.userId === user.id && favorite.propertyId === property.id));

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    const formData = new FormData(event.currentTarget);
    const name = String(formData.get("name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    const phone = String(formData.get("phone") ?? "").trim();
    if (name.length < 2 || !email.includes("@") || phone.length < 6) {
      setMessage("Enter a valid name, email and phone number.");
      setSaving(false);
      return;
    }
    if (cloudAccount) {
      const supabase = createSupabaseBrowserClient();
      if (!supabase) {
        setMessage("Cloud profile service is unavailable.");
        setSaving(false);
        return;
      }
      try {
        const { data: updatedProfile, error } = await supabase
          .from("profiles")
          .update({ full_name: name, phone })
          .eq("id", user.id)
          .select("id")
          .maybeSingle();
        if (error || !updatedProfile) {
          setMessage("Your profile could not be updated. Please try again.");
          setSaving(false);
          return;
        }
        window.location.reload();
        return;
      } catch {
        setMessage("Your profile could not be updated. Please try again.");
        setSaving(false);
        return;
      }
    }
    if (data.users.some((existing) => existing.id !== user.id && existing.email.toLowerCase() === email)) {
      setMessage("That email address is already associated with another local profile.");
      setSaving(false);
      return;
    }
    updateData((current) => ({ ...current, users: current.users.map((item) => item.id === user.id ? { ...item, name, email, phone } : item) }));
    addNotice(user.id, "Account profile updated", "Your profile details were updated in this browser.", "/account");
    setMessage("Profile saved.");
    setSaving(false);
  }

  return (
    <main className="workspace-page">
      <div className="workspace-heading"><div><span className="section-kicker">Account settings</span><h1>Your account</h1><p>Manage your profile, role and saved properties.</p></div><span className="role-pill"><ShieldCheck size={14}/>{user.role}</span></div>
      <div className="account-layout">
        <section className="workspace-panel">
          <div className="workspace-panel-heading"><UserRound size={18}/><div><h2>Personal details</h2><p>Keep your contact details up to date.</p></div></div>
          <form className="workspace-form" onSubmit={saveProfile}>
            <label>Full name<input name="name" defaultValue={user.name} required minLength={2}/></label>
            <label>Email address<input name="email" type="email" defaultValue={user.email} required readOnly={cloudAccount}/>{cloudAccount && <small>Email changes are managed through the secure authentication flow.</small>}</label>
            <label>Phone number<input name="phone" type="tel" defaultValue={user.phone} required/></label>
            <label>Account role<input value={user.role === "owner" ? "Property owner" : user.role === "officer" ? "Review officer" : "Property seeker"} readOnly/></label>
            {message && <p className="form-feedback" role="status">{message}</p>}
            <button type="submit" className="primary-button" disabled={saving}>{saving ? "Saving…" : "Save changes"}</button>
          </form>
          <div className="demo-warning account-warning"><strong>{cloudAccount ? "Cloud profile connected" : "Local demo account"}</strong><span>{cloudAccount ? "Your name and phone number are saved to your authenticated Supabase profile. Saved properties and the remaining operational workspaces are still prototype data." : "Profile and saved-property data are stored only in this browser. This prototype does not provide production authentication or secure identity verification."}</span></div>
          {supabaseStatus && <div className={`integration-status ${supabaseStatus.reachable ? "connected" : "pending"}`} role="status"><strong>Cloud account connection</strong><span>{supabaseStatus.message}</span></div>}
        </section>
        <aside className="workspace-panel account-shortcuts">
          <h2>Quick links</h2>
          <Link href="/notifications">Notifications <span>{data.notifications.filter((notice) => notice.userId === user.id && !notice.readAt).length} unread</span></Link>
          <Link href="/agreements">Tenancy agreements <span>{data.agreements.filter((agreement) => agreement.ownerId === user.id || agreement.tenantId === user.id).length}</span></Link>
          <Link href="/complaints">My reports <span>{data.complaints.filter((complaint) => complaint.userId === user.id).length}</span></Link>
          {user.role === "owner" && <Link href="/inventory">Room & bed inventory <span>Manage</span></Link>}
          {user.role === "officer" && <Link href="/review">Verification queue <span>{data.properties.filter((property) => property.verification === "pending").length} pending</span></Link>}
        </aside>
      </div>
      <section className="saved-properties"><div className="section-heading"><div><span className="section-kicker"><Heart size={13}/>Saved by you</span><h2>Saved properties</h2></div></div>
        {savedProperties.length ? <div className="property-grid">{savedProperties.map((property) => <PropertyCard key={property.id} property={property}/>)}</div> : <div className="empty-state compact"><Heart size={24}/><strong>No saved properties yet</strong><span>Save a vacant home from search to find it here.</span><Link href="/properties" className="secondary-button">Browse properties</Link></div>}
      </section>
    </main>
  );
}
