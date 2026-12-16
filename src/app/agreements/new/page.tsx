"use client";

import Link from "next/link";
import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FileSignature, ShieldCheck } from "lucide-react";
import { DatePicker } from "@/components/DatePicker";
import { formatNumber, makeSureRentId, useSureRent, type Agreement } from "@/lib/store";

function agreementTerms(owner: string, tenant: string, property: string, unit: string, rent: number, deposit: number, start: string, end: string, additions: string) {
  return [
    "SURENT RESIDENTIAL TENANCY AGREEMENT — REVIEW DRAFT",
    "",
    "1. PARTIES AND PREMISES",
    `Owner/Landlord: ${owner}`,
    `Tenant: ${tenant}`,
    `Property: ${property}`,
    `Accommodation: ${unit}`,
    `Term: ${start} to ${end}`,
    "",
    "2. RENT AND DEPOSIT",
    `Monthly rent: GH₵${formatNumber(rent)}. Security deposit: GH₵${formatNumber(deposit)}. Payment dates, receipt arrangements, permitted deductions and refund timing must be agreed in writing by the parties.`,
    "Any advance-rent arrangement must comply with applicable Ghanaian law. This template does not determine or approve a lawful advance-rent period.",
    "",
    "3. CONDITION, INVENTORY AND REPAIRS",
    "The parties should jointly complete and retain a signed condition report and dated inventory at move-in. Each party should promptly record repair requests and agree responsibility in writing, subject to applicable law.",
    "",
    "4. USE, ACCESS AND SERVICES",
    "The tenant may peacefully occupy the premises for the agreed residential purpose. The owner should give reasonable prior notice before non-emergency entry, subject to the tenancy terms and applicable law. Utility responsibilities and meter readings should be documented.",
    "",
    "5. CHANGES, RENEWAL AND ENDING THE TENANCY",
    "Changes to rent, the term, or other material terms require written agreement and must comply with applicable law. Any notice to end or renew the tenancy must follow the agreed terms and applicable legal requirements.",
    "",
    "6. DISAGREEMENTS",
    "The parties should first exchange a written description of the issue and supporting records, then attempt good-faith resolution. If unresolved, either party may seek advice or use the appropriate Rent Control, mediation, or legal process available under applicable law. This agreement does not waive statutory rights or restrict access to a lawful remedy.",
    "",
    "7. ADDITIONAL AGREED TERMS",
    additions.trim() || "None.",
    "",
    "SIGNATURES",
    `Owner signature: ${owner} — captured in SureRent demo on ${new Date().toLocaleDateString()}`,
    "Tenant signature: pending tenant review and acceptance.",
    "",
    "NOTICE: This is a practical draft template, not legal advice or a guarantee of enforceability. The parties should review it with a qualified Ghanaian legal practitioner before relying on or signing a real tenancy agreement. Typed demo signatures are not a legally verified electronic-signature service.",
  ].join("\n");
}

