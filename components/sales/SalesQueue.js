"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FiClock } from "react-icons/fi";
import Swal from "sweetalert2";
import { fetchDatabase, getRoleQueueRecords } from "@/lib/database";

export default function SalesQueue() {
  const router = useRouter();
  const [item, setItem] = useState(null);

  useEffect(() => {
    async function loadQueue() {
      const db = await fetchDatabase();
      const records = db.apiError ? [] : db.records || [];
      const pendingRecord = getRoleQueueRecords(records, "Sales Coordinator")[0];
      if (pendingRecord) {
        setItem({
          accountName: pendingRecord.accountName,
          customerCode: pendingRecord.identifier,
          revision: pendingRecord.revision,
          queueStatus: pendingRecord.status.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase()),
        });
        return;
      }
      setItem(null);
    }
    loadQueue();
  }, []);

  async function processFile() {
    if (!item) return;
    const updated = { ...item, queueStatus: "Rate Preparation In Progress" };
    setItem(updated);
    Swal.fire({
      icon: "success",
      title: "File processing started",
      text: `${updated.accountName} is now being prepared.`,
      timer: 1200,
      showConfirmButton: false,
    }).then(() => router.push(`/sales/tasks/${updated.customerCode}`));
  }

  return (
    <section className="queue-card sales-queue">
      <header>
        <div><FiClock /><strong>Action Required Queue</strong></div>
        <button type="button" onClick={() => router.push("/sales/customers?view=pipeline")}>View All</button>
      </header>
      {item ? (
        <article className="sales-queue-item">
          <div>
            <h2>{item.accountName}</h2>
            <div className="queue-tags">
              <span>{item.customerCode}</span>
              <strong><i className="status-dot" /> {item.queueStatus}</strong>
            </div>
          </div>
          <button type="button" onClick={processFile}>Process File</button>
        </article>
      ) : (
        <p>No tasks pending for your role</p>
      )}
    </section>
  );
}
