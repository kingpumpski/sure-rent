"use client";

import Link from "next/link";
import { Bell, ChevronDown, House, LogOut, Menu, Plus, UserRound, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useSureRent } from "@/lib/store";

const subscribeToMount = () => () => {};
const getMountedSnapshot = () => true;
const getServerMountedSnapshot = () => false;

export function SiteHeader() {
  const { data, currentUser, signOut } = useSureRent();
  const [navigationMenuPath, setNavigationMenuPath] = useState<string | null>(null);
  const [accountMenuPath, setAccountMenuPath] = useState<string | null>(null);
  const headerInnerRef = useRef<HTMLDivElement>(null);
  const accountTriggerRef = useRef<HTMLButtonElement>(null);
  const mounted = useSyncExternalStore(subscribeToMount, getMountedSnapshot, getServerMountedSnapshot);
  const pathname = usePathname();
  const router = useRouter();
  const menuOpen = navigationMenuPath === pathname;
  const accountOpen = accountMenuPath === pathname;
  const visibleUser = mounted ? currentUser : null;
  const unread = visibleUser
    ? data.notifications.filter((notice) => notice.userId === visibleUser.id && !notice.readAt).length
    : 0;
  const authPage = pathname.startsWith("/auth/");
  const links = [
    { href: "/properties", label: "Find a home" },
    { href: "/dashboard", label: "Owner workspace" },
    ...(visibleUser?.role === "officer" ? [{ href: "/review", label: "Review queue" }] : []),
    ...(visibleUser?.role === "finance" || visibleUser?.role === "owner" || visibleUser?.role === "officer"
      ? [{ href: "/reports", label: "Reports" }] : []),
  ];

  useEffect(() => {
    setNavigationMenuPath(null);
    setAccountMenuPath(null);
  }, [pathname]);

  useEffect(() => {
    if (!accountOpen && !menuOpen) return;
    function closeOutside(event: PointerEvent) {
      if (!headerInnerRef.current?.contains(event.target as Node)) {
        setAccountMenuPath(null);
        setNavigationMenuPath(null);
      }
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setAccountMenuPath(null);
        setNavigationMenuPath(null);
        if (accountOpen) accountTriggerRef.current?.focus();
      }
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [accountOpen, menuOpen]);

  function leaveAccount() {
    signOut();
    setAccountMenuPath(null);
    router.push("/");
  }

  return (
    <header className="site-header">
      <div className="site-header-inner" ref={headerInnerRef}>
        <Link className="brand" href="/" aria-label="SureRent home">
          <span className="brand-mark"><House size={19} /></span>
          <span>Sure<span>Rent</span></span>
        </Link>

        {!authPage && (
          <nav className={menuOpen ? "site-nav open" : "site-nav"} aria-label="Main navigation" id="primary-navigation">
            {links.map((link) => {
              const active = pathname === link.href || (link.href !== "/" && pathname.startsWith(link.href + "/"));
              return (
                <Link
                  aria-current={active ? "page" : undefined}
                  className={active ? "site-nav-link active" : "site-nav-link"}
                  href={link.href}
                  key={link.href}
                  onClick={() => setNavigationMenuPath(null)}
                >
                  {link.label}
                </Link>
              );
            })}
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
              <button
                aria-expanded={accountOpen}
                aria-haspopup="menu"
                className="account-menu-button"
                onClick={() => { setNavigationMenuPath(null); setAccountMenuPath(accountOpen ? null : pathname); }}
                ref={accountTriggerRef}
                type="button"
              >
                <span className="account-avatar">{visibleUser.name.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase()}</span>
                <span className="account-menu-name">{visibleUser.name.split(" ")[0]}</span>
                <ChevronDown size={15} />
              </button>
              {accountOpen && (
                <div className="account-popover" role="menu" aria-label="Account menu">
                  <div className="account-popover-profile">
                    <strong>{visibleUser.name}</strong>
                    <span>{visibleUser.email}</span>
                    <small>{visibleUser.role} · local demo</small>
                  </div>
                  <Link href="/account" onClick={() => setAccountMenuPath(null)} role="menuitem"><UserRound size={16} /> Manage account</Link>
                  <Link href="/agreements" onClick={() => setAccountMenuPath(null)} role="menuitem"><House size={16} /> Tenancy agreements</Link>
                  <button onClick={leaveAccount} role="menuitem" type="button"><LogOut size={16} /> Sign out</button>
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
            <button
              aria-controls="primary-navigation"
              aria-expanded={menuOpen}
              aria-label={menuOpen ? "Close navigation" : "Open navigation"}
              className="site-menu-toggle"
              onClick={() => { setAccountMenuPath(null); setNavigationMenuPath(menuOpen ? null : pathname); }}
              type="button"
            >
              {menuOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
