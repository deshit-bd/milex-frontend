import { FiClock } from "react-icons/fi";

const ACTION_LABELS = {
  RECOMMENDATION_SUBMITTED: "RECOMMENDATION FORM CREATED BY KAM",
  RATE_FORWARDED: "RATE PREPARATION BY SC",
  RATE_APPROVED: "RATE APPROVED BY LM",
  RATE_REJECTED: "REVISION REQUESTED BY LM",
  OFFER_GENERATED: "OFFER LETTER DELIVERED BY SALES COORDINATOR",
  CUSTOMER_REJECTED_RATE: "OFFER REJECTED BY CLIENT",
  CUSTOMER_AGREEMENT_ACCEPTED: "CLIENT AGREEMENT ACCEPTED",
  ACCOUNT_PROFILE_SAVED: "ACCOUNT PROFILE SAVED",
  ACCOUNT_ACTIVATED: "PROFILE ACTIVATED",
  DOCUMENT_UPLOADED: "DOCUMENT UPLOADED",
};

const REJECTION_ACTIONS = new Set(["RATE_REJECTED", "CUSTOMER_REJECTED_RATE"]);

function revisionLabel(count) {
  return count > 0 ? `R${count}` : "New";
}

function assignRevisionLabels(entries) {
  // entries come sorted DESC (newest first) from backend — reverse to process oldest first
  const chronological = [...entries].reverse();
  let revisionCount = 0;
  const labeled = chronological.map((entry) => {
    const tag =
      entry.action === "RECOMMENDATION_SUBMITTED"
        ? null
        : revisionLabel(revisionCount);
    if (REJECTION_ACTIONS.has(entry.action)) {
      revisionCount += 1;
    }
    return {
      ...entry,
      revisionTag: tag,
    };
  });
  // reverse back to DESC (newest first)
  return labeled.reverse();
}

function formatTimestamp(dateString) {
  if (!dateString) return "";
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  }) + ", " + date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function getDescription(entry) {
  const { action, actorName, actorRole, details } = entry;
  if (action === "RECOMMENDATION_SUBMITTED") return "";
  if (action === "RATE_FORWARDED") {
    const ref = details?.rateReference || "";
    return `Forwarded ${ref} to Line Manager | ${actorName || actorRole || "Sales Coordinator"}`;
  }
  if (action === "RATE_APPROVED") {
    const ref = details?.rateReference || details?.approvedRate || "";
    return `Approved ${ref} | ${actorName || actorRole || "Line Manager"}`;
  }
  if (action === "RATE_REJECTED") {
    return `${details?.note || "Rate revision requested"} | ${actorName || actorRole || "Line Manager"}`;
  }
  if (action === "OFFER_GENERATED") {
    return `Offer letter delivered to the client | ${actorName || actorRole || "Sales Coordinator"}`;
  }
  if (action === "CUSTOMER_REJECTED_RATE") {
    return `${details?.reason || "Client rejected the offer"} | ${actorName || actorRole || "KAM"}`;
  }
  if (action === "CUSTOMER_AGREEMENT_ACCEPTED") {
    return `Agreement accepted | ${actorName || actorRole || "Client"}`;
  }
  if (action === "DOCUMENT_UPLOADED") {
    const docName = details?.originalName || details?.documentType || "Document";
    return `${details?.documentType || "Document"} uploaded: ${docName} | ${actorName || actorRole || "User"}`;
  }
  if (action === "ACCOUNT_PROFILE_SAVED") {
    return `${details?.accountMode || "Profile"} configured | ${actorName || actorRole || "User"}`;
  }
  if (action === "ACCOUNT_ACTIVATED") {
    return "Customer profile distributed";
  }
  return `${actorName || actorRole || "System"}`;
}

function getRunningProcess(latestAction) {
  if (!latestAction) return null;

  switch (latestAction) {
    case "RECOMMENDATION_SUBMITTED":
      return {
        label: "PENDING RATE PREPARATION",
        description: "Waiting for Pricing Team",
      };
    case "RATE_FORWARDED":
      return {
        label: "PENDING LM APPROVAL",
        description: "Waiting for Line Manager approval",
      };
    case "RATE_APPROVED":
      return {
        label: "PENDING OFFER LETTER",
        description: "Waiting for SC Offer letter",
      };
    case "RATE_REJECTED":
      return {
        label: "REVISION REQUESTED BY LM",
        description: "Sales Coordinator must revise and forward rate again",
      };
    case "CUSTOMER_REJECTED_RATE":
      return {
        label: "OFFER REJECTED (REVISION REQUIRED)",
        description: "Client rejected the offer. Sales Coordinator is revising the rates.",
      };
    case "OFFER_GENERATED":
      return {
        label: "OFFER DELIVERED",
        description: "Waiting for client agreement",
      };
    case "CUSTOMER_AGREEMENT_ACCEPTED":
      return {
        label: "PENDING_PROFILE",
        description: "Waiting for account profile setup",
      };
    case "DOCUMENT_UPLOADED":
    case "ACCOUNT_PROFILE_SAVED":
      return {
        label: "CLIENT FINAL DATA UPDATE",
        description: "Waiting for legal documents",
      };
    case "ACCOUNT_ACTIVATED":
      return {
        label: "PROFILE ACTIVATED",
        description: "Customer profile distributed",
      };
    default:
      return null;
  }
}

export default function ProcessAuditTrail({ auditTrail = [] }) {
  if (!auditTrail || auditTrail.length === 0) {
    return (
      <section className="audit-card">
        <h2><FiClock /> Process Audit Trail</h2>
        <div className="audit-item active">
          <i />
          <strong>NO ACTIVITY YET</strong>
          <p>Audit trail will appear here as the workflow progresses</p>
        </div>
      </section>
    );
  }

  const labeled = assignRevisionLabels(auditTrail);
  const runningProcess = getRunningProcess(labeled[0]?.action);

  return (
    <section className="audit-card">
      <h2><FiClock /> Process Audit Trail</h2>
      {runningProcess && (
        <div className="audit-item active">
          <i />
          <strong>{runningProcess.label}</strong>
          <p>{runningProcess.description}</p>
        </div>
      )}
      {labeled.map((entry, index) => {
        const baseLabel = ACTION_LABELS[entry.action] || entry.action?.replace(/_/g, " ") || "UNKNOWN";
        const label = entry.revisionTag ? `${entry.revisionTag} - ${baseLabel}` : baseLabel;
        const description = getDescription(entry);
        const timestamp = formatTimestamp(entry.createdAt);
        const isLatest = !runningProcess && index === 0;

        return (
          <div key={entry.id || index} className={`audit-item${isLatest ? " active" : ""}`}>
            <i />
            <strong>{label}</strong>
            {(description || timestamp) && (
              <p>
                {description}
                {timestamp && <><br />{timestamp}</>}
              </p>
            )}
          </div>
        );
      })}
    </section>
  );
}
