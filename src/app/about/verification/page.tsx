import Link from "next/link";
import { CheckCircle2, FileCheck2, MapPinned, ShieldCheck } from "lucide-react";

export default function VerificationGuidePage() {
  return <main className="workspace-page verification-guide">
    <div className="workspace-heading"><div><span className="section-kicker">Our listing standard</span><h1>How verification works</h1><p>Clear statuses explain what has and has not been checked.</p></div></div>
    <div className="demo-warning"><strong>SureRent is not a government service</strong><span>A verification badge is not a legal guarantee, title certificate, government approval or substitute for independent professional due diligence.</span></div>
    <div className="verification-steps">
      <article><span><FileCheck2/></span><small>01 · Submission</small><h2>Owner submits property details</h2><p>New listings are private by default and cannot appear in public search.</p></article>
      <article><span><ShieldCheck/></span><small>02 · Review</small><h2>Evidence is reviewed</h2><p>Authorised review should check identity, authority to let, supporting documents, duplicate claims and relevant consent.</p></article>
      <article><span><MapPinned/></span><small>03 · Inspection</small><h2>Location and inventory are checked</h2><p>Property location, accommodation details, facilities and actual vacancy should be confirmed.</p></article>
      <article><span><CheckCircle2/></span><small>04 · Publish</small><h2>Verified and vacant only</h2><p>Public search requires both a verified property and at least one confirmed vacant room or unit.</p></article>
    </div>
    <div className="verification-rule"><ShieldCheck size={23}/><div><strong>Availability is a live gate</strong><p>A proposed or signed tenancy reserves the selected unit. Occupied or reserved units are removed from search. After a tenancy ends, an owner must physically confirm vacancy before the unit can reopen.</p></div></div>
    <div className="form-actions"><Link href="/properties" className="primary-button">Browse available properties</Link><Link href="/properties/new" className="secondary-button">Submit a property</Link></div>
  </main>;
}
