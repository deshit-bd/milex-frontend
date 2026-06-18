"use client";

import { useState } from "react";
import { FiArrowRight, FiCheckCircle, FiFileText, FiMail } from "react-icons/fi";
import Swal from "sweetalert2";
import OfferLetterPreview from "./OfferLetterPreview";
import { generateOfferOnServer } from "@/lib/database";

export default function ApprovedOfferActions({ record, offerSent = false, onDocumentGenerated }) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const effectiveOfferSent =
    (offerSent ||
    Boolean(record.offerDocument) ||
    (record.status || "").includes("OFFER DELIVERED") ||
    (record.status || "").includes("CLIENT ACCEPTED") ||
    ["final-profile", "documents", "activated"].includes(record.finalization?.stage)) &&
    record.workflowState !== "APPROVED_PENDING_OFFER" &&
    (record.status || "") !== "APPROVED (PENDING OFFER LETTER)";

  async function generateOfferLetter() {
    const payload = {
      identifier: record.identifier,
      accountName: record.accountName,
      type: "Offer Letter",
      status: "Offer Delivered",
      clientAccepted: false,
      generatedAt: new Date().toISOString(),
    };
    const result = await generateOfferOnServer(record.identifier);
    if (!result.ok) {
      Swal.fire({ icon: "error", title: "Offer generation failed", text: result.error, confirmButtonColor: "#078b4d" });
      return;
    }
    onDocumentGenerated?.(result.offerDocument || payload);
    setPreviewOpen(true);
  }

  let approvedBoxText = "OFFER DELIVERED. KAM WILL COLLECT CUSTOMER SIGNATURE & AGREEMENT.";
  let handoffNoteText = "Record is now available in KAM Task Queue & Record.";

  if (record.workflowState === "PENDING_PROFILE") {
    approvedBoxText = "CLIENT AGREEMENT ACCEPTED. KAM IS CONFIGURING ACCOUNT PROFILE.";
    handoffNoteText = "Waiting for KAM to complete final account profile.";
  } else if (record.workflowState === "ACTIVE") {
    approvedBoxText = "CUSTOMER PROFILE ACTIVATED & DISTRIBUTED.";
    handoffNoteText = "The onboarding process is successfully completed.";
  }

  return (
    <>
      <section className="approved-action-box">
        {!effectiveOfferSent ? (
          <>
            <p>RATE APPROVED BY LM. PREPARE OFFICIAL LETTERHEAD.</p>
            <div>
              <button type="button" onClick={generateOfferLetter}>Generate &amp; Issue<br />Offer Letter <FiArrowRight /></button>
            </div>
          </>
        ) : (
          <>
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
          </>
        )}
      </section>
      {previewOpen && <OfferLetterPreview record={record} onClose={() => setPreviewOpen(false)} />}
    </>
  );
}
