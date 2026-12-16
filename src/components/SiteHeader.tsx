"use client";

import Link from "next/link";
import { Bell, ChevronDown, House, LogOut, Menu, Plus, UserRound, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { useSureRent } from "@/lib/store";

const subscribeToMount = () => () => {};
const getMountedSnapshot = () => true;
const getServerMountedSnapshot = () => false;

export function SiteHeader() {
  const { data, currentUser, signOut } = useSureRent();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const mounted = useSyncExternalStore(subscribeToMount, getMountedSnapshot, getServerMountedSnapshot);
  const pathname = usePathname();
  const router = useRouter();
  const visibleUser = mounted ? currentUser : null;
  const unread = visibleUser
    ? data.notifications.filter((notice) => notice.userId === visibleUser.id && !notice.readAt).length
    : 0;
  const authPage = pathname.startsWith("/auth/");

  function leaveAccount() {
    signOut();
    setAccountOpen(false);
    router.push("/");
  }

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link className="brand" href="/" aria-label="SureRent home">
          <span className="brand-mark"><House size={19} /></span>
          <span>Sure<span>Rent</span></span>
        </Link>
        {!authPage && (
          <nav className={menuOpen ? "site-nav open" : "site-nav"} aria-label="Main navigation">
            <Link href="/properties" onClick={() => setMenuOpen(false)}>Find a home</Link>
            <Link href="/dashboard" onClick={() => setMenuOpen(false)}>Owner workspace</Link>
            {visibleUser?.role === "officer" && <Link href="/review" onClick={() => setMenuOpen(false)}>Review queue</Link>}
            <Link href="/reports" onClick={() => setMenuOpen(false)}>Reports</Link>
          </nav>
        )}
        <div className="site-header-actions">
          {!authPage && visibleUser && (
            <Link className="header-icon-button notification-trigger" href="/notifications" aria-label={`Notifications, ${unread} unread`}>
              <Bell size={19} />
              {unread > 0 && <span className="notification-count">{unread > 9 ? "9+" : unread}</span>}
            </Link>
          )}
          {visibleUser ? (
            <div className="account-menu-wrap">
              <button className="account-menu-button" onClick={() => setAccountOpen(!accountOpen)} aria-expanded={accountOpen}>
                <span className="account-avatar">{visibleUser.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</span>
                <span className="account-menu-name">{visibleUser.name.split(" ")[0]}</span>
                <ChevronDown size={15} />
              </button>
              {accountOpen && (
                <div className="account-popover">
                  <div className="account-popover-profile"><strong>{visibleUser.name}</strong><span>{visibleUser.email}</span><small>{visibleUser.role} · local demo</small></div>
                  <Link href="/account" onClick={() => setAccountOpen(false)}><UserRound size={15} /> Manage account</Link>
                  <Link href="/agreements" onClick={() => setAccountOpen(false)}><House size={15} /> Tenancy agreements</Link>
                  <button onClick={leaveAccount}><LogOut size={15} /> Sign out</button>
                </div>
              )}
            </div>
          ) : (
            <Link className="header-sign-in" href="/auth/sign-in">Sign in</Link>
          )}
          {!authPage && visibleUser?.role === "owner" && (
            <Link className="header-add-property" href="/properties/new"><Plus size={16} /> List property</Link>
          )}
          {!authPage && (
            <button className="site-menu-toggle" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle navigation">
              {menuOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
