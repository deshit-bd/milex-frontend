"use client";

import { useEffect, useState } from "react";
import { FiBarChart2 } from "react-icons/fi";
import Link from "next/link";
import { OVERVIEW_CARDS } from "./dashboardData";
import { fetchDatabase, getDashboardStats } from "@/lib/database";

function getRolePath(role) {
  if (role === "KAM") return "kam";
  if (role === "Line Manager") return "line-manager";
  return "sales";
}

export default function OverviewCards({ session }) {
  const [stats, setStats] = useState({ activeAccounts: 0, pipelineAccounts: 0, yourQueue: 0, conversionRate: 0 });

  useEffect(() => {
    fetchDatabase().then((db) => {
      setStats(getDashboardStats(db.records || [], db.customers || [], session.role));
    });
  }, [session.role]);

  const rolePath = getRolePath(session.role);
  const cards = OVERVIEW_CARDS.map((card) => {
    if (card.label === "Active Accounts") return { ...card, value: stats.activeAccounts, href: `/${rolePath}/customers?view=active` };
    if (card.label === "Pipeline Accounts") return { ...card, value: stats.pipelineAccounts, href: `/${rolePath}/customers?view=pipeline` };
    if (card.label === "Your Queue") return { ...card, value: stats.yourQueue, href: `/${rolePath}/tasks` };
    return card;
  });

  return (
    <section className="overview-grid" aria-label="Account overview">
      {cards.map(({ label, value, icon: Icon, tone, href }) => (
        <Link className={`metric-card ${tone}`} href={href} key={label}>
          <div className="metric-icon"><Icon /></div>
          <p>{label}</p>
          <strong>{value}</strong>
        </Link>
      ))}
      <article className="conversion-card">
        <div className="conversion-top">
          <div className="metric-icon"><FiBarChart2 /></div>
        </div>
        <p>Conversion Rate</p>
        <strong>{stats.conversionRate}<small>%</small></strong>
      </article>
    </section>
  );
}
