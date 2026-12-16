"use client";

import Link from "next/link";
import { useState } from "react";
import { Bell, CheckCheck, Inbox, MailOpen } from "lucide-react";
import { formatDateTime, useSureRent } from "@/lib/store";

export default function NotificationsPage() {
  const { data, currentUser, updateData } = useSureRent();
  const [filter, setFilter] = useState<"all" | "unread">("all");
  if (!currentUser) return <main className="workspace-page"><div className="empty-state"><Bell size={28}/><strong>Sign in to view alerts</strong><span>Notifications are private to each SureRent account.</span><Link className="primary-button" href="/auth/sign-in?next=/notifications">Sign in</Link></div></main>;
  const user = currentUser;
  const ownNotices = data.notifications.filter((notice) => notice.userId === user.id);
  const notifications = ownNotices.filter((notice) => filter === "all" || !notice.readAt);

  function markRead(id: string) {
    updateData((current) => ({ ...current, notifications: current.notifications.map((notice) => notice.id === id && notice.userId === user.id ? { ...notice, readAt: notice.readAt ?? new Date().toISOString() } : notice) }));
  }
  function markAllRead() {
    updateData((current) => ({ ...current, notifications: current.notifications.map((notice) => notice.userId === user.id ? { ...notice, readAt: notice.readAt ?? new Date().toISOString() } : notice) }));
  }

  return (
    <main className="workspace-page">
      <div className="workspace-heading"><div><span className="section-kicker">Updates & alerts</span><h1>Notifications</h1><p>Important activity and reminders for your SureRent account.</p></div><button className="secondary-button" onClick={markAllRead} disabled={!ownNotices.some((notice) => !notice.readAt)}><CheckCheck size={16}/> Mark all read</button></div>
      <div className="notification-toolbar"><div className="notification-filter"><button className={filter === "all" ? "selected" : ""} onClick={() => setFilter("all")}>All <span>{ownNotices.length}</span></button><button className={filter === "unread" ? "selected" : ""} onClick={() => setFilter("unread")}>Unread <span>{ownNotices.filter((notice) => !notice.readAt).length}</span></button></div></div>
      {notifications.length ? <div className="notification-list">{notifications.map((notice) => <article className={notice.readAt ? "notification-card read" : "notification-card unread"} key={notice.id}>
        <span className="notification-type-icon">{notice.readAt ? <MailOpen size={17}/> : <Bell size={17}/>}</span>
        <div className="notification-copy"><div><strong>{notice.title}</strong>{!notice.readAt && <span className="unread-dot"/>}</div><p>{notice.message}</p><small>{formatDateTime(notice.createdAt)}</small></div>
        <div className="notification-actions">{!notice.readAt && <button onClick={() => markRead(notice.id)}>Mark read</button>}<Link href={notice.href} onClick={() => markRead(notice.id)}>Open <span>→</span></Link></div>
      </article>)}</div> : <div className="empty-state"><Inbox size={29}/><strong>{filter === "unread" ? "You are all caught up" : "No notifications yet"}</strong><span>Viewing requests, agreement changes and review decisions will appear here.</span></div>}
      <div className="notification-footnote"><Bell size={15}/><span>Alerts are stored in this local demo. SMS, email, push and WhatsApp delivery are not configured.</span></div>
    </main>
  );
}
