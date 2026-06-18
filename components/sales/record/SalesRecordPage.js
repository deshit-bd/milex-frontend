"use client";

import { useEffect, useState } from "react";
import { FiTag } from "react-icons/fi";
import Topbar from "@/components/kam/Topbar";
import SalesSidebar from "../SalesSidebar";
import AccountInfo from "./AccountInfo";
import ProcessAuditTrail from "@/components/shared/ProcessAuditTrail";
import RateActionBox from "./RateActionBox";
import ForwardedRateStatusBox from "./ForwardedRateStatusBox";
import ApprovedOfferActions from "./ApprovedOfferActions";
import { fetchDatabase } from "@/lib/database";
import { SAMPLE_RECORD_DETAIL } from "./recordData";
import ActiveSupportingDocuments from "@/components/shared/ActiveSupportingDocuments";

function getApprovedStatus(record) {
  const ws = record.workflowState || "";
  const status = record.status || "";

  if (ws === "ACTIVE") return "PROFILE ACTIVATED";
  if (ws === "PENDING_PROFILE") {
    if (status === "CLIENT FINAL DATA UPDATE") return "CLIENT FINAL DATA UPDATE";
    return "PENDING_PROFILE";
  }
  if (ws === "OFFER_DELIVERED") {
    if (status?.includes("CLIENT ACCEPTED")) return "CLIENT ACCEPTED OFFER (PENDING AGREEMENT)";
    return "OFFER DELIVERED (PENDING AGREEMENT)";
  }
  return "APPROVED (PENDING OFFER LETTER)";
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

export default function SalesRecordPage({ session, recordId }) {
  const [record, setRecord] = useState(SAMPLE_RECORD_DETAIL);
  const [approved, setApproved] = useState(false);
  const [revisionRequested, setRevisionRequested] = useState(false);
  const [offerDelivered, setOfferDelivered] = useState(false);
  const [finalizationStage, setFinalizationStage] = useState("");
  const [rateForwarded, setRateForwarded] = useState(false);
  const [revisionNote, setRevisionNote] = useState("");
  const [customerAccepted, setCustomerAccepted] = useState(false);
  const [auditTrail, setAuditTrail] = useState([]);
  const [previousRateAction, setPreviousRateAction] = useState(null);

  async function loadRecord() {
    const db = await fetchDatabase();
    const currentRecord = (db.records || []).find((item) => item.identifier === recordId) || {};
    const parsedApproval = currentRecord.lineManagerApproval || null;
    const parsedOfferDocument = currentRecord.offerDocument || null;
    const parsedFinalization = currentRecord.finalization || null;
    const status = currentRecord.status || "";
    const workflowState = currentRecord.workflowState || "";

    // Use backend workflowState as the primary source of truth
    const isPendingRate = workflowState === "PENDING_RATE";
    const isPendingApproval = workflowState === "PENDING_APPROVAL" || status === "PENDING LM APPROVAL";
    const isApprovedState = workflowState === "APPROVED_PENDING_OFFER" || workflowState === "OFFER_DELIVERED" || workflowState === "PENDING_PROFILE" || workflowState === "ACTIVE";
    const clientRejected = isPendingRate && parsedFinalization?.stage === "client-rejected";

    // LM revision: approval says Revision Requested AND we're back to PENDING_RATE (not re-forwarded yet)
    const isLmRevision = parsedApproval?.status === "Revision Requested" && !isPendingApproval && isPendingRate;
    // Client rejection: client rejected AND SC has not yet re-forwarded a new rate
    const isClientRejectionPending = clientRejected && !isPendingApproval && isPendingRate;
    const isRevisionRequested = isLmRevision || isClientRejectionPending;

    const hasDeliveredOffer =
      workflowState === "OFFER_DELIVERED" ||
      workflowState === "PENDING_PROFILE" ||
      workflowState === "ACTIVE";
    const hasCustomerAccepted =
      workflowState === "PENDING_PROFILE" ||
      workflowState === "ACTIVE";

    setApproved(isApprovedState && !clientRejected);
    setRevisionRequested(isRevisionRequested);
    setRevisionNote(
      // Backend always keeps the latest rejection note in revisionNote
      // (cleared on forwardRate/approve, set on LM reject or client reject)
      currentRecord.revisionNote || parsedApproval?.note || parsedFinalization?.rejectReason || ""
    );
    // rateForwarded = true only when actually waiting for LM (PENDING_APPROVAL state)
    setRateForwarded(isPendingApproval);
    setOfferDelivered(hasDeliveredOffer);
    setCustomerAccepted(hasCustomerAccepted);
    // Only store meaningful post-offer finalization stages (ignore stale client-rejected)
    const meaningfulStage = ["final-profile", "documents", "activated"].includes(parsedFinalization?.stage)
      ? parsedFinalization.stage
      : "";
    setFinalizationStage(meaningfulStage);
    setRecord(buildRecordDetail(currentRecord));
    setAuditTrail(currentRecord.auditTrail || []);
    const lastForwarded = currentRecord.auditTrail?.find((entry) => entry.action === "RATE_FORWARDED");
    setPreviousRateAction(lastForwarded?.details || null);
  }

  useEffect(() => {
    window.scrollTo(0, 0);
    document.querySelector(".record-body")?.scrollTo(0, 0);
    loadRecord();
  }, [recordId]);

  function handleDocumentGenerated() {
    loadRecord();
  }

  function handleCustomerAccepted() {
    setCustomerAccepted(true);
    loadRecord();
  }

  function handleFinalizationChange(finalization) {
    setRecord((current) => ({ ...current, finalization }));
    if (finalization?.stage === "client-rejected") {
      setApproved(false);
      setRevisionRequested(true);
      setRevisionNote(finalization.rejectReason || "");
      setOfferDelivered(false);
      setCustomerAccepted(false);
    }
    loadRecord();
  }

  return (
    <main className="portal">
      <SalesSidebar />
      <section className="portal-content">
        <Topbar session={session} />
        <div className="record-body">
          <section className="record-hero">
            <div>
              <h1>{record.accountName}</h1>
              <span><FiTag /> {record.identifier}</span>
              {record.revisionCount > 0 && <span className="rate-reference"><FiTag /> R{record.revisionCount}-{record.identifier}</span>}
            </div>
            <strong>{approved ? getApprovedStatus(record) : revisionRequested ? (record.lineManagerApproval?.status === "Revision Requested" ? "REVISION REQUESTED BY LM" : "OFFER REJECTED (REVISION REQUIRED)") : rateForwarded ? "PENDING LM APPROVAL" : "PENDING RATE PREPARATION"}</strong>
          </section>
          <div className="record-layout">
            <div>
              <AccountInfo record={record} />
              {record.workflowState === "ACTIVE" && (
                <ActiveSupportingDocuments documents={record.documents || []} />
              )}
            </div>
            <aside>
              {approved ? (
                <ApprovedOfferActions
                  record={record}
                  offerSent={offerDelivered}
                  onDocumentGenerated={handleDocumentGenerated}
                />
              ) : revisionRequested ? (
                <RateActionBox
                  record={record}
                  existingRateAction={record.rateAction || previousRateAction}
                  initialRevisionNote={revisionNote || "Line Manager requested a revision. Please update the rate and forward it again."}
                  isClientRejection={record.finalization?.stage === "client-rejected" && record.lineManagerApproval?.status !== "Revision Requested"}
                  onForward={loadRecord}
                />
              ) : rateForwarded ? (
                <ForwardedRateStatusBox record={record} />
              ) : (
                <RateActionBox record={record} existingRateAction={record.rateAction || previousRateAction} onForward={loadRecord} />
              )}
              <ProcessAuditTrail auditTrail={auditTrail} />
            </aside>
          </div>
        </div>
      </section>
    </main>
  );
}
