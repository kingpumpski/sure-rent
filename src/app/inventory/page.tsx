"use client";

import Link from "next/link";
import { useState } from "react";
import { BedDouble, Building2, House, ShieldCheck } from "lucide-react";
import { formatNumber, useSureRent } from "@/lib/store";

export default function InventoryPage() {
  const { data, currentUser, updateData, addNotice, announceAvailableProperty } = useSureRent();
  const [message, setMessage] = useState("");
  if (!currentUser) return <main className="workspace-page"><div className="empty-state"><strong>Owner sign-in required</strong><span>Room and bed availability is managed by property owners.</span><Link className="primary-button" href="/auth/sign-in?next=/inventory">Sign in</Link></div></main>;
  if (currentUser.role !== "owner") return <main className="workspace-page"><div className="empty-state"><strong>Owner workspace only</strong><span>Sign in as the property owner to manage inventory.</span><Link className="secondary-button" href="/dashboard">Dashboard</Link></div></main>;
  const owner = currentUser;
  const properties = data.properties.filter((property) => property.ownerId === owner.id);

  function setVacant(unitId: string, propertyId: string) {
    const unit = data.units.find((item) => item.id === unitId);
    if (!unit || unit.status === "vacant") return;
    const agreement = data.agreements.find((item) => item.id === unit.agreementId);
    const today = new Date().toISOString().slice(0, 10);
    if (agreement && agreement.status !== "ended" && agreement.endDate >= today) {
      setMessage(`Cannot reopen ${unit.label}: its agreement is still active until ${agreement.endDate}.`);
      return;
    }
    if (!window.confirm(`Confirm that ${unit.label} has been physically checked and is vacant? This confirmation will make it searchable if the property is verified.`)) return;
    const property = data.properties.find((item) => item.id === propertyId);
    if (!property) return;
    const nextUnits = data.units.map((item) => item.id === unitId ? { ...item, status: "vacant" as const, agreementId: undefined } : item);
    const hasVacancy = nextUnits.some((item) => item.propertyId === propertyId && item.status === "vacant");
    const updatedProperty = { ...property, availability: hasVacancy ? "vacant" as const : "occupied" as const };
    updateData((current) => ({
      ...current,
      units: nextUnits,
      agreements: agreement && agreement.endDate < today
        ? current.agreements.map((item) => item.id === agreement.id ? { ...item, status: "ended" as const } : item)
        : current.agreements,
      properties: current.properties.map((item) => item.id === propertyId ? updatedProperty : item),
    }));
    announceAvailableProperty(updatedProperty);
    addNotice(owner.id, "Vacancy confirmed", `${unit.label} at ${property.title} was confirmed vacant.`, "/inventory");
    setMessage(`${unit.label} marked vacant. The public listing is searchable only if its verification is current.`);
  }

  function cancelReservation(unitId: string, propertyId: string) {
    const unit = data.units.find((item) => item.id === unitId);
    const agreement = data.agreements.find((item) => item.id === unit?.agreementId);
    if (!unit || !agreement || agreement.status !== "pending_tenant") return;
    if (!window.confirm("Cancel this unsigned agreement proposal and release the reserved accommodation?")) return;
    const property = data.properties.find((item) => item.id === propertyId);
    const nextUnits = data.units.map((item) => item.id === unitId ? { ...item, status: "vacant" as const, agreementId: undefined } : item);
    const hasVacancy = nextUnits.some((item) => item.propertyId === propertyId && item.status === "vacant");
    const updatedProperty = property ? { ...property, availability: hasVacancy ? "vacant" as const : "occupied" as const } : null;
    updateData((current) => ({
      ...current,
      units: nextUnits,
      agreements: current.agreements.map((item) => item.id === agreement.id ? { ...item, status: "ended" as const } : item),
      properties: current.properties.map((item) => item.id === propertyId && updatedProperty ? updatedProperty : item),
    }));
    if (updatedProperty) announceAvailableProperty(updatedProperty);
    addNotice(agreement.tenantId, "Agreement proposal withdrawn", `${property?.title ?? "The property owner"} withdrew the unsigned tenancy proposal.`, "/agreements");
    setMessage("Unsigned proposal cancelled and its inventory released.");
  }

  const units = data.units.filter((unit) => properties.some((property) => property.id === unit.propertyId));
  const getAgreement = (unitId: string) => data.agreements.find((agreement) => agreement.id === data.units.find((unit) => unit.id === unitId)?.agreementId);

  return (
    <main className="workspace-page">
      <div className="workspace-heading"><div><span className="section-kicker">Owner workspace</span><h1>Room & bed inventory</h1><p>Reserved and occupied accommodation stays out of public search.</p></div><Link className="primary-button" href="/agreements/new">Create tenancy agreement</Link></div>
      <div className="demo-warning"><strong>Confirm vacancies accurately</strong><span>Only reopen a room after an in-person vacancy check. A signed agreement locks its specific room or unit until the end date and owner confirmation.</span></div>
      {message && <p className="form-feedback" role="status">{message}</p>}
      {!properties.length ? <div className="empty-state"><Building2 size={28}/><strong>No properties to manage</strong><span>Submit a property first to create its room or unit inventory.</span><Link className="primary-button" href="/properties/new">Submit a property</Link></div> : properties.map((property) => {
        const propertyUnits = units.filter((unit) => unit.propertyId === property.id);
        const vacancies = propertyUnits.filter((unit) => unit.status === "vacant").length;
        return <section className="inventory-property" key={property.id}>
          <div className="inventory-property-heading"><div><span className={property.verification === "verified" ? "status verified" : "status review"}>{property.verification === "verified" ? "Verified" : `Verification ${property.verification}`}</span><h2>{property.title}</h2><p>{property.location}</p></div><strong>{vacancies} / {propertyUnits.length} vacant</strong></div>
          {propertyUnits.length ? <div className="inventory-grid">{propertyUnits.map((unit) => {
            const agreement = getAgreement(unit.id);
            return <article className="inventory-unit" key={unit.id}>
              <span className="unit-icon">{unit.kind === "bed" ? <BedDouble size={18}/> : unit.kind === "home" ? <House size={18}/> : <Building2 size={18}/>}</span>
              <div><strong>{unit.label}</strong><span>{unit.kind} · GH₵{formatNumber(Math.round(unit.price))} / month</span><small className={`unit-status ${unit.status}`}>{unit.status === "vacant" ? "Vacant" : unit.status === "reserved" ? "Reserved for agreement" : "Occupied"}</small>
                {agreement && <small className="unit-agreement">Agreement ends {agreement.endDate} · {agreement.status.replace("_", " ")}</small>}</div>
              <div className="unit-actions">
                {unit.status !== "vacant" && agreement?.status === "pending_tenant" && <button className="danger-outline-button" onClick={() => cancelReservation(unit.id, property.id)}>Cancel proposal</button>}
                {unit.status !== "vacant" && agreement?.status !== "pending_tenant" && <button className="secondary-button" onClick={() => setVacant(unit.id, property.id)}>Confirm vacant</button>}
              </div>
            </article>;
          })}</div> : <div className="empty-state compact"><ShieldCheck size={23}/><strong>No inventory units</strong><span>Submit or edit this property to define rooms and units.</span></div>}
        </section>;
      })}
    </main>
  );
}
