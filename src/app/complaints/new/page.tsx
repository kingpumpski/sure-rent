"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { makeSureRentId, useSureRent } from "@/lib/store";

const categories = ["Fraudulent listing", "Fake ownership or authority", "Price misrepresentation", "Double booking", "Property condition", "Payment disagreement", "Harassment or discrimination", "Agreement / tenancy dispute", "Other"];

function getPropertyParam() {
  if (typeof window === "undefined") return "";
  return new URLSearchParams(window.location.search).get("property") ?? "";
}

export default function NewComplaintPage() {
  const { data, currentUser, updateData, addNotice } = useSureRent();
  const router = useRouter();
  const [propertyId, setPropertyId] = useState(getPropertyParam);
  const [error, setError] = useState("");

  if (!currentUser) return <main className="workspace-page"><div className="empty-state"><strong>Sign in to report an issue</strong><span>Reports must be attached to a SureRent account so the team can follow up.</span><Link className="primary-button" href="/auth/sign-in?next=/complaints/new">Sign in</Link></div></main>;
  const user = currentUser;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const formData = new FormData(event.currentTarget);
    const category = String(formData.get("category") ?? "");
    const description = String(formData.get("description") ?? "").trim();
    const propertyExists = !propertyId || data.properties.some((property) => property.id === propertyId);
    if (!categories.includes(category) || description.length < 20 || description.length > 3000 || !propertyExists) {
      setError("Choose a report category, provide at least 20 characters of detail, and select a valid listing.");
      return;
    }
    const createdAt = new Date().toISOString();
    const complaint = { id: makeSureRentId("CASE"), userId: user.id, propertyId: propertyId || undefined, category, description, status: "Open" as const, createdAt, history: [{ status: "Open" as const, actorId: user.id, note: "Report submitted.", at: createdAt }] };
    updateData((current) => ({ ...current, complaints: [complaint, ...current.complaints] }));
    data.users.filter((user) => user.role === "officer").forEach((officer) => addNotice(officer.id, `New report ${complaint.id}`, `${category} report submitted for review.`, "/complaints"));
    addNotice(user.id, "Report received", `Your case reference is ${complaint.id}. Keep this reference for follow-up.`, "/complaints");
    router.push("/complaints");
  }

  return (
    <main className="workspace-page">
      <div className="workspace-heading"><div><span className="section-kicker">Customer care</span><h1>Report a concern</h1><p>Record the issue and SureRent case reference for follow-up.</p></div></div>
      <div className="demo-warning"><strong>Not an emergency service</strong><span>This local prototype does not deliver reports to Rent Control, law enforcement, or a support team. For immediate danger or urgent legal issues, contact the appropriate local authorities directly.</span></div>
      <form className="workspace-panel workspace-form" onSubmit={submit}>
        <label>Report category<select name="category" defaultValue="" required><option value="" disabled>Select a category</option>{categories.map((category) => <option key={category}>{category}</option>)}</select></label>
        <label>Related property (optional)<select value={propertyId} onChange={(event) => setPropertyId(event.target.value)}><option value="">Not linked to a property</option>{data.properties.map((property) => <option key={property.id} value={property.id}>{property.title} · {property.location}</option>)}</select></label>
        <label>What happened?<textarea name="description" rows={7} minLength={20} maxLength={3000} placeholder="Include dates and relevant details. Avoid putting identity numbers or bank information in this report." required/></label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="form-actions"><Link href="/complaints" className="secondary-button">View my reports</Link><button type="submit" className="primary-button">Submit report</button></div>
      </form>
    </main>
  );
}
