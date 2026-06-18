"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { FiBell, FiHelpCircle, FiLogOut, FiMenu, FiSearch, FiSettings, FiX } from "react-icons/fi";
import { logout } from "@/lib/auth";
import { fetchDatabase } from "@/lib/database";
import { NAV_ITEMS } from "@/components/kam/dashboardData";
import { SALES_NAV_ITEMS } from "@/components/sales/salesData";
import { LINE_MANAGER_NAV_ITEMS } from "@/components/line-manager/lineManagerData";
import { READ_ONLY_NAV_ITEMS } from "@/components/read-only/readOnlyData";
import { isReadOnlyRole } from "@/lib/auth";

function getNavItems(role) {
  if (role === "KAM") return NAV_ITEMS;
  if (role === "Line Manager") return LINE_MANAGER_NAV_ITEMS;
  if (isReadOnlyRole(role)) return READ_ONLY_NAV_ITEMS;
  return SALES_NAV_ITEMS;
}

function getInitials(name = "") {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export default function Topbar({ session }) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const profileRef = useRef(null);
  const pathname = usePathname();
  const router = useRouter();
  const navItems = getNavItems(session.role);

  // Search Box states and hooks
  const [query, setQuery] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [db, setDb] = useState({ records: [], customers: [] });
  const searchRef = useRef(null);

  useEffect(() => {
    fetchDatabase().then((data) => {
      setDb(data);
    });
  }, []);

  useEffect(() => {
    function handleClickOutside(event) {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setIsFocused(false);
      }
    }
    document.addEventListener("pointerdown", handleClickOutside);
    return () => {
      document.removeEventListener("pointerdown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    if (!profileOpen) return;

    function closeProfileOnOutsideClick(event) {
      if (!profileRef.current?.contains(event.target)) {
        setProfileOpen(false);
      }
    }

    function closeProfileOnEscape(event) {
      if (event.key === "Escape") {
        setProfileOpen(false);
      }
    }

    document.addEventListener("pointerdown", closeProfileOnOutsideClick);
    document.addEventListener("keydown", closeProfileOnEscape);

    return () => {
      document.removeEventListener("pointerdown", closeProfileOnOutsideClick);
      document.removeEventListener("keydown", closeProfileOnEscape);
    };
  }, [profileOpen]);

  const searchItems = [
    ...(db.records || []).map((r) => ({
      name: r.accountName || "",
      code: r.identifier,
      status: r.status || "Pipeline",
      tone: r.tone || "info",
    })),
    ...(db.customers || []).map((c) => ({
      name: c.accountName || "",
      code: c.customerId,
      status: c.status || "ACTIVE & DISTRIBUTED",
      tone: c.tone || "success",
    })),
  ];

  const filtered = query
    ? searchItems.filter(
        (item) =>
          item.name.toLowerCase().includes(query.toLowerCase()) ||
          item.code.toLowerCase().includes(query.toLowerCase())
      ).slice(0, 8)
    : [];

  const handleItemClick = (item) => {
    setQuery("");
    setIsFocused(false);
    setActiveIndex(-1);

    const rolePath =
      session.role === "KAM"
        ? "kam"
        : session.role === "Line Manager"
        ? "line-manager"
        : isReadOnlyRole(session.role)
        ? "viewer/accounts"
        : "sales";

    router.push(
      isReadOnlyRole(session.role)
        ? `/${rolePath}/${item.code}`
        : `/${rolePath}/tasks/${item.code}`
    );
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      if (filtered.length > 0) {
        handleItemClick(filtered[activeIndex >= 0 ? activeIndex : 0]);
      }
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filtered.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
    } else if (e.key === "Escape") {
      setIsFocused(false);
    }
  };

  return (
    <header className="topbar">
      <div className="topbar-main">
        <button
          className="mobile-menu-button"
          type="button"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <FiX /> : <FiMenu />}
        </button>
        <div className="search-container" ref={searchRef}>
          <div className="search-box">
            <FiSearch />
            <input
              type="search"
              placeholder="Search accounts, leads, or proposals..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActiveIndex(-1);
              }}
              onFocus={() => {
                setIsFocused(true);
                fetchDatabase().then((data) => setDb(data));
              }}
              onKeyDown={handleKeyDown}
            />
          </div>
          {isFocused && query && (
            <div className="search-dropdown">
              {filtered.length > 0 ? (
                filtered.map((item, idx) => (
                  <div
                    key={item.code}
                    className={`search-dropdown-item ${idx === activeIndex ? "active" : ""}`}
                    onClick={() => handleItemClick(item)}
                    onMouseEnter={() => setActiveIndex(idx)}
                  >
                    <span className="search-dropdown-item-name">{item.name}</span>
                    <div className="search-dropdown-item-meta">
                      <span className="search-dropdown-item-code">{item.code}</span>
                      <span className={`record-status ${item.tone || "info"}`} style={{ fontSize: "8px", padding: "1px 4px" }}>
                        {item.status}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="search-dropdown-empty">No results found</div>
              )}
            </div>
          )}
        </div>
      </div>
      <div className="topbar-actions">
        <div className="current-user" title={session.name}>
          <strong>{session.name}</strong>
        </div>
        <button type="button" aria-label="Help"><FiHelpCircle /></button>
        <button type="button" aria-label="Notifications"><FiBell /><i /></button>
        <button type="button" aria-label="Settings"><FiSettings /></button>
        <div className="profile-wrap" ref={profileRef}>
          <button className="avatar-button" type="button" aria-label="Open profile menu" aria-expanded={profileOpen} onClick={() => setProfileOpen((open) => !open)}>{getInitials(session.name)}</button>
          {profileOpen && (
            <div className="profile-menu">
              <strong>{session.role}</strong>
              <small>{session.email}</small>
              <button type="button" onClick={logout}><FiLogOut /> Sign Out</button>
            </div>
          )}
        </div>
      </div>
      {menuOpen && (
        <>
          <button className="mobile-menu-backdrop" type="button" aria-label="Close navigation menu" onClick={() => setMenuOpen(false)} />
          <nav className="mobile-menu-panel" aria-label={`${session.role} mobile navigation`}>
            <img className="mobile-menu-logo" src="/milex-logo.svg" alt="MileX" />
            {navItems.map(({ label, icon: Icon, href }) => (
              <Link
                className={`mobile-menu-item ${pathname === href ? "active" : ""}`}
                href={href}
                key={label}
                onClick={() => setMenuOpen(false)}
              >
                <Icon />
                <span>{label}</span>
              </Link>
            ))}
          </nav>
        </>
      )}
    </header>
  );
}