export default function NewAgreementPage() {
  const { data, currentUser, updateData, addNotice } = useSureRent();
  const router = useRouter();
  const [propertyId, setPropertyId] = useState("");
  const [unitId, setUnitId] = useState("");
  const [tenantId, setTenantId] = useState("");
  const [monthlyRent, setMonthlyRent] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [error, setError] = useState("");
  const ownersListings = currentUser ? data.properties.filter((property) => property.ownerId === currentUser.id && property.verification === "verified" && property.purpose !== "sale") : [];
  const units = useMemo(() => data.units.filter((unit) => unit.propertyId === propertyId && unit.status === "vacant"), [data.units, propertyId]);
  const tenants = data.users.filter((user) => user.role === "tenant");

  if (!currentUser) return <main className="workspace-page"><div className="empty-state"><strong>Owner sign-in required</strong><span>Sign in as a property owner to prepare a tenancy agreement.</span><Link className="primary-button" href="/auth/sign-in?next=/agreements/new">Sign in</Link></div></main>;
  if (currentUser.role !== "owner") return <main className="workspace-page"><div className="empty-state"><strong>Owner workspace only</strong><span>Only the property owner can issue an agreement proposal.</span><Link className="secondary-button" href="/agreements">View your agreements</Link></div></main>;
  const owner = currentUser;

  function chooseProperty(value: string) {
    setPropertyId(value);
    setUnitId("");
    const firstUnit = data.units.find((unit) => unit.propertyId === value && unit.status === "vacant");
    setMonthlyRent(firstUnit ? String(Math.round(firstUnit.price)) : "");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const formData = new FormData(event.currentTarget);
    const property = data.properties.find((item) => item.id === propertyId && item.ownerId === owner.id);
    const unit = data.units.find((item) => item.id === unitId && item.propertyId === propertyId && item.status === "vacant");
    const tenant = data.users.find((item) => item.id === tenantId && item.role === "tenant");
    const rent = Number(monthlyRent);
    const deposit = Number(formData.get("deposit"));
    const today = new Date().toISOString().slice(0, 10);
    const ownerSignature = String(formData.get("ownerSignature") ?? "").trim();
    const additions = String(formData.get("additions") ?? "").trim();
    if (!property || property.purpose === "sale" || property.verification !== "verified" || property.availability !== "vacant" || !unit || !tenant) {
      setError("Choose a verified property, a currently vacant unit, and a registered tenant.");
      return;
    }
    if (!Number.isFinite(rent) || rent <= 0 || !Number.isFinite(deposit) || deposit < 0 || !startDate || startDate < today || !endDate || endDate <= startDate || ownerSignature !== owner.name) {
      setError("Check rent, deposit, dates and enter your account name exactly as the owner signature.");
      return;
    }
    if (!window.confirm("This will reserve the selected accommodation immediately. The tenant must sign in and accept before the agreement is signed. Continue?")) return;
    const id = makeSureRentId("TEN");
    const agreement: Agreement = {
      id,
      propertyId,
      unitId,
      ownerId: owner.id,
      tenantId: tenant.id,
      ownerName: owner.name,
      tenantName: tenant.name,
      monthlyRent: rent,
      deposit,
      startDate,
      endDate,
      terms: agreementTerms(owner.name, tenant.name, property.title, unit.label, rent, deposit, startDate, endDate, additions),
      ownerSignature,
      tenantSignature: "",
      status: "pending_tenant",
      createdAt: new Date().toISOString(),
    };
    updateData((current) => ({
      ...current,
      agreements: [agreement, ...current.agreements],
      units: current.units.map((item) => item.id === unit.id ? { ...item, status: "reserved", agreementId: id } : item),
      properties: current.properties.map((item) => item.id === property.id ? {
        ...item,
        availability: current.units.filter((inventory) => inventory.propertyId === property.id && inventory.id !== unit.id).some((inventory) => inventory.status === "vacant") ? "vacant" : "reserved",
      } : item),
    }));
    addNotice(tenant.id, "Tenancy agreement awaiting your review", `${owner.name} prepared an agreement for ${property.title}. Review the terms before signing.`, `/agreements/${id}`);
    addNotice(owner.id, "Agreement sent to tenant", `${agreement.id} is pending the tenant's review. The selected unit is reserved.`, `/agreements/${id}`);
    router.push(`/agreements/${id}`);
  }

  return (
    <main className="workspace-page">
      <div className="workspace-heading"><div><span className="section-kicker">Tenancy workflow</span><h1>Prepare an agreement</h1><p>Owner proposes terms; the tenant reviews and signs separately.</p></div><Link href="/agreements" className="secondary-button">My agreements</Link></div>
      <div className="demo-warning"><strong>Template, not legal advice</strong><span>The agreement is a reviewable draft. This prototype does not verify identities or e-signatures. Confirm current Ghanaian legal requirements with a qualified practitioner. A proposal reserves the chosen unit until accepted or cancelled.</span></div>
      {!ownersListings.some((property) => data.units.some((unit) => unit.propertyId === property.id && unit.status === "vacant")) && <div className="empty-state compact"><ShieldCheck size={23}/><strong>No verified vacant units to let or lease</strong><span>Only verified rental or lease properties with vacant units can be placed under a new tenancy.</span><Link className="secondary-button" href="/inventory">Manage vacancy status</Link></div>}
      <form className="workspace-panel workspace-form agreement-form" onSubmit={submit}>
        <h2>Parties and accommodation</h2>
        <div className="form-grid">
          <label>Verified property<select required value={propertyId} onChange={(event) => chooseProperty(event.target.value)}><option value="">Select a property</option>{ownersListings.map((property) => <option value={property.id} key={property.id}>{property.title} — {property.location}</option>)}</select></label>
          <label>Vacant unit / room<select required value={unitId} onChange={(event) => { const unit = units.find((item) => item.id === event.target.value); setUnitId(event.target.value); setMonthlyRent(unit ? String(Math.round(unit.price)) : ""); }}><option value="">Choose a vacant unit</option>{units.map((unit) => <option value={unit.id} key={unit.id}>{unit.label} — GH₵{formatNumber(Math.round(unit.price))} per month</option>)}</select></label>
          <label>Registered tenant<select required value={tenantId} onChange={(event) => setTenantId(event.target.value)}><option value="">Choose a tenant profile</option>{tenants.map((tenant) => <option value={tenant.id} key={tenant.id}>{tenant.name} · {tenant.email}</option>)}</select><small>The tenant account must exist so they can sign this proposal.</small></label>
          <label>Monthly rent (GH₵)<input type="number" min="1" step="1" required value={monthlyRent} onChange={(event) => setMonthlyRent(event.target.value)}/></label>
          <label>Security deposit (GH₵)<input name="deposit" type="number" min="0" step="1" defaultValue="0" required/></label>
          <label>Tenancy start date<DatePicker ariaLabel="Tenancy start date" value={startDate} onChange={setStartDate} minToday required/></label>
          <label>Tenancy end date<DatePicker ariaLabel="Tenancy end date" value={endDate} onChange={setEndDate} min={startDate || undefined} minToday required/></label>
          <label className="full-field">Additional terms<textarea name="additions" rows={4} maxLength={2000} placeholder="Optional terms mutually agreed by the parties."/></label>
          <label className="full-field">Owner signature<input name="ownerSignature" placeholder={`Type exactly: ${owner.name}`} required/><small>Typed signature for this local workflow only; no electronic-signature verification is provided.</small></label>
          <label className="checkbox-field full-field"><input type="checkbox" required/>I have reviewed this draft and confirm that all entered terms are accurate and subject to applicable law.</label>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="agreement-clauses"><FileSignature size={18}/><span>Includes documented premises, term, payment, condition and inventory, maintenance, access, renewal and dispute-resolution clauses.</span></div>
        <div className="form-actions"><Link href="/agreements" className="secondary-button">Cancel</Link><button className="primary-button" type="submit">Send to tenant for review</button></div>
      </form>
    </main>
  );
}
