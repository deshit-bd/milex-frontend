"use client";

import { useEffect, useState } from "react";
import { FiTag, FiCheckCircle, FiClock, FiXCircle } from "react-icons/fi";
import Sidebar from "@/components/kam/Sidebar";
import Topbar from "@/components/kam/Topbar";
import AccountInfo from "@/components/sales/record/AccountInfo";
import ClientFinalizationPanel from "@/components/sales/record/ClientFinalizationPanel";
import ProcessAuditTrail from "@/components/shared/ProcessAuditTrail";
import { fetchDatabase } from "@/lib/database";
import { SAMPLE_RECORD_DETAIL } from "@/components/sales/record/recordData";

function buildRecordDetail(record = {}) {
  const submitted = record.recommendation || record;
  const base = { ...SAMPLE_RECORD_DETAIL, ...record };

  return {
    ...base,
    identifier: record.identifier || "",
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
    recommendationNote: submitted.recommendationNote || record.recommendationNote || "",
  };
}

function getKamHeroStatus(record, offerDelivered) {
  const stage = record.finalization?.stage || "";
  if (stage === "activated") return "ACTIVE & DISTRIBUTED";
  if (stage === "documents") return "CLIENT FINAL DATA UPDATE";
  if (stage === "final-profile") return "PENDING_PROFILE";

  const clientRejected = record.workflowState === "PENDING_RATE" && stage === "client-rejected";
  if (clientRejected) return "OFFER REJECTED (REVISION REQUIRED)";

  if (offerDelivered) {
    if (record.status?.includes("CLIENT ACCEPTED")) return "CLIENT ACCEPTED OFFER (PENDING AGREEMENT)";
    return "OFFER DELIVERED (PENDING AGREEMENT)";
  }

  // Before offer is delivered
  const approvalStatus = record.lineManagerApproval?.status;
  if (record.workflowState === "PENDING_RATE") {
    if (approvalStatus === "Revision Requested" || record.status === "REVISION REQUESTED BY LM") {
      return "REVISION REQUESTED BY LM";
    }
    return "PENDING RATE PREPARATION";
  }
  if (record.workflowState === "PENDING_APPROVAL") return "PENDING LM APPROVAL";
  if (record.workflowState === "APPROVED_PENDING_OFFER") return "APPROVED (PENDING OFFER LETTER)";

  return "PENDING RATE PREPARATION";
}

function KamStatusBox({ record }) {
  const approval = record.lineManagerApproval || null;
  const clientRejected = record.workflowState === "PENDING_RATE" && record.finalization?.stage === "client-rejected";

  if (clientRejected) {
    return (
      <section className="decision-summary revision">
        <div className="forwarded-status-icon">
          <FiXCircle />
        </div>
        <h2>Offer Rejected by Client</h2>
        <p>Client rejected the offer. Sales Coordinator is revising the rates.</p>
        {record.finalization?.rejectReason && (
          <div className="forwarded-reference">
            <span>CLIENT REJECTION REASON</span>
            <p>{record.finalization.rejectReason}</p>
          </div>
        )}
      </section>
    );
  }

  if (record.workflowState === "PENDING_RATE") {
    if (approval?.status === "Revision Requested" || record.status === "REVISION REQUESTED BY LM") {
      return (
        <section className="decision-summary revision">
          <div className="forwarded-status-icon">
            <FiXCircle />
          </div>
          <h2>Revision Requested</h2>
          <p>The file has been returned to Sales Coordinator for rate revision.</p>
          {approval?.note && (
            <div className="forwarded-reference">
              <span>LINE MANAGER NOTE</span>
              <p>{approval.note}</p>
            </div>
          )}
        </section>
      );
    }
    return (
      <section className="rate-action-box forwarded-status-box">
        <div className="forwarded-status-icon"><FiClock /></div>
        <h2>PENDING RATE PREPARATION</h2>
        <p>Recommendation submitted. Waiting for Sales Coordinator to prepare rates.</p>
      </section>
    );
  }

  if (record.workflowState === "PENDING_APPROVAL") {
    return (
      <section className="rate-action-box forwarded-status-box">
        <div className="forwarded-status-icon"><FiClock /></div>
        <h2>PENDING LM APPROVAL</h2>
        <p>Rate prepared and forwarded. Waiting for Line Manager approval.</p>
      </section>
    );
  }

  if (record.workflowState === "APPROVED_PENDING_OFFER" || approval?.status === "Approved") {
    return (
      <section className="decision-summary approved">
        <div className="forwarded-status-icon">
          <FiCheckCircle />
        </div>
        <h2>Rate Approved</h2>
        <p>Sales Coordinator can now prepare the offer letter.</p>
        {approval?.note && (
          <div className="forwarded-reference">
            <span>LINE MANAGER NOTE</span>
            <p>{approval.note}</p>
          </div>
        )}
      </section>
    );
  }

  let title = "PENDING RATE PREPARATION";
  let description = "Recommendation submitted to Sales Coordinator";
  let icon = <FiCheckCircle />;

  return (
    <section className="rate-action-box forwarded-status-box">
      <div className="forwarded-status-icon">{icon}</div>
      <h2>{title}</h2>
      <p>{description}</p>
    </section>
  );
}

