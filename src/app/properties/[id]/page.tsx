"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Bath, BedDouble, Building2, CalendarDays, Heart, MapPin, ShieldCheck } from "lucide-react";
import { FormEvent, useMemo, useState } from "react";
import { DatePicker } from "@/components/DatePicker";
import { formatDate, formatMoney, isSearchable, makeSureRentId, useSureRent } from "@/lib/store";

export default function PropertyDetailPage() {
  return <Suspense fallback={<main className="detail-content"><p>Loading property details…</p></main>}><PropertyDetailContent/></Suspense>;
}

function PropertyDetailContent() {
  const params = useParams<{ id: string }>();
  const id = decodeURIComponent(params.id);
  const { data, currentUser, updateData, addNotice } = useSureRent();
  const router = useRouter();
  const property = useMemo(() => data.properties.find((item) => item.id === id), [data.properties, id]);
  const [preferredDate, setPreferredDate] = useState("");
  const [feedback, setFeedback] = useState("");
  const saved = Boolean(property && currentUser && data.favorites.some((favorite) => favorite.userId === currentUser.id && favorite.propertyId === property.id));

  if (!property || !isSearchable(property, data.units)) {
    return <main className="detail-content"><div className="empty-state"><ShieldCheck size={30}/><strong>This accommodation is not available</strong><span>Only verified and confirmed vacant properties can be viewed or enquired about.</span><Link className="secondary-button" href="/properties">Return to available properties</Link></div></main>;
  }

  const listing = property;
  const owner = data.users.find((user) => user.id === listing.ownerId);

  function toggleFavorite() {
    if (!currentUser) { router.push(`/auth/sign-in?next=/properties/${encodeURIComponent(id)}`); return; }
    const userId = currentUser.id;
    updateData((current) => ({ ...current, favorites: saved
      ? current.favorites.filter((favorite) => favorite.userId !== userId || favorite.propertyId !== id)
      : [...current.favorites, { userId, propertyId: id, createdAt: new Date().toISOString() }] }));
  }

  function requestViewing(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!currentUser) { router.push(`/auth/sign-in?next=/properties/${encodeURIComponent(id)}`); return; }
    if (currentUser.role !== "tenant") { setFeedback("Sign in with a seeker account to request a viewing."); return; }
    if (preferredDate < new Date().toISOString().slice(0, 10)) { setFeedback("Choose today or a future date for the viewing."); return; }
    const form = event.currentTarget;
    const formData = new FormData(form);
    const viewing = {
      id: makeSureRentId("VIEW"),
      propertyId: listing.id,
      requesterId: currentUser.id,
      ownerId: listing.ownerId,
      preferredDate,
      message: String(formData.get("message") ?? "").trim(),
      status: "Requested" as const,
      createdAt: new Date().toISOString(),
    };
    updateData((current) => ({ ...current, viewings: [viewing, ...current.viewings] }));
    addNotice(listing.ownerId, "New viewing request", `${currentUser.name} requested a viewing of ${listing.title}.`, "/dashboard");
    setFeedback("Viewing request sent to the property owner.");
    setPreferredDate("");
    form.reset();
  }

  return (
    <main className="detail-page">
      <section className="detail-content">
        <Link href="/properties" className="back-link"><ArrowLeft size={16}/> Back to available properties</Link>
        <div className="detail-layout">
          <div className="detail-main">
            <div className="detail-image" style={{ backgroundImage: `url(${listing.image})` }}>
              <button onClick={toggleFavorite} aria-label={saved ? "Remove from saved" : "Save property"}><Heart size={18} fill={saved ? "currentColor" : "none"}/></button>
              <span><ShieldCheck size={15}/> Verified · Vacant</span>
            </div>
            <div className="detail-info">
              <div><span className="detail-kicker">{listing.type} {listing.purpose === "sale" ? "for sale" : listing.purpose === "lease" ? "for lease" : "for rent"}</span><h1>{listing.title}</h1><p><MapPin size={16}/>{listing.location}</p></div>
              <div className="detail-price"><strong>{formatMoney(listing.price)}</strong><span>{listing.purpose === "sale" ? " asking price" : " / month"}</span></div>
            </div>
            <div className="detail-specs"><span><BedDouble/>{listing.bedrooms} Bedrooms</span><span><Bath/>{listing.bathrooms} Bathrooms</span><span><Building2/>{listing.area}</span></div>
            <div className="detail-description"><h2>About this property</h2><p>{listing.description}</p>{listing.landmarks && <p className="property-landmarks"><strong>Nearby landmarks</strong><span>{listing.landmarks}</span></p>}<p className="availability-note"><ShieldCheck size={16}/> Availability confirmed {formatDate(listing.verifiedAt ?? listing.createdAt)} · Exact digital address shared by owner after a viewing is agreed.</p></div>
          </div>
          <aside className="booking-card">
            <span>Request a viewing</span><h3>Interested in this property?</h3>
            {owner && <p className="owner-attribution">Listed by verified owner {owner.name}</p>}
            <form onSubmit={requestViewing}>
              <label>Preferred date<DatePicker ariaLabel="Preferred viewing date" minToday value={preferredDate} onChange={setPreferredDate} required/></label>
              <label>Message to owner<textarea name="message" rows={3} maxLength={500} placeholder="Tell the owner when you are available..." required/></label>
              <button type="submit"><CalendarDays size={16}/> Request viewing</button>
            </form>
            {feedback && <p className="form-feedback" role="status">{feedback}</p>}
            <Link href={`/complaints/new?property=${encodeURIComponent(listing.id)}`} className="report-link">Report a concern about this listing</Link>
            <small>Reference: {listing.id}</small>
          </aside>
        </div>
      </section>
    </main>
  );
}
