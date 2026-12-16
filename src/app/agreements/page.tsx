"use client";

import Link from "next/link";
import { FileSignature, Plus } from "lucide-react";
import { formatNumber, useSureRent } from "@/lib/store";

export default function AgreementsPage() {
  const { data, currentUser } = useSureRent();
  if (!currentUser) return <main className="workspace-page"><div className="empty-state"><FileSignature size={29}/><strong>Sign in to view agreements</strong><span>Tenancy proposals and signed records are private to the participants.</span><Link className="primary-button" href="/auth/sign-in?next=/agreements">Sign in</Link></div></main>;
  const agreements = data.agreements.filter((agreement) => agreement.ownerId === currentUser.id || agreement.tenantId === currentUser.id);
  const getProperty = (propertyId: string) => data.properties.find((property) => property.id === propertyId);
  const getUnit = (unitId: string) => data.units.find((unit) => unit.id === unitId);

  return (
    <main className="workspace-page">
      <div className="workspace-heading"><div><span className="section-kicker">Private tenancy records</span><h1>Agreements</h1><p>Proposals, signatures, terms and tenancy dates.</p></div>{currentUser.role === "owner" && <Link className="primary-button" href="/agreements/new"><Plus size={16}/> New agreement</Link>}</div>
      <div className="demo-warning"><strong>Draft/records only</strong><span>SureRent&apos;s local template does not verify signatures, provide legal advice or replace a qualified Ghanaian practitioner.</span></div>
      {agreements.length ? <div className="agreement-list">{agreements.map((agreement) => {
        const property = getProperty(agreement.propertyId);
        const unit = getUnit(agreement.unitId);
        return <Link href={`/agreements/${agreement.id}`} className="agreement-list-card" key={agreement.id}>
          <span className="agreement-file-icon"><FileSignature size={19}/></span>
          <div className="agreement-list-main"><span className="section-kicker">{agreement.id}</span><strong>{property?.title ?? "Property"} · {unit?.label ?? "Unit"}</strong><span>{currentUser.id === agreement.ownerId ? `Tenant: ${agreement.tenantName}` : `Owner: ${agreement.ownerName}`} · {agreement.startDate} to {agreement.endDate}</span></div>
          <span className={`agreement-status ${agreement.status}`}>{agreement.status === "pending_tenant" ? "Awaiting tenant" : agreement.status === "signed" ? "Signed" : "Ended"}</span>
          <strong className="agreement-rent">GH₵{formatNumber(agreement.monthlyRent)}<small>/ month</small></strong>
        </Link>;
      })}</div> : <div className="empty-state"><FileSignature size={29}/><strong>No agreements yet</strong><span>Once an owner sends a proposal, it will appear here for both parties.</span>{currentUser.role === "owner" && <Link className="primary-button" href="/agreements/new">Prepare an agreement</Link>}</div>}
    </main>
  );
}
