"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { SelectMenu } from "@/components/SelectMenu";
import { ghanaRegions, makeSureRentId, propertyImages, useSureRent, type Property } from "@/lib/store";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

const regionOptions = [{ value: "", label: "Select a region" }, ...ghanaRegions.map((region) => ({ value: region, label: region }))];

export default function NewPropertyPage() {
  const { currentUser, data, updateData, addNotice, refreshCloudData } = useSureRent();
  const router = useRouter();
  const [error, setError] = useState("");
  const [region, setRegion] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!currentUser) return <main className="workspace-page"><div className="empty-state"><strong>Owner sign-in required</strong><span>Sign in or create a property owner account to submit a listing.</span><Link className="primary-button" href="/auth/sign-in?next=/properties/new">Sign in</Link><Link href="/auth/register">Create an owner account</Link></div></main>;
  if (currentUser.role !== "owner") return <main className="workspace-page"><div className="empty-state"><strong>This workspace is for property owners</strong><span>Switch to an owner account to submit a property.</span><Link className="secondary-button" href="/dashboard">Go to dashboard</Link></div></main>;
  const owner = currentUser;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    const formData = new FormData(event.currentTarget);
    const title = String(formData.get("title") ?? "").trim();
    const digitalAddress = String(formData.get("digitalAddress") ?? "").trim();
    const town = String(formData.get("town") ?? "").trim();
    const suburb = String(formData.get("suburb") ?? "").trim();
    const landmarks = String(formData.get("landmarks") ?? "").trim();
    const location = [suburb, town, region].filter(Boolean).join(", ");
    const price = Number(formData.get("price"));
    const rooms = Number(formData.get("rooms"));
    const image = String(formData.get("image") ?? "").trim();
    if (title.length < 5 || !ghanaRegions.includes(region) || town.length < 2 || suburb.length < 2 || digitalAddress.length < 4 || landmarks.length < 3 || !Number.isFinite(price) || price <= 0 || !Number.isInteger(rooms) || rooms < 1 || rooms > 100) {
      setError("Enter the full property address, a valid Ghana region, landmarks, price and inventory count.");
      setSubmitting(false);
      return;
    }
    if (image) {
      try { if (new URL(image).protocol !== "https:") throw new Error("URL protocol"); }
      catch { setError("Provide a secure HTTPS image URL, or leave it blank."); setSubmitting(false); return; }
    }
    const propertyId = makeSureRentId("SR");
    const type = String(formData.get("type"));
    const purpose = String(formData.get("purpose")) as "rent" | "sale" | "lease";
    if (!["rent", "sale", "lease"].includes(purpose)) {
      setError("Select a valid listing purpose.");
      setSubmitting(false);
      return;
    }
    const bedrooms = Number(formData.get("bedrooms"));
    const bathrooms = Number(formData.get("bathrooms"));

    if (isSupabaseConfigured()) {
      const supabase = createSupabaseBrowserClient();
      if (!supabase) {
        setError("The property submission service is unavailable. Please try again.");
        setSubmitting(false);
        return;
      }
      try {
        const { data: propertyId, error: submissionError } = await supabase.rpc("submit_property_listing", {
          p_title: title,
          p_description: String(formData.get("description") ?? "").trim(),
          p_property_type: type,
          p_purpose: purpose,
          p_region: region,
          p_town: town,
          p_suburb: suburb,
          p_landmarks: landmarks,
          p_digital_address: digitalAddress,
          p_price: price,
          p_bedrooms: bedrooms,
          p_bathrooms: bathrooms,
          p_unit_count: rooms,
          p_image_url: image,
        });
        if (submissionError || !propertyId) {
          setError("Your property could not be submitted. Check the details and try again.");
          setSubmitting(false);
          return;
        }
        refreshCloudData();
        router.push("/dashboard?propertySubmitted=1");
        router.refresh();
        return;
      } catch {
        setError("Property submission is temporarily unavailable. Please try again.");
        setSubmitting(false);
        return;
      }
    }

    const property: Property = {
      id: propertyId,
      ownerId: owner.id,
      title,
      type,
      purpose,
      location,
      digitalAddress,
      region,
      town,
      suburb,
      landmarks,
      price,
      bedrooms,
      bathrooms,
      area: `${rooms} ${rooms === 1 ? "room" : "rooms"}`,
      image: image || propertyImages[data.properties.length % propertyImages.length],
      description: String(formData.get("description") ?? "").trim(),
      verification: "pending",
      availability: "vacant",
      createdAt: new Date().toISOString(),
    };
    const unitKind = ["Hostel", "Shared accommodation"].includes(type) ? "bed" : type === "Apartment" ? "unit" : "home";
    updateData((current) => ({
      ...current,
      properties: [property, ...current.properties],
      units: [
        ...current.units,
        ...Array.from({ length: rooms }, (_, index) => ({
          id: `${propertyId}-unit-${index + 1}`,
          propertyId,
          label: unitKind === "bed" ? `Bed ${index + 1}` : unitKind === "unit" ? `Room ${index + 1}` : `Unit ${index + 1}`,
          kind: unitKind as "bed" | "unit" | "home",
          price: purpose === "sale" ? 0 : price,
          status: "vacant" as const,
        })),
      ],
    }));
    data.users.filter((user) => user.role === "officer").forEach((officer) => addNotice(officer.id, "Property awaiting review", `${property.title} was submitted by ${owner.name}.`, "/review"));
    addNotice(owner.id, "Property submitted for verification", `${property.title} is saved as a draft and is not publicly searchable until an authorised review is complete.`, "/dashboard");
    router.push("/dashboard");
  }

  return (
    <main className="workspace-page">
      <Link href="/dashboard" className="back-link"><ArrowLeft size={16}/> Owner workspace</Link>
      <div className="workspace-heading"><div><span className="section-kicker">New listing</span><h1>Submit a property</h1><p>All new listings remain private until verification is reviewed.</p></div><span className="role-pill"><ShieldCheck size={14}/> Verification required</span></div>
      <div className="demo-warning"><strong>Verification is not automatic</strong><span>Digital address details are visible only to you and review officers in this demo. Public listings show the neighbourhood only. Do not enter private identity or title documents; this prototype does not verify ownership or contact a regulator.</span></div>
      <form className="workspace-panel workspace-form property-submit-form" onSubmit={submit}>
        <h2>Property details</h2>
        <div className="form-grid">
          <label>Property title<input name="title" minLength={5} placeholder="e.g. 2 bedroom apartment in Osu" required/></label>
          <label>Property type<select name="type" defaultValue="Apartment"><option>Apartment</option><option>House</option><option>Townhouse</option><option>Duplex</option><option>Shared accommodation</option><option>Hostel</option><option>Commercial</option></select></label>
          <label>Listing purpose<select name="purpose" defaultValue="rent"><option value="rent">For rent</option><option value="lease">For lease</option><option value="sale">For sale</option></select></label>
          <label>GhanaPost GPS digital address<input name="digitalAddress" minLength={4} maxLength={40} placeholder="e.g. GA-123-4567" required/><small>Shared with authorised SureRent reviewers only, not public search.</small></label>
          <label>Region<SelectMenu ariaLabel="Property region" options={regionOptions} value={region} onChange={setRegion}/></label>
          <label>Town / city<input name="town" minLength={2} maxLength={80} placeholder="e.g. Accra" required/></label>
          <label>Area / suburb<input name="suburb" minLength={2} maxLength={100} placeholder="e.g. Osu" required/></label>
          <label className="full-field">Important nearby landmarks<textarea name="landmarks" rows={2} minLength={3} maxLength={300} placeholder="Describe useful nearby landmarks, or enter “None nearby”." required/></label>
          <label>Price per room or property (GH₵)<input name="price" type="number" min="1" step="1" placeholder="4500" required/><small>For sale listings, enter the full asking price. For rentals, enter the per-unit monthly rent.</small></label>
          <label>Available rooms / units / beds<input name="rooms" type="number" min="1" max="100" defaultValue="1" required/><small>Inventory is tracked individually; unavailable rooms stay closed.</small></label>
          <label>Bedrooms per property<input name="bedrooms" type="number" min="0" max="30" defaultValue="2" required/></label>
          <label>Bathrooms<input name="bathrooms" type="number" min="0" max="30" defaultValue="1" required/></label>
          <label>Listing image URL (optional)<input name="image" type="url" placeholder="https://..."/><small>Use a secure HTTPS image address. Images will be added to managed storage in a later release.</small></label>
          <label className="full-field">Description<textarea name="description" rows={5} maxLength={2000} placeholder="Describe the accommodation and included facilities." required/></label>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="form-actions"><Link href="/dashboard" className="secondary-button">Cancel</Link><button className="primary-button" type="submit" disabled={submitting}>{submitting ? "Submitting…" : "Submit for review"}</button></div>
      </form>
    </main>
  );
}
