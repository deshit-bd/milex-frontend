"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Topbar from "@/components/kam/Topbar";
import KamSidebar from "@/components/kam/Sidebar";
import SalesSidebar from "@/components/sales/SalesSidebar";
import LineManagerSidebar from "@/components/line-manager/LineManagerSidebar";
import ReadOnlySidebar from "@/components/read-only/ReadOnlySidebar";
import { isReadOnlyRole } from "@/lib/auth";
import { fetchDatabase, getActiveAccounts, getPipelineAccounts, readCustomers } from "@/lib/database";

function RoleSidebar({ role }) {
  if (role === "KAM") return <KamSidebar />;
  if (role === "Line Manager") return <LineManagerSidebar />;
  if (isReadOnlyRole(role)) return <ReadOnlySidebar />;
  return <SalesSidebar />;
}

export default function CustomersPage({ session }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [view, setView] = useState("active");
  const [accounts, setAccounts] = useState([]);

  useEffect(() => {
    const requestedView = searchParams.get("view");
    const nextView = requestedView === "pipeline" ? "pipeline" : "active";
    setView(nextView);

    fetchDatabase().then((db) => {
      const customers = db.apiError ? readCustomers() : db.customers || [];
      setAccounts(
        nextView === "pipeline"
          ? getPipelineAccounts(db.records || [])
          : getActiveAccounts(customers)
      );
    });
  }, [searchParams]);

  function openAccount(account) {
    if (isReadOnlyRole(session.role)) {
      router.push(`/viewer/accounts/${account.customerId || account.identifier}`);
      return;
    }
    const rolePath =
      session.role === "KAM"
        ? "kam"
        : session.role === "Line Manager"
          ? "line-manager"
          : "sales";

    router.push(`/${rolePath}/tasks/${account.customerId || account.identifier}`);
  }

  const isPipeline = view === "pipeline";

  return (
    <main className="portal">
      <RoleSidebar role={session.role} />
      <section className="portal-content">
        <Topbar session={session} />
        <div className="records-body">
          <h1>{isPipeline ? "Pipeline Accounts" : "Active Accounts"}</h1>
          <p>{isPipeline ? "Review all accounts currently in progress" : "Manage and review all active customer profiles"}</p>
          <div className="records-table-wrap active-customers-wrap">
            <table className="records-table active-customers-table">
              <thead>
                <tr><th>{isPipeline ? "Identifier" : "Customer ID"}</th><th>Account Name</th><th>Current Status</th><th>Action</th></tr>
              </thead>
              <tbody>
                {accounts.length ? (
                  accounts.map((account) => (
                    <tr key={account.customerId || account.identifier}>
                      <td>{account.customerId || account.identifier}</td>
                      <td>{account.accountName}</td>
                      <td><span className={`record-status ${account.tone || "success"}`}>{account.status}</span></td>
                      <td><button type="button" onClick={() => openAccount(account)}>{isPipeline ? "Open Record" : "View Master Profile"} &gt;</button></td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td className="empty-table-cell" colSpan="4">No {isPipeline ? "pipeline accounts" : "active accounts"} yet</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </main>
  );
}
