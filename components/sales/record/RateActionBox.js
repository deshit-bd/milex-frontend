"use client";

import { useEffect, useState } from "react";
import { FiAlertCircle, FiArrowRight, FiDownload, FiPaperclip } from "react-icons/fi";
import Swal from "sweetalert2";
import { calculateRateOnServer, runDatabaseAction, uploadRecordDocument } from "@/lib/database";

export default function RateActionBox({ record, existingRateAction = null, initialRevisionNote = "", isClientRejection = false, onForward }) {
  const [rate, setRate] = useState("");
  const [fileName, setFileName] = useState("");
  const [rateFile, setRateFile] = useState(null);
  const [revisionNote, setRevisionNote] = useState("");
  const [computing, setComputing] = useState(false);

  useEffect(() => {
    if (existingRateAction?.identifier === record.identifier) {
      setRate(existingRateAction.displayRate || "");
      setFileName(existingRateAction.attachment || "");
    }
    setRevisionNote(initialRevisionNote);
  }, [existingRateAction, initialRevisionNote, record.identifier]);

  async function generateRate() {
    setComputing(true);
    const result = await calculateRateOnServer(record.identifier);
    setComputing(false);
    if (!result.ok) {
      Swal.fire({ icon: "error", title: "Rate calculation failed", text: result.error, confirmButtonColor: "#078b4d" });
      return;
    }
    setRate(result.rate.displayRate);
  }

  function downloadRateCsv() {
    const recommendation = record.recommendation || {};
    const routes = [
      { country: recommendation.destinationCountry || "Primary Destination", rateFor: recommendation.rateFor || "Import & Export" },
      ...(recommendation.additionalRoutes || []),
    ].filter((route) => route.country || route.rateFor);
    const rows = [
      ["Rate Reference", `REF-${record.identifier}`],
      ["Account", record.accountName],
      ["Shipment Type", [
        recommendation.shipmentDocument ? "Document" : "",
        recommendation.shipmentNonDocument ? "Non-Document" : "",
        recommendation.shipmentOthers ? `Others: ${recommendation.shipmentOtherText || ""}` : "",
      ].filter(Boolean).join(" | ")],
      ["Generated Rate", rate || "$5.00/Kg + $25"],
      [],
      ["Country", "Rate For"],
      ...routes.map((route) => [route.country || "", route.rateFor || ""]),
    ];
    const csv = rows.map((row) => row.map((cell = "") => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
    const file = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(file);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `REF-${record.identifier}-rate.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function forward() {
    if (!rate) {
      Swal.fire({ icon: "warning", title: "Generate a rate first", confirmButtonColor: "#078b4d" });
      return;
    }
    const payload = {
      identifier: record.identifier,
      accountName: record.accountName,
      attachment: fileName,
      rateReference: `REF-${record.identifier}-R${record.revisionCount || 0}`,
    };
    if (rateFile) {
      const uploadResult = await uploadRecordDocument(record.identifier, rateFile, {
        documentType: "rate-sheet",
      });
      if (!uploadResult.ok) {
        Swal.fire({ icon: "error", title: "Rate sheet upload failed", text: uploadResult.error, confirmButtonColor: "#078b4d" });
        return;
      }
    }
    const result = await runDatabaseAction("forwardRate", {
      identifier: record.identifier,
      displayRate: rate,
      ...payload,
    });
    if (!result.ok) {
      Swal.fire({
        icon: "error",
        title: "Forward failed",
        text: result.error || "The rate could not be saved to the database.",
        confirmButtonColor: "#078b4d",
      });
      return;
    }
    onForward?.(payload);
    Swal.fire({ icon: "success", title: "Forwarded to Line Manager", timer: 1200, showConfirmButton: false });
  }

  return (
    <section className="rate-action-box">
      {revisionNote && (
        <div className="revision-note-alert">
          <FiAlertCircle />
          <div>
            <span>{isClientRejection ? "CLIENT REJECTED OFFER" : "LINE MANAGER REVISION REQUEST"}</span>
            <p>{revisionNote}</p>
          </div>
        </div>
      )}
      <label>RATE REFERENCE NUMBER<input value={`REF-${record.identifier}`} readOnly /></label>
      <label>SYSTEM COMPUTED RATE MATRIX
        <div className="rate-input">
          <input placeholder="Enter or auto-compute rate" value={rate} onChange={(event) => setRate(event.target.value)} />
          <button type="button" onClick={generateRate} disabled={computing}>
            {computing ? "Computing..." : "Auto-Compute Rate"}
          </button>
        </div>
      </label>
      <label>SUPPORTING DOCUMENTS
        <span className="attachment-input"><FiPaperclip /> {fileName || "Attach Excel Calculations"}<input type="file" accept=".xls,.xlsx,.csv" onChange={(event) => {
          const file = event.target.files[0] || null;
          setRateFile(file);
          setFileName(file?.name || "");
        }} /></span>
      </label>
      <button className="download-rate-csv" type="button" onClick={downloadRateCsv}><FiDownload /> Download CSV Rate Sheet</button>
      <button className="forward-action" type="button" onClick={forward}>Forward to Line Manager <FiArrowRight /></button>
    </section>
  );
}
