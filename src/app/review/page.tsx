"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, ShieldCheck, X } from "lucide-react";
import { useSureRent } from "@/lib/store";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default function ReviewPage() {
  const { data, currentUser, updateData, addNotice, announceAvailableProperty, refreshCloudData } = useSureRent();
  const router = useRouter();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState("");
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const cloudWorkflow = isSupabaseConfigured();
  const pending = data.properties.filter((property) => property.verification === "pending");

  if (!currentUser) return <main className="workspace-page"><div className="empty-state"><strong>Officer sign-in required</strong><span>Verification is limited to the authorised review workspace.</span><Link className="primary-button" href="/auth/sign-in?next=/review">Sign in</Link></div></main>;
  if (currentUser.role !== "officer") return <main className="workspace-page"><div className="empty-state"><strong>Access restricted</strong><span>Only a review officer can access verification cases.</span><Link className="secondary-button" href="/dashboard">Return to dashboard</Link></div></main>;
  const officer = currentUser;

  async function decide(propertyId: string, outcome: "verified" | "rejected") {
    const note = notes[propertyId]?.trim() ?? "";
    if (note.length < 10) {
      setFeedback("Add a review note of at least 10 characters before recording this decision.");
      return;
    }
    const property = data.properties.find((item) => item.id === propertyId);
    if (!property) return;

    if (cloudWorkflow) {
      const supabase = createSupabaseBrowserClient();
      if (!supabase) {
        setFeedback("The review service is unavailable. Please try again.");
        return;
      }
      setSubmittingId(propertyId);
      try {
        const { error } = await supabase.rpc("review_property_submission", {
          p_property_id: propertyId,
          p_decision: outcome === "verified" ? "approved" : "rejected",
          p_review_note: note,
        });
        if (error) {
          setFeedback("The review decision could not be recorded. The submission may have already been processed or your review grant may have expired.");
          setSubmittingId(null);
          return;
        }
        refreshCloudData();
        router.refresh();
        return;
      } catch {
        setFeedback("The review service is temporarily unavailable. Please try again.");
        setSubmittingId(null);
        return;
      }
    }

    updateData((current) => ({
      ...current,
      properties: current.properties.map((item) => item.id === propertyId ? {
        ...item,
        verification: outcome,
        reviewNote: note,
        reviewedBy: officer.id,
        reviewedAt: new Date().toISOString(),
        verifiedAt: outcome === "verified" ? new Date().toISOString() : undefined,
      } : item),
    }));
    addNotice(property.ownerId, outcome === "verified" ? "Property review completed" : "Property submission needs changes", `${property.title}: ${note}`, "/dashboard");
    if (outcome === "verified") announceAvailableProperty({ ...property, verification: "verified" });
    setFeedback(outcome === "verified" ? "Demo review recorded. This is not official ownership verification." : "Rejection reason recorded and sent to the owner.");
  }

  return (
    <main className="workspace-page">
      <div className="workspace-heading"><div><span className="section-kicker">Officer workspace · {cloudWorkflow ? "Staging workflow" : "Demo only"}</span><h1>Verification queue</h1><p>Unverified listings stay out of public search.</p></div><span className="role-pill"><ShieldCheck size={14}/>{pending.length} pending</span></div>
      <div className="demo-warning"><strong>{cloudWorkflow ? "Operational review is not legal title verification" : "No official verification is performed"}</strong><span>{cloudWorkflow ? "Review decisions are stored with an audit record and notify the owner. Officers must record the evidence source and limitations. SureRent does not automatically verify identity, title, physical property or government records and is not connected to Rent Control." : "Decisions saved here are local demonstration data. This prototype does not check identity, title, physical property, or government records and is not connected to Rent Control."}</span></div>
      {feedback && <p className="form-feedback" role="status">{feedback}</p>}
      {pending.length ? <div className="review-list">{pending.map((property) => {
        const owner = data.users.find((user) => user.id === property.ownerId);
        const unitCount = data.units.filter((unit) => unit.propertyId === property.id).length;
        return <article className="review-card" key={property.id}>
          <div className="review-card-heading"><div><span className="section-kicker">{property.type} · {property.id}</span><h2>{property.title}</h2><p>{property.location} · {unitCount} inventory units</p></div><span className="status review">Pending review</span></div>
          <p className="review-description">{property.description}</p>
          <div className="review-owner"><strong>Address details (restricted)</strong><span>GhanaPost GPS: {property.digitalAddress ?? "Not supplied"} · Town: {property.town ?? "Not supplied"} · Region: {property.region ?? "Not supplied"} · Area: {property.suburb ?? property.location} · Landmarks: {property.landmarks ?? "Not supplied"}</span></div>
          <div className="review-owner"><strong>Submitted by</strong><span>{owner?.name ?? (cloudWorkflow ? "Authenticated owner account linked" : "Unknown owner")} · {owner?.email ?? (cloudWorkflow ? "Contact details restricted" : "No email")}</span></div>
          <form onSubmit={(event) => { event.preventDefault(); void decide(property.id, "verified"); }} className="review-decision">
            <label>Review note / evidence reference<textarea value={notes[property.id] ?? ""} onChange={(event) => setNotes({ ...notes, [property.id]: event.target.value })} minLength={10} maxLength={1000} placeholder="Record what was checked, the source, and any limitations. Do not claim checks that were not performed." required/></label>
            <div className="form-actions"><button type="button" className="danger-outline-button" disabled={submittingId === property.id} onClick={() => { void decide(property.id, "rejected"); }}><X size={15}/> Reject submission</button><button type="submit" className="primary-button" disabled={submittingId === property.id}><Check size={15}/> {submittingId === property.id ? "Recording…" : cloudWorkflow ? "Approve listing" : "Record demo approval"}</button></div>
          </form>
        </article>;
      })}</div> : <div className="empty-state"><ShieldCheck size={29}/><strong>No properties waiting for review</strong><span>New owner submissions will appear here.</span></div>}
    </main>
  );
}
