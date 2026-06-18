"use client";

import { useEffect, useState } from "react";
import { FiCheckCircle, FiClock, FiFileText, FiTag, FiXCircle } from "react-icons/fi";
import Topbar from "@/components/kam/Topbar";
import OfferLetterPreview from "@/components/sales/record/OfferLetterPreview";
import AccountInfo from "@/components/sales/record/AccountInfo";
import { SAMPLE_RECORD_DETAIL } from "@/components/sales/record/recordData";
import { fetchDatabase } from "@/lib/database";
import LineManagerSidebar from "./LineManagerSidebar";
import LineManagerActionBox from "./record/LineManagerActionBox";
import ProcessAuditTrail from "@/components/shared/ProcessAuditTrail";
import ActiveSupportingDocuments from "@/components/shared/ActiveSupportingDocuments";

function DecisionSummary({ decision }) {
  const approved = decision?.status === "Approved";

  return (
    <section className={`decision-summary ${approved ? "approved" : "revision"}`}>
      <div className="forwarded-status-icon">
        {approved ? <FiCheckCircle /> : <FiXCircle />}
      </div>
      <h2>{approved ? "Rate Approved" : "Revision Requested"}</h2>
      <p>
        {approved
          ? "Sales Coordinator can now prepare the offer letter."
          : "The file has been returned to Sales Coordinator for rate revision."}
      </p>
      {decision?.note && (
        <div className="forwarded-reference">
          <span>LINE MANAGER NOTE</span>
          <p>{decision.note}</p>
        </div>
      )}
    </section>
  );
}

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
    keyContact: {
      name: submitted.keyName || record.keyContact?.name || "",
      phone: submitted.keyMobile || record.keyContact?.phone || "",
      email: submitted.keyEmail || record.keyContact?.email || "",
    },
    seniorContact: {
      name: submitted.seniorName || record.seniorContact?.name || "",
      phone: submitted.seniorMobile || record.seniorContact?.phone || "",
      email: submitted.seniorEmail || record.seniorContact?.email || "",
    },
    financialContact: {
      name: submitted.financialName || record.financialContact?.name || "",
      phone: submitted.financialMobile || record.financialContact?.phone || "",
      email: submitted.financialEmail || record.financialContact?.email || "",
    },
    recommendationNote: submitted.recommendationNote || record.recommendationNote || "",
  };
}

function getLineManagerHeroStatus(record, offerDelivered) {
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

export default function LineManagerRecordPlaceholder({ session, recordId }) {
  const [record, setRecord] = useState(SAMPLE_RECORD_DETAIL);
  const [decision, setDecision] = useState(null);
  const [auditTrail, setAuditTrail] = useState([]);
  const [previewOpen, setPreviewOpen] = useState(false);

  async function loadRecord() {
    const db = await fetchDatabase();
    const dbRecord = (db.records || []).find((item) => item.identifier === recordId) || {};
    setRecord(buildRecordDetail(dbRecord));
    setDecision(dbRecord.status === "PENDING LM APPROVAL" ? null : dbRecord.lineManagerApproval || null);
    setAuditTrail(dbRecord.auditTrail || []);
  }

  useEffect(() => {
    window.scrollTo(0, 0);
    document.querySelector(".record-body")?.scrollTo(0, 0);
    loadRecord();
  }, [recordId]);

  function handleDecision(newDecision) {
    setDecision(newDecision);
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
    let approvedBoxText = "OFFER DELIVERED. KAM WILL COLLECT CUSTOMER SIGNATURE & AGREEMENT.";
    let handoffNoteText = "Record is now available in KAM Task Queue & Record.";

    if (record.workflowState === "PENDING_PROFILE") {
      approvedBoxText = "CLIENT AGREEMENT ACCEPTED. KAM IS CONFIGURING ACCOUNT PROFILE.";
      handoffNoteText = "Waiting for KAM to complete final account profile.";
    } else if (record.workflowState === "ACTIVE") {
      approvedBoxText = "CUSTOMER PROFILE ACTIVATED & DISTRIBUTED.";
      handoffNoteText = "The onboarding process is successfully completed.";
    }

    sidebarContent = (
      <section className="approved-action-box">
        <p>{approvedBoxText}</p>
        <div className="handoff-note">
          <FiCheckCircle />
          <span>{handoffNoteText}</span>
        </div>
        <div>
          <button type="button" onClick={() => setPreviewOpen(true)}>
            <FiFileText /> View Offer Letter
          </button>
        </div>
      </section>
    );
  } else if (record.workflowState === "PENDING_RATE") {
    if (record.lineManagerApproval?.status === "Revision Requested") {
      sidebarContent = <DecisionSummary decision={record.lineManagerApproval} />;
    } else {
      sidebarContent = (
        <section className="rate-action-box forwarded-status-box">
          <div className="forwarded-status-icon"><FiClock /></div>
          <h2>PENDING RATE PREPARATION</h2>
          <p>Recommendation submitted. Waiting for Sales Coordinator to prepare rates.</p>
        </section>
      );
    }
  } else if (record.workflowState === "PENDING_APPROVAL") {
    sidebarContent = <LineManagerActionBox record={record} onDecision={handleDecision} />;
  } else if (record.workflowState === "APPROVED_PENDING_OFFER") {
    sidebarContent = <DecisionSummary decision={record.lineManagerApproval} />;
  } else {
    sidebarContent = decision ? <DecisionSummary decision={decision} /> : <LineManagerActionBox record={record} onDecision={handleDecision} />;
  }

  return (
    <main className="portal">
      <LineManagerSidebar />
      <section className="portal-content">
        <Topbar session={session} />
        <div className="record-body">
          <section className="record-hero">
            <div><h1>{record.accountName}</h1><span><FiTag /> {record.identifier}</span>{record.revisionCount > 0 && <span className="rate-reference"><FiTag /> R{record.revisionCount}-{record.identifier}</span>}</div>
            <strong>{getLineManagerHeroStatus(record, offerDelivered)}</strong>
          </section>
          <div className="record-layout">
            <div>
              <AccountInfo record={record} />
              {record.workflowState === "ACTIVE" && (
                <ActiveSupportingDocuments documents={record.documents || []} />
              )}
            </div>
            <aside>
              {sidebarContent}
              <ProcessAuditTrail auditTrail={auditTrail} />
            </aside>
          </div>
        </div>
      </section>
      {previewOpen && <OfferLetterPreview record={record} onClose={() => setPreviewOpen(false)} />}
    </main>
  );
}
