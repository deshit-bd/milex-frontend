"use client";

import { useEffect, useState } from "react";
import { FiCalendar, FiUser } from "react-icons/fi";

const CODE39_MAP = {
  "0": "000110100",
  "1": "100100001",
  "2": "001100001",
  "3": "101100000",
  "4": "000110001",
  "5": "100110000",
  "6": "001110000",
  "7": "000100101",
  "8": "100100100",
  "9": "001100100",
  "A": "100001001",
  "B": "001001001",
  "C": "101001000",
  "D": "000011001",
  "E": "100011000",
  "F": "001011000",
  "G": "000001101",
  "H": "100001100",
  "I": "001001100",
  "J": "000011100",
  "K": "100000011",
  "L": "001000011",
  "M": "101000010",
  "N": "000010011",
  "O": "100010010",
  "P": "001010010",
  "Q": "000000111",
  "R": "100000110",
  "S": "001000110",
  "T": "000010110",
  "U": "110000001",
  "V": "011000001",
  "W": "111000000",
  "X": "010010001",
  "Y": "110010000",
  "Z": "011010000",
  "-": "010000101",
  ".": "110000100",
  " ": "011000100",
  "*": "010010100",
  "$": "010101000",
  "/": "010100010",
  "+": "010001010",
  "%": "000101010",
};

function Barcode({ code }) {
  if (!code) {
    return (
      <div style={{ color: "#888", fontSize: "12px", fontFamily: "sans-serif" }}>
        Generating...
      </div>
    );
  }

  const text = `*${code.toUpperCase()}*`;
  const rects = [];
  let currentX = 0;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const pattern = CODE39_MAP[char] || CODE39_MAP[" "];
    for (let j = 0; j < 9; j++) {
      const isBar = j % 2 === 0;
      const isWide = pattern[j] === "1";
      const width = isWide ? 3 : 1;
      if (isBar) {
        rects.push({ x: currentX, width });
      }
      currentX += width;
    }
    currentX += 1; // inter-character gap
  }

  const totalWidth = currentX - 1;

  return (
    <svg
      viewBox={`0 0 ${totalWidth} 42`}
      style={{ width: "100%", height: "100%" }}
      preserveAspectRatio="none"
      aria-label={`Barcode for ${code}`}
    >
      <rect x="0" y="0" width={totalWidth} height="42" fill="#ffffff" />
      {rects.map((rect, idx) => (
        <rect
          key={idx}
          x={rect.x}
          y="0"
          width={rect.width}
          height="42"
          fill="#202020"
        />
      ))}
    </svg>
  );
}

export default function RegistryCard({ customerCode }) {
  const [createdDate, setCreatedDate] = useState("");

  useEffect(() => {
    setCreatedDate(
      new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }).format(new Date())
    );
  }, []);

  return (
    <aside className="registry-card">
      <div className="registry-title">
        <h2>System Registry</h2>
        <span>Status: Draft</span>
      </div>
      <p>CUSTOMER CODE</p>
      <strong>{customerCode || "Generating..."}</strong>
      <div className="registry-divider" />
      <p>SCANNABLE IDENTITY</p>
      <div className="barcode" aria-label={customerCode ? `Barcode ${customerCode}` : "Pending barcode"}>
        <Barcode code={customerCode} />
      </div>
      <div className="registry-divider" />
      <p>CREATED BY</p>
      <div className="registry-meta"><FiUser /> <span>KAM User</span></div>
      <p>CREATED DATE</p>
      <div className="registry-meta"><FiCalendar /> <span>{createdDate}</span></div>
    </aside>
  );
}
