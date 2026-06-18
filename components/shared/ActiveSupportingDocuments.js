"use client";

import { FiEye, FiFileText, FiPrinter } from "react-icons/fi";
import Swal from "sweetalert2";
import { viewDocument } from "@/lib/database";
import { LEGAL_DOCUMENTS_INITIAL } from "@/components/sales/record/recordData";

function normalizeDocuments(serverDocuments = []) {
  return LEGAL_DOCUMENTS_INITIAL.map((definition) => {
    const uploaded = serverDocuments.find(
      (document) => document.documentType === definition.id
    );
    return {
      ...definition,
      serverId: uploaded?.id,
      fileName: uploaded?.originalName || "",
      documentNumber: uploaded?.documentNumber || "",
      expiryDate: uploaded?.expiryDate
        ? String(uploaded.expiryDate).slice(0, 10)
        : "",
    };
  });
}

export default function ActiveSupportingDocuments({ documents = [] }) {
  const normalizedDocuments =
    documents.some((document) => "documentType" in document)
      ? normalizeDocuments(documents)
      : documents;

  function printCleanProfile() {
    const cleanup = () => {
      document.body.classList.remove("printing-account-info");
      window.removeEventListener("afterprint", cleanup);
    };
    document.body.classList.add("printing-account-info");
    window.addEventListener("afterprint", cleanup);
    window.print();
  }

  async function openDocument(document) {
    if (!document.serverId) return;
    const result = await viewDocument(document.serverId);
    if (!result.ok) {
      Swal.fire({
        icon: "error",
        title: "Unable to open document",
        text: result.error,
        confirmButtonColor: "#078b4d",
      });
    }
  }

  return (
    <section className="finalization-card documents-panel active-supporting-documents">
      <header>
        <span><FiFileText /> <strong>Supporting Documentation</strong></span>
        <button type="button" onClick={printCleanProfile}><FiPrinter /> Print Profile</button>
      </header>
      <p>Uploaded account documents. Select View Document to open a file.</p>
      <div className="document-grid">
        {normalizedDocuments.map((document) => (
          <article className="document-tile document-tile-active" key={document.id}>
            <FiFileText />
            <strong>{document.title}{document.required && <i> *</i>}</strong>
            <span>{document.fileName || "Document unavailable"}</span>
            <div className="document-meta">
              <small>Document Number</small>
              <b>{document.documentNumber || "Not provided"}</b>
            </div>
            <div className="document-meta">
              <small>Expiry Date</small>
              <b>{document.expiryDate || "Not provided"}</b>
            </div>
            <button
              className="view-document-button"
              type="button"
              disabled={!document.serverId}
              onClick={() => openDocument(document)}
            >
              <FiEye /> {document.serverId ? "View Document" : "Document unavailable"}
            </button>
          </article>
        ))}
      </div>
      <div className="profile-activated-banner">Profile Activated</div>
    </section>
  );
}
