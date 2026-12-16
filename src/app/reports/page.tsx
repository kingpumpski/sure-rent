"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { Download, FileSpreadsheet, Printer } from "lucide-react";
import { DatePicker } from "@/components/DatePicker";
import { SelectMenu, type SelectOption } from "@/components/SelectMenu";
import { formatDate, formatDateTime, formatNumber, isSearchable, type Agreement, type Property, type Role, useSureRent } from "@/lib/store";

type ReportType = "portfolio" | "rentals" | "leases" | "sales" | "tax" | "tenancy" | "cases" | "availability";

const reportsByRole: Record<Role, SelectOption[]> = {
  owner: [
    { value: "portfolio", label: "Property portfolio" },
    { value: "rentals", label: "Monthly rentals" },
    { value: "leases", label: "Leases" },
    { value: "sales", label: "For-sale listings" },
    { value: "tax", label: "Tax support summary" },
  ],
  tenant: [{ value: "tenancy", label: "My tenancy summary" }],
  officer: [
    { value: "portfolio", label: "Verification & availability" },
    { value: "cases", label: "Casework summary" },
  ],
  finance: [
    { value: "portfolio", label: "Property portfolio" },
    { value: "rentals", label: "Monthly rentals" },
    { value: "leases", label: "Leases" },
    { value: "sales", label: "For-sale listings" },
    { value: "tax", label: "Tax support summary" },
  ],
};

const reportNotes: Record<ReportType, string> = {
  portfolio: "Availability is based on property review status and recorded room/unit inventory.",
  rentals: "Rent values are agreement terms only. SureRent does not record rent receipts or outstanding balances.",
  leases: "Lease values are agreement terms only. SureRent does not record lease payments or settlement balances.",
  sales: "This register contains asking prices for sale listings. Completed sales, proceeds and settlement amounts are not recorded.",
  tax: "Contracted rent is not the same as rent received or taxable income. No tax rate, deductions, tax paid or tax payable is calculated.",
  tenancy: "This report contains only your own agreement records. SureRent does not record payment receipts.",
  cases: "Case counts reflect local demo records and are not official verification or regulatory findings.",
  availability: "Only currently verified listings with at least one recorded vacant unit are included.",
};

