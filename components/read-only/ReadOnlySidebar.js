"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { READ_ONLY_NAV_ITEMS } from "./readOnlyData";

export default function ReadOnlySidebar() {
  const searchParams = useSearchParams();
  const view = searchParams.get("view") === "active" ? "active" : "pipeline";

  return (
    <aside className="sidebar">
      <img className="sidebar-logo" src="/milex-logo.svg" alt="MileX" />
      <nav className="sidebar-nav" aria-label="Read-only account navigation">
        {READ_ONLY_NAV_ITEMS.map(({ label, icon: Icon, href }) => {
          const itemView = href.includes("view=active") ? "active" : "pipeline";
          return (
            <Link className={`nav-item ${view === itemView ? "active" : ""}`} href={href} key={label}>
              <Icon />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
