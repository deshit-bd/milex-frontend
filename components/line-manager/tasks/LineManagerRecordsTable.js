"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { fetchDatabase, getRoleQueueRecords } from "@/lib/database";

export default function LineManagerRecordsTable() {
  const router = useRouter();
  const [records, setRecords] = useState([]);

  useEffect(() => {
    fetchDatabase().then((db) => {
      setRecords(getRoleQueueRecords(db.records || [], "Line Manager"));
    });
  }, []);

  function openRecord(record) {
    router.push(`/line-manager/tasks/${record.identifier}`);
  }

  return (
    <div className="records-table-wrap">
      <table className="records-table">
        <thead>
          <tr><th>Identifier</th><th>Account Name</th><th>Current Status</th><th>Revision</th><th>Action</th></tr>
        </thead>
        <tbody>
          {records.length ? (
            records.map((record) => (
              <tr key={record.identifier}>
                <td>{record.identifier}</td>
                <td>{record.accountName}</td>
                <td><span className={`record-status ${record.tone}`}>{record.status}</span></td>
                <td>{record.revision}</td>
                <td><button type="button" onClick={() => openRecord(record)}>Open Record &gt;</button></td>
              </tr>
            ))
          ) : (
            <tr>
              <td className="empty-table-cell" colSpan="5">No records yet</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
