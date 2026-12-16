"use client";

import Link from "next/link";
import { FormEvent, Suspense, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { SelectMenu } from "@/components/SelectMenu";
import { ghanaRegions, useSureRent } from "@/lib/store";

const regionOptions = [{ value: "", label: "Select a region" }, ...ghanaRegions.map((region) => ({ value: region, label: region }))];

export default function EditPropertyPage() {
  return <Suspense fallback={<main className="workspace-page"><p>Loading property details…</p></main>}><EditPropertyContent/></Suspense>;
}

function EditPropertyContent() {
  const { data, currentUser, updateData, addNotice } = useSureRent();
  const params = useParams<{ id: string }>();
  const propertyId = decodeURIComponent(params.id);
  const property = useMemo(() => data.properties.find((item) => item.id === propertyId), [data.properties, propertyId]);
  const [message, setMessage] = useState("");
  const [regionSelection, setRegionSelection] = useState<{ propertyId: string; value: string } | null>(null);
  const region = regionSelection?.propertyId === propertyId ? regionSelection.value : property?.region ?? "";

  if (!currentUser) return <main className="workspace-page"><div className="empty-state"><strong>Owner sign-in required</strong><Link className="primary-button" href={`/auth/sign-in?next=/properties/${encodeURIComponent(propertyId)}/edit`}>Sign in</Link></div></main>;
  const owner = currentUser;
  if (owner.role !== "owner") return <main className="workspace-page"><div className="empty-state"><strong>Property not found</strong><span>Only the property owner can edit this listing.</span><Link className="secondary-button" href="/dashboard">Return to dashboard</Link></div></main>;
  if (!property || property.ownerId !== owner.id) return <main className="workspace-page"><div className="empty-state"><strong>Property not found</strong><span>Only the property owner can edit this listing.</span><Link className="secondary-button" href="/dashboard">Return to dashboard</Link></div></main>;
  const listing = property;

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const title = String(formData.get("title") ?? "").trim();
    const digitalAddress = String(formData.get("digitalAddress") ?? "").trim();
    const town = String(formData.get("town") ?? "").trim();
    const suburb = String(formData.get("suburb") ?? "").trim();
    const landmarks = String(formData.get("landmarks") ?? "").trim();
    const location = [suburb, town, region].filter(Boolean).join(", ");
    const description = String(formData.get("description") ?? "").trim();
    const price = Number(formData.get("price"));
    if (title.length < 5 || !ghanaRegions.includes(region) || town.length < 2 || suburb.length < 2 || digitalAddress.length < 4 || landmarks.length < 3 || description.length < 20 || !Number.isFinite(price) || price <= 0) {
      setMessage("Enter a valid Ghana address, landmarks, title, price and property description.");
      return;
    }
    updateData((current) => ({
      ...current,
      units: current.units.map((unit) => unit.propertyId === listing.id && unit.status === "vacant" && listing.purpose === "rent"
        ? { ...unit, price }
        : unit),
      properties: current.properties.map((item) => item.id === listing.id ? {
        ...item,
        title,
        location,
        digitalAddress,
        region,
        town,
        suburb,
        landmarks,
        description,
        price,
        verification: "pending" as const,
        verifiedAt: undefined,
        reviewedAt: undefined,
        reviewedBy: undefined,
        reviewNote: "Owner changed core listing details; verification review is required again.",
        updatedAt: new Date().toISOString(),
      } : item),
    }));
    addNotice(owner.id, "Listing changes submitted for review", `${title} is temporarily hidden while the revised details are reviewed.`, "/dashboard");
    data.users.filter((user) => user.role === "officer").forEach((officer) => addNotice(officer.id, "Revised listing awaiting review", `${title} was changed by its owner.`, "/review"));
    setMessage("Changes saved. This listing is hidden from search until review is completed.");
  }

  function suspend() {
    if (listing.verification === "suspended") {
      setMessage("This listing is already suspended.");
      return;
    }
    if (!window.confirm("Suspend this listing? It will disappear from public search. Existing tenancy records will be preserved.")) return;
    updateData((current) => ({ ...current, properties: current.properties.map((item) => item.id === listing.id ? { ...item, verification: "suspended" as const } : item) }));
    addNotice(owner.id, "Listing suspended", `${listing.title} was removed from public search.`, "/dashboard");
    setMessage("Listing suspended. Existing agreements and audit records were preserved.");
  }

  return (
    <main className="workspace-page">
      <Link href="/dashboard" className="back-link"><ArrowLeft size={16}/> Owner workspace</Link>
      <div className="workspace-heading"><div><span className="section-kicker">Listing management</span><h1>Edit property</h1><p>{property.title} · {property.id}</p></div><span className={`status ${property.verification === "verified" ? "verified" : "review"}`}>{property.verification}</span></div>
      <div className="demo-warning"><strong>Changes trigger verification</strong><span>Editing core listing details withdraws the public listing until an officer reviews the changed information.</span></div>
      <form className="workspace-panel workspace-form" onSubmit={save}>
        <label>Property title<input name="title" defaultValue={property.title} minLength={5} required/></label>
        <label>GhanaPost GPS digital address<input name="digitalAddress" defaultValue={property.digitalAddress ?? ""} minLength={4} maxLength={40} required/><small>Shared with you and authorised review officers only.</small></label>
        <label>Region<SelectMenu ariaLabel="Property region" options={regionOptions} value={region} onChange={(value) => setRegionSelection({ propertyId, value })}/></label>
        <label>Town / city<input name="town" defaultValue={property.town ?? ""} minLength={2} maxLength={80} required/></label>
        <label>Area / suburb<input name="suburb" defaultValue={property.suburb ?? ""} minLength={2} maxLength={100} required/></label>
        <label>Important nearby landmarks<textarea name="landmarks" defaultValue={property.landmarks ?? ""} rows={2} minLength={3} maxLength={300} required/></label>
        <label>{property.purpose === "sale" ? "Asking price (GH₵)" : "Price (GH₵)"}<input name="price" type="number" min="1" defaultValue={property.price || data.units.find((unit) => unit.propertyId === property.id)?.price || ""} required/></label>
        <label>Description<textarea name="description" rows={6} defaultValue={property.description} minLength={20} maxLength={2000} required/></label>
        {message && <p className="form-feedback" role="status">{message}</p>}
        <div className="form-actions"><Link href="/dashboard" className="secondary-button">Cancel</Link><button className="primary-button" type="submit"><ShieldCheck size={15}/> Save & resubmit for review</button></div>
      </form>
      <section className="workspace-panel suspend-panel"><div><strong>Remove this listing from search</strong><span>Suspending preserves existing agreements and reports; it does not delete records.</span></div><button className="danger-outline-button" onClick={suspend}>Suspend listing</button></section>
    </main>
  );
}
