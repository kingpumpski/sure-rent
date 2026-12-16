"use client";

import Link from "next/link";
import { MessageSquareWarning } from "lucide-react";
import { formatDateTime, useSureRent } from "@/lib/store";

export default function ComplaintsPage() {
  const { data, currentUser, updateData, addNotice } = useSureRent();
  if (!currentUser) return <main className="workspace-page"><div className="empty-state"><MessageSquareWarning size={29}/><strong>Sign in to view reports</strong><span>Report records are restricted to their creator and authorised review officers.</span><Link className="primary-button" href="/auth/sign-in?next=/complaints">Sign in</Link></div></main>;
  const officer = currentUser.role === "officer";
  const userId = currentUser.id;
  const complaints = (officer ? data.complaints : data.complaints.filter((complaint) => complaint.userId === userId)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  function changeStatus(id: string, status: "Under review" | "Resolved") {
    const complaint = data.complaints.find((item) => item.id === id);
    if (!complaint || !officer) return;
    updateData((current) => ({ ...current, complaints: current.complaints.map((item) => item.id === id ? {
      ...item,
      status,
      history: [...item.history, { status, actorId: userId, note: `Case status changed to ${status.toLowerCase()}.`, at: new Date().toISOString() }],
    } : item) }));
    addNotice(complaint.userId, `Case ${status.toLowerCase()}`, `${id} is now marked ${status.toLowerCase()} in the demo.`, "/complaints");
  }

  return (
    <main className="workspace-page">
      <div className="workspace-heading"><div><span className="section-kicker">{officer ? "Officer casework" : "Your case records"}</span><h1>{officer ? "Reports & cases" : "My reports"}</h1><p>{officer ? "Demo case status changes are visible to the reporting user." : "Track each case reference and its current status."}</p></div><Link className="primary-button" href="/complaints/new">+ New report</Link></div>
      <div className="demo-warning"><strong>Local-only case management</strong><span>Cases entered here are stored in this browser and are not submitted to a real regulator or support team.</span></div>
      {complaints.length ? <div className="case-list">{complaints.map((complaint) => {
        const property = data.properties.find((item) => item.id === complaint.propertyId);
        const reporter = data.users.find((item) => item.id === complaint.userId);
        return <article className="case-card" key={complaint.id}>
          <div className="case-card-top"><div><span className="section-kicker">{complaint.id} · {complaint.category}</span><h2>{property?.title ?? "General report"}</h2><p>{property?.location ?? "No property attached"} · {formatDateTime(complaint.createdAt)}</p></div><span className={`case-status ${complaint.status.toLowerCase().replace(" ", "-")}`}>{complaint.status}</span></div>
          <p className="case-description">{complaint.description}</p>
          <div className="case-history"><strong>Case history</strong>{complaint.history.map((entry, index) => <span key={`${entry.at}-${index}`}>{formatDateTime(entry.at)} · {entry.note}</span>)}</div>
          {officer && <div className="case-officer-actions"><span>Reported by {reporter?.name ?? "Unknown"}</span><button disabled={complaint.status === "Under review" || complaint.status === "Resolved"} onClick={() => changeStatus(complaint.id, "Under review")}>Start review</button><button disabled={complaint.status === "Resolved"} onClick={() => changeStatus(complaint.id, "Resolved")}>Mark resolved</button></div>}
        </article>;
      })}</div> : <div className="empty-state"><MessageSquareWarning size={29}/><strong>No reports yet</strong><span>A case reference and status will appear here after you submit a report.</span><Link className="primary-button" href="/complaints/new">Submit a report</Link></div>}
    </main>
  );
}
