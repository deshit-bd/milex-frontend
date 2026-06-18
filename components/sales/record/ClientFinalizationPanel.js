"use client";

import { useEffect, useState } from "react";
import { FiCheckCircle, FiFileText, FiPrinter, FiUploadCloud, FiXCircle } from "react-icons/fi";
import Swal from "sweetalert2";
import {
  FINAL_PROFILE_INITIAL,
  LEGAL_DOCUMENTS_INITIAL,
} from "./recordData";
import { activateProfileOnServer, saveProfileOnServer, submitCustomerDecision, uploadRecordDocument } from "@/lib/database";
import OfferLetterPreview from "./OfferLetterPreview";
import ActiveSupportingDocuments from "@/components/shared/ActiveSupportingDocuments";

function getDateAfterDays(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function getToday() {
  return new Date().toISOString().slice(0, 10);
}

function withDefaultExpiryDates(documents) {
  const today = getToday();
  return documents.map((document) => ({
    ...document,
    expiryDate: document.expiryDate || today,
  }));
}

export default function ClientFinalizationPanel({ record, onStageChange, onFinalizationChange }) {
  const [stage, setStage] = useState("client-decision");
  const [rejectReason, setRejectReason] = useState("");
  const [profile, setProfile] = useState(FINAL_PROFILE_INITIAL);
  const [documents, setDocuments] = useState(() => withDefaultExpiryDates(LEGAL_DOCUMENTS_INITIAL));
  const [previewOpen, setPreviewOpen] = useState(false);

  function printCleanProfile() {
    const cleanup = () => {
      document.body.classList.remove("printing-account-info");
      window.removeEventListener("afterprint", cleanup);
    };

    document.body.classList.add("printing-account-info");
    window.addEventListener("afterprint", cleanup);
    window.print();
  }

  useEffect(() => {
    const saved = record.finalization;
    const serverDocuments = record.documents || [];
    const signedAgreement = serverDocuments.find((item) => item.documentType === "signed-agreement");
    const calculatedStage =
      record.workflowState === "OFFER_DELIVERED"
        ? "client-decision"
        : saved?.stage || "client-decision";
    setStage(calculatedStage);
    setRejectReason(record.workflowState === "OFFER_DELIVERED" ? "" : saved?.rejectReason || "");
    setProfile({
      ...FINAL_PROFILE_INITIAL,
      ...(saved?.profile || {}),
      signedAgreementFile:
        saved?.profile?.signedAgreementFile || signedAgreement?.originalName || "",
    });
    setDocuments(
      LEGAL_DOCUMENTS_INITIAL.map((item) => ({
        ...item,
        ...serverDocuments
          .filter((serverDocument) => serverDocument.documentType === item.id)
          .map((serverDocument) => ({
            serverId: serverDocument.id,
            fileName: serverDocument.originalName,
            documentNumber: serverDocument.documentNumber || "",
            expiryDate: serverDocument.expiryDate
              ? String(serverDocument.expiryDate).slice(0, 10)
              : "",
          }))[0],
      })).map((document) => ({
        ...document,
        expiryDate: document.expiryDate || getToday(),
      }))
    );
    onStageChange?.(calculatedStage);
  }, [onStageChange, record.documents, record.finalization, record.workflowState]);

  function applyServerRecord(serverRecord) {
    const finalization = serverRecord?.finalization;
    if (!finalization) return;
    setStage(finalization.stage || "client-decision");
    onStageChange?.(finalization.stage || "client-decision");
    onFinalizationChange?.(finalization);
  }

  async function agreeClient() {
    if (!profile.signedAgreementFile) {
      Swal.fire({
        icon: "warning",
        title: "Signed agreement required",
        text: "Upload the signed agreement before moving to account profile setup.",
        confirmButtonColor: "#078b4d",
      });
      return;
    }
    const result = await submitCustomerDecision(record.identifier, true);
    if (!result.ok) {
      Swal.fire({ icon: "error", title: "Unable to continue", text: result.error, confirmButtonColor: "#078b4d" });
      return;
    }
    applyServerRecord(result.record);
    Swal.fire({ icon: "success", title: "Agreement signed", text: "Final account profile can now be completed.", confirmButtonColor: "#078b4d" });
  }

  async function rejectOffer() {
    if (!rejectReason.trim()) {
      Swal.fire({ icon: "warning", title: "Reject reason required", confirmButtonColor: "#078b4d" });
      return;
    }
    const result = await submitCustomerDecision(record.identifier, false, rejectReason);
    if (!result.ok) {
      Swal.fire({ icon: "error", title: "Unable to reject offer", text: result.error, confirmButtonColor: "#078b4d" });
      return;
    }
    applyServerRecord(result.record);
    Swal.fire({ icon: "info", title: "Offer rejected", text: "Revision has been triggered for Sales Coordinator.", confirmButtonColor: "#078b4d" });
  }

  function updateProfile(event) {
    const nextProfile = { ...profile, [event.target.name]: event.target.value };
    setProfile(nextProfile);
  }

  function setAccountMode(accountMode) {
    const nextProfile = {
      ...profile,
      accountMode,
      provisionalReason: accountMode === "Regular Account" ? "" : profile.provisionalReason,
      provisionalExpiryDate: accountMode === "Provisional Account" ? profile.provisionalExpiryDate || getDateAfterDays(30) : "",
    };
    setProfile(nextProfile);
  }

  async function updateSignedAgreement(event) {
    const file = event.target.files[0];
    const fileName = file?.name || "";
    if (!file) return;
    const result = await uploadRecordDocument(record.identifier, file, {
      documentType: "signed-agreement",
    });
    if (!result.ok) {
      Swal.fire({ icon: "error", title: "Upload failed", text: result.error, confirmButtonColor: "#078b4d" });
      return;
    }
    const nextProfile = { ...profile, signedAgreementFile: fileName };
    const nextDocuments = documents.map((document) =>
      document.id === "signed-agreement"
        ? { ...document, fileName, serverId: result.document.id }
        : document
    );
    setProfile(nextProfile);
    setDocuments(nextDocuments);
  }

  async function saveProfile() {
    const result = await saveProfileOnServer(record.identifier, profile);
    if (!result.ok) {
      Swal.fire({ icon: "error", title: "Profile save failed", text: result.error, confirmButtonColor: "#078b4d" });
      return;
    }
    applyServerRecord(result.record);
    Swal.fire({ icon: "success", title: "Draft saved", timer: 900, showConfirmButton: false });
  }

  async function continueToDocuments(event) {
    event.preventDefault();
    if (!event.currentTarget.reportValidity()) return;
    const nextProfile = {
      ...profile,
      provisionalExpiryDate:
        profile.accountMode === "Provisional Account"
          ? profile.provisionalExpiryDate || getDateAfterDays(30)
          : "",
    };
    setProfile(nextProfile);
    const result = await saveProfileOnServer(record.identifier, nextProfile);
    if (!result.ok) {
      Swal.fire({ icon: "error", title: "Profile save failed", text: result.error, confirmButtonColor: "#078b4d" });
      return;
    }
    applyServerRecord(result.record);
  }

  function updateDocument(id, field, value) {
    const nextDocuments = documents.map((document) =>
      document.id === id ? { ...document, [field]: value } : document
    );
    setDocuments(nextDocuments);
  }

  function updateDocumentFile(id, file) {
    setDocuments((current) =>
      current.map((document) =>
        document.id === id
          ? { ...document, file, fileName: file?.name || "" }
          : document
      )
    );
  }

  async function activateProfile() {
    const requiredDocumentIds = ["signed-agreement", "tin", "bin", "trade-license"];
    const missingRequired = documents.filter(
      (document) => requiredDocumentIds.includes(document.id) && !document.fileName
    );
    if (missingRequired.length) {
      Swal.fire({
        icon: "warning",
        title: "Required documents missing",
        text: `Please upload: ${missingRequired.map((document) => document.title).join(", ")}`,
        confirmButtonColor: "#078b4d",
      });
      return;
    }
    for (const document of documents) {
      if (!document.file || document.serverId) continue;
      const uploadResult = await uploadRecordDocument(record.identifier, document.file, {
        documentType: document.id,
        documentNumber: document.documentNumber,
        expiryDate: document.expiryDate,
      });
      if (!uploadResult.ok) {
        Swal.fire({ icon: "error", title: `${document.title} upload failed`, text: uploadResult.error, confirmButtonColor: "#078b4d" });
        return;
      }
    }
    const result = await activateProfileOnServer(record.identifier);
    if (!result.ok) {
      Swal.fire({ icon: "error", title: "Activation failed", text: result.error, confirmButtonColor: "#078b4d" });
      return;
    }
    applyServerRecord(result.record);
    Swal.fire({
      icon: "success",
      title: "Profile activated",
      text: `${record.accountName} is ready for distribution.`,
      confirmButtonColor: "#078b4d",
    });
  }

  if (stage === "client-rejected") {
    return (
      <section className="finalization-card">
        <header><FiXCircle /> <strong>Client Rejected Offer</strong></header>
        <p className="finalization-note">{rejectReason}</p>
      </section>
    );
  }

  if (stage === "activated") {
    return <ActiveSupportingDocuments documents={documents} />;
  }

  if (stage === "documents") {
    return (
      <section className="finalization-card documents-panel">
        <header>
          <span><FiFileText /> <strong>Supporting Documentation</strong></span>
          <button type="button" onClick={printCleanProfile}><FiPrinter /> Print Profile</button>
        </header>
        <p>Dates default to today. Update any legal expiry date if the document expires later. Maximum file size: 10MB.</p>
        <div className="document-grid">
          {documents.map((document) => (
            <article className="document-tile" key={document.id}>
              <FiFileText />
              <strong>{document.title}{document.required && <i> *</i>}</strong>
              <span>{document.fileName || "Pending upload"}</span>
              <input
                aria-label={`${document.title} document number`}
                placeholder="Document number"
                value={document.documentNumber}
                onChange={(event) => updateDocument(document.id, "documentNumber", event.target.value)}
              />
              <input
                aria-label={`${document.title} expiry date`}
                type="date"
                value={document.expiryDate}
                onChange={(event) => updateDocument(document.id, "expiryDate", event.target.value)}
              />
              <label>
                <FiUploadCloud /> Upload File
                <input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={(event) => updateDocumentFile(document.id, event.target.files[0] || null)} />
              </label>
            </article>
          ))}
        </div>
        <button className="activate-profile" type="button" disabled={stage === "activated"} onClick={activateProfile}>
          Activate & Distribute Profile
        </button>
      </section>
    );
  }

  if (stage === "final-profile") {
    const signedAgreementName =
      profile.signedAgreementFile ||
      record.documents?.find((document) => document.documentType === "signed-agreement")?.originalName ||
      "Signed agreement";

    return (
      <form className="finalization-card profile-panel" onSubmit={continueToDocuments}>
        <header><FiCheckCircle /> <strong>Final Account Profile Data</strong></header>
        <div className="agreement-complete-banner">
          <FiCheckCircle />
          <div>
            <strong>Customer Signature &amp; Agreement Completed</strong>
            <p>Signed agreement uploaded: {signedAgreementName}. Status is now PENDING_PROFILE.</p>
          </div>
        </div>
        <p>Status: PENDING_PROFILE. Complete account mode, tax info, final limits, and legal expiry details.</p>
        <fieldset className="account-mode-group">
          <legend>Are all mandatory signed documents available?</legend>
          <div>
            {[
              ["Regular Account", "Yes - Regular Account"],
              ["Provisional Account", "No - Provisional Account"],
            ].map(([accountMode, label]) => (
              <button
                key={accountMode}
                type="button"
                className={profile.accountMode === accountMode ? "active" : ""}
                onClick={() => setAccountMode(accountMode)}
              >
                {label}
              </button>
            ))}
          </div>
        </fieldset>
        {profile.accountMode === "Provisional Account" && (
          <>
            <label className="provisional-reason">
              Reason of Provisional Account Mandatory
              <textarea
                name="provisionalReason"
                placeholder="ex. Managing Director Sign Missing"
                value={profile.provisionalReason}
                onChange={updateProfile}
                required
              />
            </label>
            <div className="provisional-expiry-alert">
              Strict 30-Day Expiry Timer: {profile.provisionalExpiryDate || getDateAfterDays(30)}
            </div>
          </>
        )}
        <div className="profile-grid">
          <label>Name of Managing Partner<input name="managingPartner" value={profile.managingPartner} onChange={updateProfile} required /></label>
          <label>BIN Number<input name="binNumber" value={profile.binNumber} onChange={updateProfile} required /></label>
          <label>TIN Number<input name="tinNumber" value={profile.tinNumber} onChange={updateProfile} required /></label>
          <label>Destinations<input name="destinations" placeholder="Comma separated" value={profile.destinations} onChange={updateProfile} /></label>
          <label>Preferred Carrier<input name="preferredCarrier" placeholder="DHL, UPS" value={profile.preferredCarrier} onChange={updateProfile} /></label>
          <label>Nature of Business<input name="natureOfBusiness" value={profile.natureOfBusiness} onChange={updateProfile} /></label>
          <label>Account Specifics<input name="accountSpecifics" value={profile.accountSpecifics} onChange={updateProfile} /></label>
          <label>Final Amount Limit (BDT)<input name="finalAmountLimit" value={profile.finalAmountLimit} onChange={updateProfile} /></label>
          <label>Final Time Limit (Days)<input name="finalTimeLimit" value={profile.finalTimeLimit} onChange={updateProfile} /></label>
        </div>
        <div className="finalization-actions">
          <button className="outline-action" type="button" onClick={saveProfile}>Save Draft</button>
          <button className="next-action" type="submit">Next</button>
        </div>
      </form>
    );
  }

  return (
    <>
      <section className="finalization-card decision-panel">
        <header><FiCheckCircle /> <strong>Required Action</strong></header>
        <p>1. Action Required: Generate &amp; Print Documents</p>
        <div className="print-actions">
          <button type="button" onClick={() => setPreviewOpen(true)}><FiFileText /> View Offer Letter</button>
          <button type="button" onClick={() => Swal.fire({ icon: "success", title: "Service Level Agreement generated", text: "Print the SLA PDF and collect the customer signature.", confirmButtonColor: "#078b4d" })}><FiPrinter /> Generate SLA PDF</button>
        </div>
        <p>2. Upload Signed Agreement</p>
        <label className="signed-agreement-upload">
          <FiUploadCloud /> {profile.signedAgreementFile || "Upload signed agreement"}
          <input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={updateSignedAgreement} />
        </label>
        <p>3. Agreement Signature Status</p>
        <button className="customer-agreed" type="button" onClick={agreeClient}><FiCheckCircle /> Agreement Signed - Continue</button>
        <label className="reject-reason">
          If no, enter reason & reject
          <input placeholder="e.g. Rate too high" value={rejectReason} onChange={(event) => setRejectReason(event.target.value)} />
        </label>
        <button className="reject-offer" type="button" onClick={rejectOffer}><FiXCircle /> Reject Offer</button>
      </section>
      {previewOpen && <OfferLetterPreview record={record} onClose={() => setPreviewOpen(false)} />}
    </>
  );
}
