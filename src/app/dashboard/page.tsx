"use client";

import Link from "next/link";
import { useState } from "react";
import { Building2, CalendarDays, CircleDollarSign, FileSignature, House, LayoutDashboard, MessageSquare, Settings, ShieldCheck, Users } from "lucide-react";
import { formatMoney, isSearchable, useSureRent } from "@/lib/store";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default function DashboardPage() {
  const { data, currentUser, updateData, addNotice } = useSureRent();
  const [message, setMessage] = useState("");
  const cloudWorkflow = isSupabaseConfigured();

  if (!currentUser) return <main className="workspace-page"><section className="empty-state"><LayoutDashboard size={29}/><strong>Sign in to open your workspace</strong><span>Owners, tenants and review officers have different tools.</span><Link className="primary-button" href="/auth/sign-in?next=/dashboard">Sign in</Link><Link href="/auth/register">Create an account</Link></section></main>;

  const user = currentUser;
  const owned = user.role === "owner" ? data.properties.filter((property) => property.ownerId === user.id) : [];
  const pendingViewings = data.viewings.filter((viewing) => viewing.ownerId === user.id && viewing.status === "Requested");
  const verifiedCount = owned.filter((property) => property.verification === "verified").length;
  const ownAgreements = data.agreements.filter((agreement) => agreement.ownerId === user.id || agreement.tenantId === user.id);
  const contractedRent = ownAgreements.filter((agreement) => agreement.ownerId === user.id && agreement.status === "signed").reduce((total, agreement) => total + agreement.monthlyRent, 0);
  const chartEnd = owned.reduce((latest, property) => {
    const created = new Date(property.createdAt);
    return created > latest ? created : latest;
  }, new Date("2026-01-01T00:00:00.000Z"));
  const chartData = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(Date.UTC(chartEnd.getUTCFullYear(), chartEnd.getUTCMonth() - (5 - index), 1));
    const count = owned.filter((property) => {
      const created = new Date(property.createdAt);
      return created.getUTCMonth() === date.getUTCMonth() && created.getUTCFullYear() === date.getUTCFullYear();
    }).length;
    return { label: date.toLocaleString("en", { month: "short", timeZone: "UTC" }), count, percent: Math.min(100, Math.max(8, count * 30)) };
  });

  function respondViewing(id: string, status: "Confirmed" | "Declined") {
    const viewing = data.viewings.find((item) => item.id === id);
    if (!viewing || viewing.ownerId !== user.id || viewing.status !== "Requested") return;
    const property = data.properties.find((item) => item.id === viewing.propertyId);
    const finalStatus = status === "Confirmed" && (!property || !isSearchable(property, data.units)) ? "Declined" : status;
    updateData((current) => ({ ...current, viewings: current.viewings.map((item) => item.id === id ? { ...item, status: finalStatus } : item) }));
    addNotice(viewing.requesterId, `Viewing ${finalStatus.toLowerCase()}`, finalStatus === "Declined" && status === "Confirmed"
      ? `The viewing for ${property?.title ?? "this property"} could not be confirmed because the listing is no longer verified and vacant.`
      : `Your viewing request for ${property?.title ?? "a property"} was ${finalStatus.toLowerCase()}.`, "/dashboard");
    setMessage(finalStatus !== status ? "The property is no longer verified and vacant, so the viewing was declined. The requester has been notified." : `Viewing ${finalStatus.toLowerCase()}. The requester has been notified.`);
  }

  function suspendListing(id: string) {
    const property = owned.find((item) => item.id === id);
    if (!property || !window.confirm(`Suspend "${property.title}" and remove it from public search?`)) return;
    updateData((current) => ({ ...current, properties: current.properties.map((item) => item.id === id ? { ...item, verification: "suspended" as const } : item) }));
    addNotice(user.id, "Listing suspended", `${property.title} was removed from public search.`, "/dashboard");
    setMessage("Listing suspended. Existing tenancy records were preserved.");
  }

  if (user.role === "officer") {
    const pendingReviews = data.properties.filter((property) => property.verification === "pending").length;
    const openCases = data.complaints.filter((complaint) => complaint.status !== "Resolved").length;
    return <main className="workspace-page">
      <div className="workspace-heading"><div><span className="section-kicker">Officer workspace · {cloudWorkflow ? "Staging" : "Local demo"}</span><h1>Review oversight</h1><p>Unverified properties remain unavailable in public search.</p></div><span className="role-pill"><ShieldCheck size={14}/>{user.name}</span></div>
      <div className="demo-warning"><strong>Operational review is not legal title verification</strong><span>{cloudWorkflow ? "Property submissions and review decisions are persisted in Supabase with audit events. SureRent does not automatically verify identity, title, physical property or government records and is not connected to Rent Control." : "This prototype does not connect to Rent Control or verify legal ownership. Review actions only change data in this browser."}</span></div>
      <div className="dashboard-grid"><Metric title="Pending property reviews" value={pendingReviews} icon={<ShieldCheck/>} href="/review"/><Metric title="Open reports" value={openCases} icon={<MessageSquare/>} href="/complaints"/><Metric title="Published verified" value={data.properties.filter((property) => property.verification === "verified").length} icon={<Building2/>} href="/properties"/><Metric title="Available units" value={data.units.filter((unit) => unit.status === "vacant").length} icon={<House/>} href="/reports"/></div>
      <div className="dashboard-shortcuts"><Link href="/review"><ShieldCheck/>Review submissions<span>{pendingReviews} awaiting review</span></Link><Link href="/complaints"><MessageSquare/>Manage casework<span>{openCases} open cases</span></Link><Link href="/reports"><CircleDollarSign/>Generate reports<span>Export activity as CSV</span></Link></div>
    </main>;
  }

  if (user.role === "tenant") {
    const savedCount = data.favorites.filter((favorite) => favorite.userId === user.id).length;
    const myPendingAgreements = ownAgreements.filter((agreement) => agreement.tenantId === user.id && agreement.status === "pending_tenant").length;
    const myViewings = data.viewings.filter((viewing) => viewing.requesterId === user.id);
    return <main className="workspace-page">
      <div className="workspace-heading"><div><span className="section-kicker">Tenant workspace</span><h1>Welcome, {user.name.split(" ")[0]}</h1><p>Manage your saved homes, requests and tenancy records.</p></div><Link className="primary-button" href="/properties">Find a vacant home</Link></div>
      <div className="dashboard-grid"><Metric title="Saved properties" value={savedCount} icon={<House/>} href="/account"/><Metric title="Agreement proposals" value={myPendingAgreements} icon={<FileSignature/>} href="/agreements"/><Metric title="My reports" value={data.complaints.filter((caseItem) => caseItem.userId === user.id).length} icon={<MessageSquare/>} href="/complaints"/><Metric title="Unread alerts" value={data.notifications.filter((notice) => notice.userId === user.id && !notice.readAt).length} icon={<CalendarDays/>} href="/notifications"/></div>
      <div className="dashboard-shortcuts"><Link href="/properties"><House/>Find verified vacant homes<span>Occupied homes stay hidden</span></Link><Link href="/agreements"><FileSignature/>Tenancy agreements<span>Review and sign proposals</span></Link><Link href="/account"> <Settings/>Manage your account<span>Profile and saved homes</span></Link></div>
      {myViewings.length > 0 && <section className="viewing-requests"><div className="panel-heading"><div><span>Appointments</span><h2>My viewing requests</h2></div></div>{myViewings.map((viewing) => <article className="viewing-request" key={viewing.id}><div><strong>{data.properties.find((property) => property.id === viewing.propertyId)?.title ?? "Property"}</strong><span>Preferred: {viewing.preferredDate} · {viewing.status}</span><p>{viewing.message}</p></div><Link href={`/properties/${viewing.propertyId}`}>Open property →</Link></article>)}</section>}
    </main>;
  }

  if (user.role === "finance") {
    const signedAgreements = data.agreements.filter((agreement) => agreement.status === "signed" || agreement.status === "ended");
    const activeListings = data.properties.filter((property) => property.verification === "verified").length;
    return <main className="workspace-page">
      <div className="workspace-heading"><div><span className="section-kicker">Finance workspace · Local demo</span><h1>Account reporting</h1><p>Generate period-scoped reports from recorded listings and agreement terms.</p></div><Link className="primary-button" href="/reports">Open reports</Link></div>
      <div className="demo-warning"><strong>Recorded contract data only</strong><span>SureRent has no payment ledger or tax rules configured. These totals do not represent receipts, taxable income or tax payable.</span></div>
      <div className="dashboard-grid"><Metric title="Verified listings" value={activeListings} icon={<Building2/>} href="/reports"/><Metric title="Recorded rental agreements" value={signedAgreements.length} icon={<FileSignature/>} href="/reports"/><Metric title="Sales completed" value="Not tracked" icon={<CircleDollarSign/>} href="/reports"/><Metric title="Tax periods" value="Select period" icon={<CalendarDays/>} href="/reports"/></div>
      <div className="dashboard-shortcuts"><Link href="/reports">Tax support report<span>Contracted rent only; no tax calculation</span></Link><Link href="/reports">Rental & lease register<span>Recorded agreement terms</span></Link><Link href="/reports">Sales listing summary<span>Asking prices, not completed sales</span></Link></div>
    </main>;
  }

  return (
    <main className="dashboard-page">
      <aside className="dashboard-sidebar">
        <Link href="/" className="brand light"><span className="brand-mark"><House size={20}/></span><span>Sure<span>Rent</span></span></Link>
        <nav>
          <Link href="/dashboard" className="active"><LayoutDashboard size={18}/>Overview</Link>
          <Link href="/properties/new"><Building2 size={18}/>Add property</Link>
          <Link href="/inventory"><House size={18}/>Room inventory</Link>
          <Link href="/agreements"><FileSignature size={18}/>Agreements</Link>
          <Link href="/notifications"><CalendarDays size={18}/>Notifications</Link>
          <Link href="/reports"><CircleDollarSign size={18}/>Reports</Link>
          <Link href="/account"><Settings size={18}/>Account</Link>
        </nav>
        <div className="sidebar-bottom"><Link href="/complaints/new"><MessageSquare size={18}/>Report an issue</Link><div className="user-chip"><span>{user.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</span><div><strong>{user.name}</strong><small>Property owner</small></div></div></div>
      </aside>
      <section className="dashboard-main">
        <header className="dashboard-header"><div><span>Owner portfolio overview</span><h1>Good morning, {user.name.split(" ")[0]}</h1></div><div className="dashboard-actions"><Link href="/properties/new">+ Add Property</Link><span className="avatar">{user.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</span></div></header>
        <div className="dashboard-grid">
          <article className="metric-card"><span className="metric-icon"><Building2/></span><div><p>Your properties</p><strong>{owned.length}</strong><small>{owned.filter((property) => property.verification === "pending").length} awaiting review</small></div></article>
          <article className="metric-card"><span className="metric-icon"><ShieldCheck/></span><div><p>Verified listings</p><strong>{verifiedCount}</strong><small>{owned.length ? Math.round((verifiedCount / owned.length) * 100) : 0}% of your submissions</small></div></article>
          <article className="metric-card"><span className="metric-icon"><Users/></span><div><p>Viewing requests</p><strong>{pendingViewings.length}</strong><small>Awaiting your response</small></div></article>
          <article className="metric-card"><span className="metric-icon"><CircleDollarSign/></span><div><p>Contracted monthly rent</p><strong>{formatMoney(contractedRent)}</strong><small>Signed agreements only · not payment income</small></div></article>
        </div>
        <div className="dashboard-panels">
          <article className="chart-panel">          <div className="panel-heading"><div><span>Property submissions</span><h2>Six months ending with latest listing</h2></div><Link href="/reports">Reports →</Link></div><div className="chart"><div className="chart-lines"><i/><i/><i/><i/></div>{chartData.map((item) => <div className="bar-wrap" key={item.label}><div className="bar" style={{height:`${item.percent}%`}}/><span>{item.label} · {item.count}</span></div>)}</div></article>
          <article className="activity-panel"><div className="panel-heading"><div><span>Stay informed</span><h2>Quick actions</h2></div></div><div className="owner-action-list"><Link href="/inventory"><House size={16}/>Update room availability<ArrowLabel/></Link><Link href="/agreements/new"><FileSignature size={16}/>Prepare tenancy agreement<ArrowLabel/></Link><Link href="/notifications"><CalendarDays size={16}/>Open notifications<ArrowLabel/></Link><Link href="/reports"><CircleDollarSign size={16}/>Generate a report<ArrowLabel/></Link></div></article>
        </div>
        {message && <p className="form-feedback" role="status">{message}</p>}
        <article className="table-panel owner-table"><div className="panel-heading"><div><span>Portfolio</span><h2>My properties & availability</h2></div><Link href="/inventory">Manage rooms</Link></div>
          <div className="table-scroll"><table><thead><tr><th>Property</th><th>Location</th><th>Verification</th><th>Vacant units</th><th>Listing status</th><th>Actions</th></tr></thead><tbody>
            {owned.map((property) => <tr key={property.id}><td><span className="table-thumb" style={{backgroundImage:`url(${property.image})`}}/><strong>{property.title}</strong></td><td>{property.location}</td><td><span className={`status ${property.verification === "verified" ? "verified" : property.verification === "rejected" ? "rejected" : "review"}`}>{property.verification}</span></td><td>{data.units.filter((unit) => unit.propertyId === property.id && unit.status === "vacant").length}</td><td>{property.verification === "verified" && property.availability === "vacant" ? <span className="status verified">Searchable</span> : <span className="status review">Hidden</span>}</td><td><div className="property-row-actions"><Link href={`/properties/${property.id}/edit`}>Edit</Link>{property.verification !== "suspended" && <button onClick={() => suspendListing(property.id)}>Suspend</button>}</div></td></tr>)}
          </tbody></table></div>
          {!owned.length && <div className="empty-state compact"><Building2 size={24}/><strong>No properties submitted</strong><span>Submit your first property for review.</span><Link className="primary-button" href="/properties/new">Add property</Link></div>}
        </article>
        {pendingViewings.length > 0 && <section className="viewing-requests"><div className="panel-heading"><div><span>Owner action required</span><h2>Viewing requests</h2></div><span>{pendingViewings.length} pending</span></div>{pendingViewings.map((viewing) => {
          const property = data.properties.find((item) => item.id === viewing.propertyId);
          const requester = data.users.find((item) => item.id === viewing.requesterId);
          return <article className="viewing-request" key={viewing.id}><div><strong>{property?.title ?? "Property"}</strong><span>{requester?.name} · {viewing.preferredDate}</span><p>{viewing.message}</p></div><div><button onClick={() => respondViewing(viewing.id,"Confirmed")}>Confirm</button><button className="danger-outline-button" onClick={() => respondViewing(viewing.id,"Declined")}>Decline</button></div></article>;
        })}</section>}
      </section>
    </main>
  );
}

function Metric({ title, value, icon, href }: { title: string; value: number | string; icon: React.ReactNode; href: string }) {
  return <Link className="metric-card metric-link" href={href}><span className="metric-icon">{icon}</span><div><p>{title}</p><strong>{value}</strong><small>Open details →</small></div></Link>;
}

function ArrowLabel() { return <span aria-hidden="true">→</span>; }