function csvEscape(value: string | number) {
  const text = String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

function titleForReport(type: ReportType) {
  const titles: Record<ReportType, string> = {
    portfolio: "Property portfolio & availability",
    rentals: "Monthly rental agreement register",
    leases: "Lease agreement register",
    sales: "For-sale listing summary",
    tax: "Tax support report · contracted rent",
    tenancy: "My tenancy & rent summary",
    cases: "Verification & casework summary",
    availability: "Verified vacant property summary",
  };
  return titles[type];
}

function propertyRows(properties: Property[], units: ReturnType<typeof useSureRent>["data"]["units"]) {
  return properties.map((property) => {
    const inventory = units.filter((unit) => unit.propertyId === property.id);
    return [
      property.id,
      property.title,
      property.location,
      property.verification,
      inventory.filter((unit) => unit.status === "vacant").length,
      inventory.filter((unit) => unit.status !== "vacant").length,
    ];
  });
}

function agreementRows(agreements: Agreement[], properties: Property[], units: ReturnType<typeof useSureRent>["data"]["units"]) {
  return agreements.map((agreement) => {
    const property = properties.find((item) => item.id === agreement.propertyId);
    const unit = units.find((item) => item.id === agreement.unitId);
    return [
      agreement.id,
      property?.title ?? "Property",
      unit?.label ?? "Unit",
      agreement.startDate,
      agreement.endDate,
      agreement.status.replace("_", " "),
      agreement.monthlyRent,
      agreement.deposit,
    ];
  });
}

export default function ReportsPage() {
  const { data, currentUser } = useSureRent();
  const [selectedType, setSelectedType] = useState<ReportType>("portfolio");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [message, setMessage] = useState("");
  const [generatedAt, setGeneratedAt] = useState("");
  const role = currentUser?.role;
  const options = role ? reportsByRole[role] : [{ value: "availability", label: "Public availability summary" }];
  const reportType = options.some((option) => option.value === selectedType) ? selectedType : options[0].value as ReportType;
  const isOwner = role === "owner";
  const isTenant = role === "tenant";
  const isFinance = role === "finance";
  const isOfficer = role === "officer";
  const periodStart = from || "0000-01-01";
  const periodEnd = to || "9999-12-31";
  const allPropertiesInScope = data.properties.filter((property) => {
    if (isOwner) return property.ownerId === currentUser?.id;
    if (isTenant || !currentUser) return isSearchable(property, data.units);
    return true;
  });
  const reportProperties = allPropertiesInScope.filter((property) => {
    const date = property.createdAt.slice(0, 10);
    return (!from || date >= from) && (!to || date <= to);
  });
  const reportAgreements = data.agreements.filter((agreement) => {
    const hasAccess = isFinance ||
      (isOwner && agreement.ownerId === currentUser?.id) ||
      (isTenant && agreement.tenantId === currentUser?.id);
    return hasAccess && agreement.startDate <= periodEnd && agreement.endDate >= periodStart;
  });
  const rentalAgreements = reportAgreements.filter((agreement) =>
    data.properties.find((property) => property.id === agreement.propertyId)?.purpose === "rent",
  );
  const leaseAgreements = reportAgreements.filter((agreement) =>
    data.properties.find((property) => property.id === agreement.propertyId)?.purpose === "lease",
  );
  const signedRentals = rentalAgreements.filter((agreement) => agreement.status !== "pending_tenant");
  const contractedRent = signedRentals.reduce((total, agreement) => total + agreement.monthlyRent, 0);
  const forSaleProperties = reportProperties.filter((property) => property.purpose === "sale");
  const leaseProperties = reportProperties.filter((property) => property.purpose === "lease");
  const vacantUnits = reportProperties.reduce((total, property) =>
    total + data.units.filter((unit) => unit.propertyId === property.id && unit.status === "vacant").length, 0,
  );
  const reportComplaints = data.complaints.filter((complaint) =>
    (isOfficer || complaint.userId === currentUser?.id) &&
    (!from || complaint.createdAt.slice(0, 10) >= from) &&
    (!to || complaint.createdAt.slice(0, 10) <= to),
  );
  const openCases = reportComplaints.filter((complaint) => complaint.status !== "Resolved").length;
  const verifiedCount = reportProperties.filter((property) => property.verification === "verified").length;
  const agreementTypeForReport = reportType === "rentals" ? rentalAgreements : reportType === "leases" ? leaseAgreements : reportType === "tenancy" ? reportAgreements : [];
  const periodLabel = from || to
    ? `${from ? formatDate(from) : "Beginning"} — ${to ? formatDate(to) : "Present"}`
    : "All dates";

  function applyDateRange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (from && to && from > to) {
      setMessage("The start date must be on or before the end date.");
      return;
    }
    setGeneratedAt(new Date().toISOString());
    setMessage("Report preview updated for the selected period.");
  }

  function exportCsv() {
    if (!currentUser) {
      setMessage("Sign in to export a role-scoped report.");
      return;
    }
    const exportTime = new Date().toISOString();
    const rows: (string | number)[][] = [
      ["SureRent local demo report", titleForReport(reportType)],
      ["Reporting period", periodLabel],
      ["Generated (UTC)", exportTime],
      ["Important note", reportNotes[reportType]],
      [],
    ];
    if (reportType === "rentals" || reportType === "leases" || reportType === "tenancy") {
      rows.push(
        ["Agreement reference", "Property", "Accommodation", "Start date", "End date", "Status", "Monthly rent (GH₵)", "Deposit (GH₵)"],
        ...agreementRows(agreementTypeForReport, data.properties, data.units),
      );
    } else if (reportType === "sales") {
      rows.push(
        ["Property reference", "Property", "Location", "Verification", "Available units", "Asking price (GH₵)"],
        ...forSaleProperties.map((property) => [
          property.id,
          property.title,
          property.location,
          property.verification,
          data.units.filter((unit) => unit.propertyId === property.id && unit.status === "vacant").length,
          property.price,
        ]),
      );
    } else if (reportType === "tax") {
      rows.push(
        ["Metric", "Value"],
        ["Signed/ended rental agreements in period", signedRentals.length],
        ["Contracted monthly rent (not receipts)", contractedRent],
        ["Tax payable", "Not calculated"],
        [],
        ["Agreement reference", "Property", "Start date", "End date", "Monthly rent (GH₵)", "Status"],
        ...signedRentals.map((agreement) => [
          agreement.id,
          data.properties.find((property) => property.id === agreement.propertyId)?.title ?? "Property",
          agreement.startDate,
          agreement.endDate,
          agreement.monthlyRent,
          agreement.status,
        ]),
      );
    } else if (reportType === "cases") {
      rows.push(
        ["Case reference", "Category", "Status", "Created (UTC)"],
        ...reportComplaints.map((complaint) => [complaint.id, complaint.category, complaint.status, complaint.createdAt]),
      );
    } else {
      rows.push(
        ["Property reference", "Property", "Location", "Verification", "Vacant units", "Unavailable units"],
        ...propertyRows(reportProperties, data.units),
      );
    }
    const blob = new Blob([rows.map((row) => row.map(csvEscape).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `surerent-${reportType}-${exportTime.slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
    setMessage("Generated report downloaded. The CSV contains only this report's scoped data.");
  }

  const reportDescription = {
    portfolio: isOwner ? "Your listing, inventory and verification position." : "Property verification and availability in the permitted scope.",
    rentals: "Monthly rents and rental terms recorded in signed agreements.",
    leases: "Lease terms recorded in agreements and your listed lease inventory.",
    sales: "Asking prices for listed properties; completed sale settlements are not recorded.",
    tax: "A period-scoped statement of recorded contracted rent for tax preparation.",
    tenancy: "Your agreement terms and recorded monthly rent.",
    cases: "Case status totals and verification workload.",
    availability: "Publicly searchable verified and vacant properties.",
  }[reportType];

  return (
    <main className="workspace-page report-page">
      <div className="workspace-heading report-controls">
        <div><span className="section-kicker">Reporting & oversight</span><h1>Reports</h1><p>{reportDescription}</p></div>
        <div className="report-actions">
          <button className="secondary-button" onClick={() => window.print()} type="button"><Printer size={15}/> Print preview</button>
          <button className="primary-button" onClick={exportCsv} type="button" disabled={!currentUser}><Download size={15}/> Export CSV</button>
        </div>
      </div>
      <div className="report-controls-panel workspace-panel">
        <div className="report-control-field"><span>Report</span><SelectMenu ariaLabel="Report type" options={options} value={reportType} onChange={(value) => { setSelectedType(value as ReportType); setGeneratedAt(""); }}/></div>
        <form className="report-filter" onSubmit={applyDateRange}>
          <div className="report-filter-title"><FileSpreadsheet size={18}/><strong>Reporting period</strong></div>
        <label>From<DatePicker ariaLabel="Period start date" value={from} max={to || undefined} onChange={(value) => { setFrom(value); setGeneratedAt(""); }}/></label>
        <label>To<DatePicker ariaLabel="Period end date" value={to} min={from || undefined} onChange={(value) => { setTo(value); setGeneratedAt(""); }}/></label>
          <button type="submit" className="secondary-button">Update preview</button>
        </form>
      </div>
      {message && <p className="form-feedback report-feedback" role="status">{message}</p>}

      <section className="report-output" aria-label="Generated report preview">
        <header className="report-document-header">
          <div><span className="report-document-brand">SureRent</span><span className="section-kicker">GENERATED REPORT</span></div>
          <div className="report-document-meta"><span>Period</span><strong>{periodLabel}</strong><span>Generated</span><strong>{generatedAt ? formatDateTime(generatedAt) : "Preview ready"}</strong></div>
        </header>
        <div className="report-document-title"><div><span className="section-kicker">{currentUser ? `${currentUser.role} report` : "Public report"}</span><h2>{titleForReport(reportType)}</h2><p>{reportDescription}</p></div><span className="report-badge"><FileSpreadsheet size={15}/> CSV / print ready</span></div>
        <p className="report-data-note">{reportNotes[reportType]}</p>

        {(reportType === "portfolio" || reportType === "availability") && (
          <>
            <div className="report-output-metrics">
              <ReportMetric label="Properties in report" value={reportProperties.length} detail={`${verifiedCount} verified`}/>
              <ReportMetric label="Vacant rooms / units" value={vacantUnits} detail="Recorded as available"/>
              <ReportMetric label="Reserved / occupied" value={reportUnitsCount(reportProperties, data.units, false)} detail="Excluded from public search"/>
              {isOfficer && <ReportMetric label="Open cases" value={openCases} detail={`${reportComplaints.length} reports in scope`}/>}
            </div>
            <ReportTable headers={["Property", "Area", "Verification", "Vacant", "Unavailable", "Added"]}>
              {reportProperties.length ? reportProperties.map((property) => {
                const units = data.units.filter((unit) => unit.propertyId === property.id);
                return <tr key={property.id}><td><strong>{property.title}</strong><small>{property.id}</small></td><td>{property.location}</td><td><span className={`status ${property.verification === "verified" ? "verified" : "review"}`}>{property.verification}</span></td><td>{units.filter((unit) => unit.status === "vacant").length}</td><td>{units.filter((unit) => unit.status !== "vacant").length}</td><td>{formatDate(property.createdAt)}</td></tr>;
              }) : <ReportEmptyRow columns={6} message="No properties match the selected reporting period."/>}
            </ReportTable>
          </>
        )}

        {(reportType === "rentals" || reportType === "leases" || reportType === "tenancy") && (
          <>
            <div className="report-output-metrics">
              <ReportMetric label="Agreements in period" value={agreementTypeForReport.length} detail={`${agreementTypeForReport.filter((agreement) => agreement.status === "pending_tenant").length} awaiting tenant`}/>
              <ReportMetric label="Signed / ended" value={agreementTypeForReport.filter((agreement) => agreement.status !== "pending_tenant").length} detail="Recorded contract status"/>
              <ReportMetric label="Contracted monthly total" value={`GH₵${formatNumber(agreementTypeForReport.filter((agreement) => agreement.status !== "pending_tenant").reduce((total, agreement) => total + agreement.monthlyRent, 0))}`} detail="Not a payment receipt"/>
            </div>
            <ReportTable headers={["Agreement", "Property / unit", "Term", "Status", "Monthly rent", "Deposit"]}>
              {agreementTypeForReport.length ? agreementTypeForReport.map((agreement) => {
                const property = data.properties.find((item) => item.id === agreement.propertyId);
                const unit = data.units.find((item) => item.id === agreement.unitId);
                return <tr key={agreement.id}><td><strong>{agreement.id}</strong></td><td>{property?.title ?? "Property"}<small>{unit?.label ?? "Unit"}</small></td><td>{agreement.startDate} – {agreement.endDate}</td><td>{agreement.status.replace("_", " ")}</td><td>GH₵{formatNumber(agreement.monthlyRent)}</td><td>GH₵{formatNumber(agreement.deposit)}</td></tr>;
              }) : <ReportEmptyRow columns={6} message="No agreements overlap the selected reporting period."/>}
            </ReportTable>
          </>
        )}

        {reportType === "tax" && (
          <>
            <div className="report-output-metrics">
              <ReportMetric label="Signed / ended rentals" value={signedRentals.length} detail="Overlapping selected period"/>
              <ReportMetric label="Contracted monthly rent" value={`GH₵${formatNumber(contractedRent)}`} detail="Agreement terms, not receipts"/>
              <ReportMetric label="Tax payable" value="Not calculated" detail="No tax rate or receipts ledger"/>
              <ReportMetric label="Completed sale records" value="Not tracked" detail="Sales settlements are not captured"/>
            </div>
            <ReportTable headers={["Agreement", "Property", "Term", "Status", "Contracted monthly rent"]}>
              {signedRentals.length ? signedRentals.map((agreement) => <tr key={agreement.id}><td><strong>{agreement.id}</strong></td><td>{data.properties.find((property) => property.id === agreement.propertyId)?.title ?? "Property"}</td><td>{agreement.startDate} – {agreement.endDate}</td><td>{agreement.status}</td><td>GH₵{formatNumber(agreement.monthlyRent)}</td></tr>) : <ReportEmptyRow columns={5} message="No signed rental agreements overlap the selected reporting period."/>}
            </ReportTable>
          </>
        )}

        {reportType === "sales" && (
          <>
            <div className="report-output-metrics">
              <ReportMetric label="For-sale listings" value={forSaleProperties.length} detail="Listings created in period"/>
              <ReportMetric label="Asking prices total" value={`GH₵${formatNumber(forSaleProperties.reduce((total, property) => total + property.price, 0))}`} detail="Not completed-sale proceeds"/>
              <ReportMetric label="Completed sales" value="Not tracked" detail="No settlement records in this demo"/>
            </div>
            <ReportTable headers={["Property", "Area", "Verification", "Available units", "Asking price"]}>
              {forSaleProperties.length ? forSaleProperties.map((property) => <tr key={property.id}><td><strong>{property.title}</strong><small>{property.id}</small></td><td>{property.location}</td><td>{property.verification}</td><td>{data.units.filter((unit) => unit.propertyId === property.id && unit.status === "vacant").length}</td><td>GH₵{formatNumber(property.price)}</td></tr>) : <ReportEmptyRow columns={5} message="No for-sale listings match the selected reporting period."/>}
            </ReportTable>
          </>
        )}

        {reportType === "cases" && (
          <>
            <div className="report-output-metrics">
              <ReportMetric label="Cases in scope" value={reportComplaints.length} detail="Local demo reports"/>
              <ReportMetric label="Open / under review" value={openCases} detail="Awaiting resolution"/>
              <ReportMetric label="Resolved" value={reportComplaints.filter((complaint) => complaint.status === "Resolved").length} detail="Marked resolved in demo"/>
              <ReportMetric label="Pending listings" value={data.properties.filter((property) => property.verification === "pending").length} detail="Not yet searchable"/>
            </div>
            <ReportTable headers={["Case reference", "Category", "Status", "Created"]}>
              {reportComplaints.length ? reportComplaints.map((complaint) => <tr key={complaint.id}><td><strong>{complaint.id}</strong></td><td>{complaint.category}</td><td>{complaint.status}</td><td>{formatDate(complaint.createdAt)}</td></tr>) : <ReportEmptyRow columns={4} message="No cases match the selected reporting period."/>}
            </ReportTable>
          </>
        )}

        {reportType === "leases" && leaseProperties.length > 0 && <p className="report-extra-note">{leaseProperties.length} lease listing(s) are in the selected period; listing prices are not executed lease contracts.</p>}
        {reportType === "sales" && <p className="report-extra-note">Completed sale agreements, buyer payments and seller proceeds are not currently recorded by the SureRent demo.</p>}
        {reportType === "tax" && <p className="report-extra-note">For tax preparation only. Confirm payment records, allowable deductions, rates and filing requirements with the appropriate Ghanaian tax professional or authority.</p>}
        <footer className="report-document-footer"><span>SureRent · Local demo data</span><span>{generatedAt ? `Generated ${formatDateTime(generatedAt)}` : "Generated from current local records"}</span></footer>
      </section>
      {!currentUser && <p className="auth-switch report-controls">Sign in for private owner or officer reporting. <Link href="/auth/sign-in?next=/reports">Sign in</Link></p>}
    </main>
  );
}

function reportUnitsCount(properties: Property[], units: ReturnType<typeof useSureRent>["data"]["units"], vacant: boolean) {
  return properties.reduce((total, property) =>
    total + units.filter((unit) => unit.propertyId === property.id && (vacant ? unit.status === "vacant" : unit.status !== "vacant")).length,
  0);
}

function ReportMetric({ label, value, detail }: { label: string; value: number | string; detail: string }) {
  return <article className="report-metric-card"><span>{label}</span><strong>{value}</strong><small>{detail}</small></article>;
}

function ReportTable({ headers, children }: { headers: string[]; children: React.ReactNode }) {
  return (
    <div className="report-table-scroll">
      <table className="report-table">
        <thead><tr>{headers.map((header) => <th key={header}>{header}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

function ReportEmptyRow({ columns, message }: { columns: number; message: string }) {
  return <tr><td className="report-empty-row" colSpan={columns}>{message}</td></tr>;
}
