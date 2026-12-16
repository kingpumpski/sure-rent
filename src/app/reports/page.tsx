"use client";

import Link from "next/link";
import { FormEvent, useMemo, useState } from "react";
import { Download, FileSpreadsheet, Printer } from "lucide-react";
import { formatDate, formatNumber, useSureRent } from "@/lib/store";

function csvEscape(value: string | number) {
  const text = String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

export default function ReportsPage() {
  const { data, currentUser } = useSureRent();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [message, setMessage] = useState("");
  const officer = currentUser?.role === "officer";
  const owner = currentUser?.role === "owner";
  const reportProperties = useMemo(() => data.properties.filter((property) => {
    if (owner && property.ownerId !== currentUser.id) return false;
    if (!owner && !officer && property.verification !== "verified") return false;
    const date = property.createdAt.slice(0, 10);
    return (!from || date >= from) && (!to || date <= to);
  }), [data.properties, currentUser, from, to, owner, officer]);
  const reportUnits = data.units.filter((unit) => reportProperties.some((property) => property.id === unit.propertyId));
  const reportAgreements = data.agreements.filter((agreement) =>
    (owner ? agreement.ownerId === currentUser?.id : officer ? true : agreement.tenantId === currentUser?.id) &&
    (!from || agreement.createdAt.slice(0, 10) >= from) &&
    (!to || agreement.createdAt.slice(0, 10) <= to),
  );
  const reportComplaints = data.complaints.filter((complaint) =>
    (officer ? true : complaint.userId === currentUser?.id) &&
    (!from || complaint.createdAt.slice(0, 10) >= from) &&
    (!to || complaint.createdAt.slice(0, 10) <= to),
  );
  const vacantUnits = reportUnits.filter((unit) => unit.status === "vacant").length;
  const activeAgreements = reportAgreements.filter((agreement) => agreement.status === "signed").length;
  const contractedMonthlyRent = reportAgreements.filter((agreement) => agreement.status === "signed").reduce((sum, agreement) => sum + agreement.monthlyRent, 0);

  function applyDateRange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (from && to && from > to) { setMessage("The start date must be on or before the end date."); return; }
    setMessage("Report filters applied.");
  }

  function exportCsv() {
    if (!currentUser) { setMessage("Sign in to export a scoped report."); return; }
    const rows: (string | number)[][] = [
      ["SureRent local demo report", new Date().toISOString()],
      ["Date range", `${from || "All"} to ${to || "Today"}`],
      ["Metric", "Value"],
      ["Properties in scope", reportProperties.length],
      ["Verified properties", reportProperties.filter((property) => property.verification === "verified").length],
      ["Vacant inventory units", vacantUnits],
      ["Reserved or occupied inventory units", reportUnits.filter((unit) => unit.status !== "vacant").length],
      ["Agreement records in scope", reportAgreements.length],
      ["Signed agreements", activeAgreements],
      ["Open case records", reportComplaints.filter((complaint) => complaint.status !== "Resolved").length],
      ["Resolved case records", reportComplaints.filter((complaint) => complaint.status === "Resolved").length],
      ...(owner ? [["Contracted monthly rent (not receipts)", contractedMonthlyRent] as (string | number)[]] : []),
      [],
      ["Property reference", "Property", "Location", "Verification", "Available units", "Unavailable units"],
      ...reportProperties.map((property) => [
        property.id,
        property.title,
        property.location,
        property.verification,
        reportUnits.filter((unit) => unit.propertyId === property.id && unit.status === "vacant").length,
        reportUnits.filter((unit) => unit.propertyId === property.id && unit.status !== "vacant").length,
      ]),
    ];
    const csv = rows.map((row) => row.map(csvEscape).join(",")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `surerent-report-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
    setMessage("CSV report downloaded. It contains aggregate and listing data only, no tenant contact details.");
  }

  return (
    <main className="workspace-page report-page">
      <div className="workspace-heading"><div><span className="section-kicker">Reporting & oversight</span><h1>Reports</h1><p>{owner ? "Your listing, inventory and tenancy summary." : officer ? "Platform verification and casework overview." : "Public availability and verified listing summary."}</p></div><div className="report-actions"><button className="secondary-button" onClick={() => window.print()}><Printer size={15}/> Print / save PDF</button><button className="primary-button" onClick={exportCsv}><Download size={15}/> Export CSV</button></div></div>
      <div className="demo-warning"><strong>Report scope: {owner ? "your properties" : officer ? "platform overview" : currentUser ? "public listings and your records" : "public aggregate"}</strong><span>Rental amounts are contracted rent only, not payment records or verified income. Exports omit tenant names, emails, phone numbers and free-text complaint details.</span></div>
      <form className="report-filter workspace-panel" onSubmit={applyDateRange}>
        <div><FileSpreadsheet size={18}/><strong>Choose a reporting period</strong></div>
        <label>From<input type="date" value={from} max={to || undefined} onChange={(event) => setFrom(event.target.value)}/></label>
        <label>To<input type="date" value={to} min={from || undefined} onChange={(event) => setTo(event.target.value)}/></label>
        <button type="submit" className="secondary-button">Apply period</button>
      </form>
      {message && <p className="form-feedback" role="status">{message}</p>}
      <div className="report-metrics">
        <ReportMetric label="Properties in scope" value={reportProperties.length} detail={`${reportProperties.filter((property) => property.verification === "verified").length} verified`}/>
        <ReportMetric label="Vacant rooms / units" value={vacantUnits} detail={`${reportUnits.length - vacantUnits} reserved or occupied`}/>
        <ReportMetric label="Signed agreements" value={activeAgreements} detail={`${reportAgreements.filter((agreement) => agreement.status === "pending_tenant").length} awaiting tenant`}/>
        <ReportMetric label="Unresolved cases" value={reportComplaints.filter((complaint) => complaint.status !== "Resolved").length} detail={`${reportComplaints.filter((complaint) => complaint.status === "Resolved").length} resolved`}/>
      </div>
      {owner && <section className="workspace-panel report-summary"><h2>Contracted rent summary</h2><p><strong>GH₵{formatNumber(contractedMonthlyRent)}</strong> contracted monthly rent across signed agreements in the selected period. This is not a payment ledger and does not indicate rent collection.</p></section>}
      <section className="workspace-panel report-table-panel"><div className="panel-heading"><div><span>Property-level summary</span><h2>Availability and verification</h2></div><span>{reportProperties.length} rows</span></div>
        {reportProperties.length ? <div className="table-scroll"><table><thead><tr><th>Property</th><th>Location</th><th>Verification</th><th>Vacant</th><th>Unavailable</th><th>Added</th></tr></thead><tbody>{reportProperties.map((property) => {
          const units = reportUnits.filter((unit) => unit.propertyId === property.id);
          return <tr key={property.id}><td><strong>{property.title}</strong></td><td>{property.location}</td><td><span className={`status ${property.verification === "verified" ? "verified" : "review"}`}>{property.verification}</span></td><td>{units.filter((unit) => unit.status === "vacant").length}</td><td>{units.filter((unit) => unit.status !== "vacant").length}</td><td>{formatDate(property.createdAt)}</td></tr>;
        })}</tbody></table></div> : <div className="empty-state compact"><FileSpreadsheet size={24}/><strong>No data for this period</strong><span>Adjust your date range or submit a property.</span></div>}
      </section>
      {!currentUser && <p className="auth-switch">Sign in for private owner or officer reporting. <Link href="/auth/sign-in?next=/reports">Sign in</Link></p>}
    </main>
  );
}

function ReportMetric({ label, value, detail }: { label: string; value: number; detail: string }) {
  return <article className="report-metric-card"><span>{label}</span><strong>{value}</strong><small>{detail}</small></article>;
}
