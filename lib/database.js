import { getAuthToken, logout } from "./auth";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const API_URL = `${API_BASE_URL.replace(/\/$/, "")}/api/database`;

const INITIAL_DB = {
  records: [],
  customers: [],
  workflow: {},
  nextCustomerNumber: 1,
};

let cachedDb = INITIAL_DB;

function setCachedDatabase(nextDb = INITIAL_DB) {
  cachedDb = {
    records: nextDb.records || [],
    customers: nextDb.customers || [],
    workflow: nextDb.workflow || {},
    nextCustomerNumber: nextDb.nextCustomerNumber || 1,
  };
  return cachedDb;
}

function normalizeIdentifier(identifier) {
  return identifier ? String(identifier).replace(/^MLX-/, "MLX") : "";
}

async function parseResponse(response) {
  const result = await response.json();
  if (response.status === 401 && typeof window !== "undefined") {
    logout();
    throw new Error("Your session has expired.");
  }
  if (!response.ok || !result.ok) throw new Error(result.error || "Database request failed");
  return result;
}

async function requestDatabase(options = {}) {
  const token = getAuthToken();
  const response = await fetch(API_URL, {
    cache: "no-store",
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  });
  return parseResponse(response);
}

export function ensureDatabase() {
  return cachedDb;
}

export function readDatabase() {
  return cachedDb;
}

export function writeDatabase(nextDb) {
  return setCachedDatabase(nextDb);
}

export function readRecords() {
  return cachedDb.records || [];
}

export function readCustomers() {
  return cachedDb.customers || [];
}

function cacheRecord(record) {
  if (!record) return null;
  const records = cachedDb.records || [];
  const existingIndex = records.findIndex((item) => item.identifier === record.identifier);
  const nextRecords =
    existingIndex >= 0
      ? records.map((item, index) => (index === existingIndex ? record : item))
      : [...records, record];
  setCachedDatabase({ ...cachedDb, records: nextRecords });
  return record;
}

function cacheCustomer(customer) {
  if (!customer) return null;
  const customers = cachedDb.customers || [];
  const existingIndex = customers.findIndex((item) => item.customerId === customer.customerId);
  const nextCustomers =
    existingIndex >= 0
      ? customers.map((item, index) => (index === existingIndex ? customer : item))
      : [...customers, customer];
  setCachedDatabase({ ...cachedDb, customers: nextCustomers });
  return customer;
}

const ROLE_QUEUE_STATES = {
  KAM: ["OFFER_DELIVERED", "PENDING_PROFILE"],
  "Sales Coordinator": ["PENDING_RATE", "APPROVED_PENDING_OFFER"],
  "Line Manager": ["PENDING_APPROVAL"],
};

const ROLE_QUEUE_STATUSES = {
  KAM: [
    "OFFER DELIVERED (PENDING AGREEMENT)",
    "CLIENT ACCEPTED OFFER (PENDING AGREEMENT)",
    "PENDING_PROFILE",
    "CLIENT FINAL DATA UPDATE",
  ],
  "Sales Coordinator": [
    "PENDING RATE PREPARATION",
    "REVISION REQUESTED BY LM",
    "APPROVED (PENDING OFFER LETTER)",
  ],
  "Line Manager": ["PENDING LM APPROVAL", "PENDING RATE APPROVAL"],
};

export function getActiveAccounts(customers = readCustomers()) {
  return customers;
}

export function getPipelineAccounts(records = readRecords()) {
  return records.filter((record) => record.workflowState !== "ACTIVE");
}

export function getRoleQueueRecords(records = readRecords(), role = "") {
  const states = ROLE_QUEUE_STATES[role] || [];
  const statuses = ROLE_QUEUE_STATUSES[role] || [];
  return records.filter((record) =>
    record.workflowState ? states.includes(record.workflowState) : statuses.includes(record.status)
  );
}

