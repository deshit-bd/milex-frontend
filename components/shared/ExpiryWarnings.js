"use client";

import { useEffect, useState } from "react";
import { FiAlertTriangle } from "react-icons/fi";
import { fetchDatabase } from "@/lib/database";

export default function ExpiryWarnings() {
  const [warnings, setWarnings] = useState([]);

  useEffect(() => {
    fetchDatabase().then((db) => {
      const nextWarnings = (db.records || []).flatMap((record) =>
        (record.warnings || []).map((warning) => ({
          ...warning,
          identifier: record.identifier,
          accountName: record.accountName,
        }))
      );
      setWarnings(nextWarnings);
    });
  }, []);

  if (!warnings.length) return null;

  return (
    <section className="expiry-warning-banner">
      <header><FiAlertTriangle /> <strong>Expiry Attention Required</strong></header>
      {warnings.map((warning, index) => (
        <p key={`${warning.identifier}-${warning.type}-${index}`}>
          <strong>{warning.identifier} · {warning.accountName}</strong>: {warning.message}
        </p>
      ))}
    </section>
  );
}
