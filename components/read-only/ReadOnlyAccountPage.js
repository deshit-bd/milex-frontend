"use client";

import { useEffect, useState } from "react";
import { FiArrowLeft, FiBriefcase } from "react-icons/fi";
import { useRouter } from "next/navigation";
import Topbar from "@/components/kam/Topbar";
import ProcessAuditTrail from "@/components/shared/ProcessAuditTrail";
import { fetchDatabase } from "@/lib/database";
import ReadOnlySidebar from "./ReadOnlySidebar";
import ActiveSupportingDocuments from "@/components/shared/ActiveSupportingDocuments";
import AccountInfo from "@/components/sales/record/AccountInfo";
import { SAMPLE_RECORD_DETAIL } from "@/components/sales/record/recordData";

function buildRecordDetail(record = {}) {
  const submitted = record.recommendation || record;
  const base = { ...SAMPLE_RECORD_DETAIL, ...record };

  return {
    ...base,
    identifier: record.identifier || record.customerId || "",
    accountName: submitted.accountName || record.accountName || "",
    address: submitted.primaryAddress || record.address || "",
    businessType: submitted.businessType || record.businessType || "",
    mobile: submitted.mobileNumber || record.mobile || "",
    email: submitted.emailAddress || record.email || "",
    requestedLimit: submitted.creditLimit
      ? `TK ${submitted.creditLimit}${submitted.creditPeriod ? ` (${submitted.creditPeriod} Days)` : ""}`
      : record.requestedLimit || "",
    seniorContact: {
      name: submitted.seniorName || record.seniorContact?.name || "",
      phone: submitted.seniorMobile || record.seniorContact?.phone || "",
      email: submitted.seniorEmail || record.seniorContact?.email || "",
    },
    keyContact: {
      name: submitted.keyName || record.keyContact?.name || "",
      phone: submitted.keyMobile || record.keyContact?.phone || "",
      email: submitted.keyEmail || record.keyContact?.email || "",
    },
    financialContact: {
      name: submitted.financialName || record.financialContact?.name || "",
      phone: submitted.financialMobile || record.financialContact?.phone || "",
      email: submitted.financialEmail || record.financialContact?.email || "",
    },
    recommendationNote:
      submitted.recommendationNote || record.recommendationNote || "",
  };
}

export default function ReadOnlyAccountPage({ session, recordId }) {
  const router = useRouter();
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDatabase().then((db) => {
      const normalizedId = String(recordId || "").replace(/^MLX-/, "MLX");
      const workflowRecord = (db.records || []).find(
        (item) => item.identifier === normalizedId
      );
      const customer = (db.customers || []).find(
        (item) => item.customerId === normalizedId
      );
      const mergedRecord = workflowRecord
        ? { ...customer, ...workflowRecord }
        : customer || null;
      setRecord(mergedRecord ? buildRecordDetail(mergedRecord) : null);
      setLoading(false);
    });
  }, [recordId]);

  return (
    <main className="portal">
      <ReadOnlySidebar />
      <section className="portal-content">
        <Topbar session={session} />
        <div className="record-body">
          <button className="read-only-back" type="button" onClick={() => router.back()}>
            <FiArrowLeft /> Back to accounts
          </button>
          {loading ? (
            <p>Loading account details...</p>
          ) : !record ? (
            <section className="account-info-card"><h2>Account not found</h2></section>
          ) : (
            <>
              <section className="record-hero">
                <div>
                  <span><FiBriefcase /> READ-ONLY ACCOUNT DETAILS</span>
                  <h1>{record.accountName}</h1>
                </div>
                <strong className={`record-status ${record.tone || "info"}`}>
                  {record.status}
                </strong>
              </section>
              <div className="record-layout">
                <div>
                  <AccountInfo record={record} />
                  {record.workflowState === "ACTIVE" && (
                    <ActiveSupportingDocuments documents={record.documents || []} />
                  )}
                </div>
                <aside>
                  <ProcessAuditTrail auditTrail={record.auditTrail || []} />
                </aside>
              </div>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