export function getDashboardStats(records = readRecords(), customers = readCustomers(), role = "") {
  const activeAccounts = getActiveAccounts(customers).length;
  const pipelineAccounts = getPipelineAccounts(records).length;
  const yourQueue = getRoleQueueRecords(records, role).length;
  const totalAccounts = activeAccounts + pipelineAccounts;
  const conversionRate = totalAccounts ? Math.round((activeAccounts / totalAccounts) * 100) : 0;

  return { activeAccounts, pipelineAccounts, yourQueue, conversionRate };
}

export function resetDemoData() {
  return setCachedDatabase(INITIAL_DB);
}

export function generateCustomerCode() {
  return "";
}

export async function fetchDatabase() {
  try {
    const result = await requestDatabase();
    return setCachedDatabase(result.db);
  } catch (error) {
    return { ...cachedDb, apiError: error.message };
  }
}

export async function runDatabaseAction(type, payload = {}) {
  try {
    const result = await requestDatabase({
      method: "POST",
      body: JSON.stringify({ type, payload }),
    });
    if (result.db) setCachedDatabase(result.db);
    if (result.record) cacheRecord(result.record);
    if (result.customer) cacheCustomer(result.customer);
    return result;
  } catch (error) {
    return { ok: false, error: error.message, db: cachedDb };
  }
}

export async function generateCustomerCodeFromServer() {
  const result = await runDatabaseAction("generateCustomerCode");
  return result.identifier || "";
}

export async function calculateRateOnServer(identifier) {
  return runDatabaseAction("calculateRate", { identifier: normalizeIdentifier(identifier) });
}

export async function decideRateOnServer(identifier, decision, approvedRate, note) {
  return runDatabaseAction("decideRate", {
    identifier: normalizeIdentifier(identifier),
    decision,
    approvedRate,
    note,
  });
}

export async function generateOfferOnServer(identifier) {
  return runDatabaseAction("generateOffer", { identifier: normalizeIdentifier(identifier) });
}

export async function submitCustomerDecision(identifier, accepted, reason = "") {
  return runDatabaseAction("customerDecision", {
    identifier: normalizeIdentifier(identifier),
    accepted,
    reason,
  });
}

export async function saveProfileOnServer(identifier, profile) {
  return runDatabaseAction("saveProfile", {
    identifier: normalizeIdentifier(identifier),
    profile,
  });
}

export async function activateProfileOnServer(identifier) {
  return runDatabaseAction("activateProfile", {
    identifier: normalizeIdentifier(identifier),
  });
}

export async function uploadRecordDocument(identifier, file, metadata = {}) {
  const token = getAuthToken();
  const body = new FormData();
  body.append("file", file);
  body.append("documentType", metadata.documentType || "");
  if (metadata.documentNumber) body.append("documentNumber", metadata.documentNumber);
  if (metadata.expiryDate) body.append("expiryDate", metadata.expiryDate);

  try {
    const response = await fetch(
      `${API_BASE_URL.replace(/\/$/, "")}/api/records/${normalizeIdentifier(identifier)}/documents`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body,
      }
    );
    return await parseResponse(response);
  } catch (error) {
    return { ok: false, error: error.message };
  }
}

export async function downloadDocument(documentId, fileName = "document") {
  const response = await fetch(
    `${API_BASE_URL.replace(/\/$/, "")}/api/documents/${documentId}/download`,
    { headers: { Authorization: `Bearer ${getAuthToken()}` } }
  );
  if (!response.ok) throw new Error("Document download failed.");
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

export async function viewDocument(documentId) {
  const previewWindow = window.open("", "_blank");

  try {
    const response = await fetch(
      `${API_BASE_URL.replace(/\/$/, "")}/api/documents/${documentId}/download`,
      { headers: { Authorization: `Bearer ${getAuthToken()}` } }
    );
    if (!response.ok) throw new Error("Document preview failed.");

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    if (previewWindow) {
      previewWindow.location.href = url;
    } else {
      window.open(url, "_blank");
    }
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    return { ok: true };
  } catch (error) {
    previewWindow?.close();
    return { ok: false, error: error.message };
  }
}
