"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FiClock } from "react-icons/fi";
import { fetchDatabase, getRoleQueueRecords } from "@/lib/database";

export default function ActionQueue() {
  const router = useRouter();
  const [records, setRecords] = useState([]);

  useEffect(() => {
    fetchDatabase().then((db) => {
      setRecords(getRoleQueueRecords(db.records || [], "KAM"));
    });
  }, []);

  return (
    <section className="queue-card">
      <header>
        <div><FiClock /><strong>Action Required Queue</strong></div>
        <button type="button" onClick={() => router.push("/kam/customers?view=pipeline")}>View All</button>
      </header>
      {records.length ? (
        <div className="sales-queue-item">
          <div>
            <h2>{records[0].accountName}</h2>
            <div className="queue-tags">
              <span>{records[0].identifier}</span>
              <strong><i className="status-dot" /> {records[0].status}</strong>
            </div>
          </div>
          <button type="button" onClick={() => router.push(`/kam/tasks/${records[0].identifier}`)}>Process File</button>
        </div>
      ) : (
        <p>No tasks pending for your role</p>
      )}
    </section>
  );
}
