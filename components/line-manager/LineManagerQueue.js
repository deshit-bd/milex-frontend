"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FiClock } from "react-icons/fi";
import { fetchDatabase, getRoleQueueRecords } from "@/lib/database";

export default function LineManagerQueue() {
  const router = useRouter();
  const [item, setItem] = useState(null);

  useEffect(() => {
    async function loadQueue() {
      const db = await fetchDatabase();
      const records = db.apiError ? [] : db.records || [];
      const pendingRecord = getRoleQueueRecords(records, "Line Manager")[0];
      if (pendingRecord) {
        setItem({
          identifier: pendingRecord.identifier,
          accountName: pendingRecord.accountName,
          queueStatus: "Pending Rate Approval",
        });
        return;
      }
      setItem(null);
    }
    loadQueue();
  }, []);

  function processFile() {
    if (!item) return;
    router.push(`/line-manager/tasks/${item.identifier}`);
  }

  return (
    <section className="queue-card sales-queue">
      <header>
        <div><FiClock /><strong>Action Required Queue</strong></div>
        <button type="button" onClick={() => router.push("/line-manager/customers?view=pipeline")}>View All</button>
      </header>
      {item ? (
        <article className="sales-queue-item">
          <div>
            <h2>{item.accountName}</h2>
            <div className="queue-tags">
              <span>{item.identifier}</span>
              <strong className="lm-status"><i className="status-dot" /> {item.queueStatus}</strong>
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
