"use client";

import Link from "next/link";
import { FormEvent, Suspense, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Download, FileSignature, Printer, ShieldAlert } from "lucide-react";
import { formatDateTime, formatMoney, useSureRent } from "@/lib/store";

export default function AgreementDetailPage() {
  return <Suspense fallback={<main className="workspace-page"><p>Loading agreement…</p></main>}><AgreementDetailContent/></Suspense>;
}

function AgreementDetailContent() {
  const params = useParams<{ id: string }>();
  const id = decodeURIComponent(params.id);
  const { data, currentUser, updateData, addNotice } = useSureRent();
  const router = useRouter();
  const foundAgreement = useMemo(() => data.agreements.find((item) => item.id === id), [data.agreements, id]);
  const [signature, setSignature] = useState("");
  const [error, setError] = useState("");

  if (!foundAgreement) return <main className="workspace-page"><div className="empty-state"><FileSignature size={28}/><strong>Agreement not found</strong><span>The record may have been cleared from this browser.</span><Link className="secondary-button" href="/agreements">Back to agreements</Link></div></main>;
  const agreement = foundAgreement;
  if (!currentUser || (currentUser.id !== agreement.ownerId && currentUser.id !== agreement.tenantId)) return <main className="workspace-page"><div className="empty-state"><ShieldAlert size={28}/><strong>Private agreement</strong><span>Only its named owner and tenant can access this record.</span>{currentUser ? <Link className="secondary-button" href="/agreements">My agreements</Link> : <Link className="primary-button" href={`/auth/sign-in?next=/agreements/${encodeURIComponent(id)}`}>Sign in to continue</Link>}</div></main>;

  const user = currentUser;
  const property = data.properties.find((item) => item.id === agreement.propertyId);
  const unit = data.units.find((item) => item.id === agreement.unitId);
  const isTenant = user.id === agreement.tenantId;

  function sign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (user.id !== agreement.tenantId || agreement.status !== "pending_tenant") {
      setError("Only the named tenant can sign an open proposal.");
      return;
    }
    if (signature.trim() !== agreement.tenantName) {
      setError("Type your registered account name exactly as it appears in the agreement.");
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    const newStatus = agreement.startDate <= today ? "occupied" as const : "reserved" as const;
    updateData((current) => ({
      ...current,
      agreements: current.agreements.map((item) => item.id === agreement.id ? { ...item, tenantSignature: signature.trim(), status: "signed" as const } : item),
      units: current.units.map((item) => item.id === agreement.unitId ? { ...item, status: newStatus } : item),
      properties: current.properties.map((item) => item.id === agreement.propertyId ? {
        ...item,
        availability: current.units.some((inventory) => inventory.propertyId === agreement.propertyId && inventory.id !== agreement.unitId && inventory.status === "vacant") ? "vacant" as const : newStatus,
      } : item),
    }));
    addNotice(agreement.ownerId, "Tenancy agreement signed", `${agreement.tenantName} accepted agreement ${agreement.id}.`, `/agreements/${agreement.id}`);
    addNotice(agreement.tenantId, "Agreement signed", `Your agreement for ${property?.title ?? "the property"} is recorded in this demo.`, `/agreements/${agreement.id}`);
  }

  function decline() {
    if (agreement.status !== "pending_tenant" || !window.confirm("Decline this proposal and release the reserved accommodation?")) return;
    updateData((current) => ({
      ...current,
      agreements: current.agreements.map((item) => item.id === agreement.id ? { ...item, status: "ended" as const } : item),
      units: current.units.map((item) => item.id === agreement.unitId ? { ...item, status: "vacant" as const, agreementId: undefined } : item),
      properties: current.properties.map((item) => item.id === agreement.propertyId ? {
        ...item,
        availability: "vacant" as const,
      } : item),
    }));
    addNotice(agreement.ownerId, "Tenancy proposal declined", `${agreement.tenantName} declined agreement ${agreement.id}.`, "/agreements");
    router.push("/agreements");
  }

  function endAgreement() {
    if (user.id !== agreement.ownerId || agreement.status !== "signed") return;
    if (agreement.endDate >= new Date().toISOString().slice(0, 10)) { setError(`The agreed term has not ended. Record a lawful early termination separately; scheduled end date is ${agreement.endDate}.`); return; }
    if (!window.confirm("Mark this agreement term ended? The room will remain unsearchable until you separately confirm its vacancy in Inventory.")) return;
    updateData((current) => ({ ...current, agreements: current.agreements.map((item) => item.id === agreement.id ? { ...item, status: "ended" as const } : item) }));
    addNotice(agreement.tenantId, "Tenancy term recorded as ended", `The owner marked agreement ${agreement.id} as ended. Contact the owner if this is disputed.`, `/agreements/${agreement.id}`);
  }

  function downloadAgreement() {
    const blob = new Blob([agreement.terms], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${agreement.id}.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="workspace-page agreement-detail-page">
      <Link href="/agreements" className="back-link"><ArrowLeft size={16}/> All agreements</Link>
      <div className="workspace-heading"><div><span className="section-kicker">Agreement reference · {agreement.id}</span><h1>Residential tenancy agreement</h1><p>{property?.title ?? "Property"} · {unit?.label ?? "Accommodation"}</p></div><span className={`agreement-status ${agreement.status}`}>{agreement.status === "pending_tenant" ? "Awaiting tenant signature" : agreement.status === "signed" ? "Signed by both parties" : "Ended"}</span></div>
      <div className="demo-warning"><strong>Important legal notice</strong><span>This is a SureRent draft template stored in this browser. It is not legal advice, does not verify parties or constitute an independently verified e-signature. Have a qualified Ghanaian practitioner review real agreements.</span></div>
      <div className="agreement-document">
        <div className="agreement-document-header"><div><span className="agreement-doc-brand">SureRent</span><span className="section-kicker">RESIDENTIAL TENANCY RECORD</span></div><div><button onClick={downloadAgreement}><Download size={15}/> Download text</button><button onClick={() => window.print()}><Printer size={15}/> Print / save PDF</button></div></div>
        <div className="agreement-summary-grid"><div><span>Owner / landlord</span><strong>{agreement.ownerName}</strong></div><div><span>Tenant</span><strong>{agreement.tenantName}</strong></div><div><span>Monthly rent</span><strong>{formatMoney(agreement.monthlyRent)}</strong></div><div><span>Security deposit</span><strong>{formatMoney(agreement.deposit)}</strong></div><div><span>Start date</span><strong>{agreement.startDate}</strong></div><div><span>End date</span><strong>{agreement.endDate}</strong></div></div>
        <pre className="agreement-terms">{agreement.terms}</pre>
        <div className="agreement-signatures"><div><span>Owner typed signature</span><strong>{agreement.ownerSignature}</strong><small>Recorded {formatDateTime(agreement.createdAt)}</small></div><div><span>Tenant typed signature</span><strong>{agreement.tenantSignature || "Awaiting tenant"}</strong><small>{agreement.tenantSignature ? "Tenant accepted this proposal in the demo." : "Proposal is not in force until tenant review and acceptance."}</small></div></div>
      </div>
      {isTenant && agreement.status === "pending_tenant" && <form className="workspace-panel workspace-form tenant-sign-form" onSubmit={sign}>
        <h2>Review and accept</h2><p>Read the full agreement above. Acceptance reserves your chosen accommodation for the agreed term.</p>
        <label>Type your full account name<input value={signature} onChange={(event) => setSignature(event.target.value)} placeholder={agreement.tenantName} required/></label>
        <label className="checkbox-field"><input type="checkbox" required/>I have reviewed these terms, agree to them for this demo, and understand that real signatures and legal validity are not verified here.</label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="form-actions"><button type="button" className="danger-outline-button" onClick={decline}>Decline proposal</button><button type="submit" className="primary-button">Sign and accept proposal</button></div>
      </form>}
      {user.id === agreement.ownerId && agreement.status === "pending_tenant" && <div className="form-actions"><button className="danger-outline-button" onClick={decline}>Cancel proposal</button><Link className="secondary-button" href="/inventory">Manage reserved inventory</Link></div>}
      {user.id === agreement.ownerId && agreement.status === "signed" && <div className="form-actions"><button className="secondary-button" onClick={endAgreement}>Record end of term</button><Link className="secondary-button" href="/inventory">Inventory & vacancy</Link></div>}
      {error && !(isTenant && agreement.status === "pending_tenant") && <p className="form-error" role="alert">{error}</p>}
      <Link className="report-link agreement-report" href={`/complaints/new?agreement=${encodeURIComponent(agreement.id)}&property=${encodeURIComponent(agreement.propertyId)}`}>Report an issue with this agreement</Link>
    </main>
  );
}
