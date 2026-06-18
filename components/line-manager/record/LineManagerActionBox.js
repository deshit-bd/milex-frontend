"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FiCheckCircle, FiDownload, FiXCircle } from "react-icons/fi";
import Swal from "sweetalert2";
import { decideRateOnServer, downloadDocument } from "@/lib/database";

export default function LineManagerActionBox({ record, onDecision }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [approvedRate, setApprovedRate] = useState(record.rateAction?.displayRate || "");
  const rateAction = record.rateAction || {};
  const rateReference = `REF-${rateAction.identifier || record.identifier}`;

  async function downloadRate() {
    const rateSheet = record.documents?.find((document) => document.documentType === "rate-sheet");
    if (rateSheet) {
      await downloadDocument(rateSheet.id, rateSheet.originalName);
      return;
    }
    const file = new Blob([`Rate Reference: ${rateReference}\nRate: ${rateAction.displayRate || "Pending"}`], { type: "text/plain" });
    const url = URL.createObjectURL(file);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${rateReference}.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function decide(status) {
    if (status === "Revision Requested" && !note.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Revision note required",
        text: "Please write what Sales needs to revise.",
        confirmButtonColor: "#078b4d",
      });
      return;
    }

    const decision = {
      identifier: record.identifier,
      status,
      note,
      approvedRate: status === "Approved" ? approvedRate : "",
      decidedAt: new Date().toISOString(),
    };
    const result = await decideRateOnServer(
      record.identifier,
      status === "Approved" ? "Approved" : "Rejected",
      approvedRate,
      note
    );
    if (!result.ok) {
      Swal.fire({ icon: "error", title: "Decision failed", text: result.error, confirmButtonColor: "#078b4d" });
      return;
    }
    onDecision?.(result.record.lineManagerApproval || decision);
    Swal.fire({
      icon: status === "Approved" ? "success" : "info",
      title: status === "Approved" ? "Rate approved" : "Revision requested",
      text: status === "Approved" ? "Sales Coordinator can now prepare the offer letter." : "The file has been returned to Sales Coordinator for rate revision.",
      confirmButtonColor: "#078b4d",
    }).then(() => router.replace("/line-manager/dashboard"));
  }

  return (
    <section className="lm-action-box">
      <h2>Required Action</h2>
      <div className="attached-rate">
        <span>ATTACHED RATE FORM</span>
        <strong>{rateReference}</strong>
        <button type="button" onClick={downloadRate}><FiDownload /> Download Excel to Verify</button>
      </div>
      <label>NOTE<textarea placeholder="Write approval note or revision reason..." value={note} onChange={(event) => setNote(event.target.value)} /></label>
      <div className="lm-decision-actions">
        <button type="button" onClick={() => decide("Approved")}><FiCheckCircle /> Approve</button>
        <button type="button" onClick={() => decide("Revision Requested")}><FiXCircle /> Revision</button>
      </div>
    </section>
  );
}