export default function KamAgreementPage({ session, recordId }) {
  const [record, setRecord] = useState(SAMPLE_RECORD_DETAIL);
  const [finalizationStage, setFinalizationStage] = useState("");
  const [auditTrail, setAuditTrail] = useState([]);

  async function loadRecord() {
    const db = await fetchDatabase();
    const currentRecord = (db.records || []).find((item) => item.identifier === recordId) || {};
    setRecord(buildRecordDetail(currentRecord));
    const meaningfulStage = ["final-profile", "documents", "activated"].includes(currentRecord.finalization?.stage)
      ? currentRecord.finalization.stage
      : "client-decision";
    setFinalizationStage(meaningfulStage);
    setAuditTrail(currentRecord.auditTrail || []);
  }

  useEffect(() => {
    window.scrollTo(0, 0);
    document.querySelector(".record-body")?.scrollTo(0, 0);
    loadRecord();
  }, [recordId]);

  function handleFinalizationChange(finalization) {
    setRecord((current) => ({ ...current, finalization }));
    loadRecord();
  }

  const clientRejected = record.workflowState === "PENDING_RATE" && record.finalization?.stage === "client-rejected";
  const offerDelivered = ["OFFER_DELIVERED", "PENDING_PROFILE", "ACTIVE"].includes(record.workflowState);

  let sidebarContent = null;
  if (clientRejected) {
    sidebarContent = (
      <section className="decision-summary revision">
        <div className="forwarded-status-icon"><FiXCircle /></div>
        <h2>Client Rejected Offer</h2>
        <p>The client rejected the offer. Sales Coordinator is revising the rates.</p>
        {record.finalization?.rejectReason && (
          <div className="forwarded-reference">
            <span>CLIENT REJECTION REASON</span>
            <p>{record.finalization.rejectReason}</p>
          </div>
        )}
      </section>
    );
  } else if (offerDelivered) {
    if (finalizationStage === "client-decision") {
      sidebarContent = (
        <ClientFinalizationPanel
          record={record}
          onStageChange={setFinalizationStage}
          onFinalizationChange={handleFinalizationChange}
        />
      );
    }
  } else {
    sidebarContent = <KamStatusBox record={record} />;
  }

  return (
    <main className="portal">
      <Sidebar />
      <section className="portal-content">
        <Topbar session={session} />
        <div className="record-body">
          <section className="record-hero">
            <div>
              <h1>{record.accountName}</h1>
              <span><FiTag /> {record.identifier}</span>
              {record.revisionCount > 0 && <span className="rate-reference"><FiTag /> R{record.revisionCount}-{record.identifier}</span>}
            </div>
            <strong>{getKamHeroStatus(record, offerDelivered)}</strong>
          </section>
          <div className="record-layout">
            <div>
              <AccountInfo record={record} />
              {offerDelivered && finalizationStage !== "client-decision" && finalizationStage !== "client-rejected" && (
                <ClientFinalizationPanel
                  record={record}
                  onStageChange={setFinalizationStage}
                  onFinalizationChange={handleFinalizationChange}
                />
              )}
            </div>
            <aside>
              {sidebarContent}
              <ProcessAuditTrail auditTrail={auditTrail} />
            </aside>
          </div>
        </div>
      </section>
    </main>
  );
}
