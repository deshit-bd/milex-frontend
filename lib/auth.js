const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const AUTH_URL = `${API_BASE_URL.replace(/\/$/, "")}/api/auth`;

export const STORAGE_KEY = "milex.session";
export const DEMO_PASSWORD = "123456";

export const DEMO_USERS = [
  { role: "KAM", email: "kam@milex.com" },
  { role: "Sales Coordinator", email: "sales@milex.com" },
  { role: "Line Manager", email: "manager@milex.com" },
  { role: "Operations Dept - OPS", email: "ops@milex.com" },
  { role: "Credit Dept - CREDIT", email: "credit@milex.com" },
  { role: "Accounts Dept - ACCOUNTS", email: "accounts@milex.com" },
];

export const READ_ONLY_ROLES = ["OPS", "CREDIT", "ACCOUNTS"];

export function isReadOnlyRole(role) {
  return READ_ONLY_ROLES.includes(role);
}

export function getRoleRoute(session) {
  if (!session) return "/login";
  if (session.role === "KAM") return "/kam/dashboard";
  if (session.role === "Sales Coordinator") return "/sales/dashboard";
  if (session.role === "Line Manager") return "/line-manager/dashboard";
  if (isReadOnlyRole(session.role)) return "/viewer/customers?view=pipeline";
  return "/pending";
}

export function getCurrentSession() {
  if (typeof window === "undefined") return null;
  const storedSession = localStorage.getItem(STORAGE_KEY);
  if (!storedSession) return null;

  try {
    return JSON.parse(storedSession);
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

export function getAuthToken() {
  return getCurrentSession()?.token || "";
}

export async function authenticate(credentials) {
  const response = await fetch(`${AUTH_URL}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: credentials.email.trim().toLowerCase(),
      password: credentials.password,
    }),
  });
  const result = await response.json();
  if (!response.ok || !result.ok) return null;

  const session = { ...result.user, token: result.token };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  return session;
}

export async function validateSession() {
  const session = getCurrentSession();
  if (!session?.token) return null;

  try {
    const response = await fetch(`${AUTH_URL}/me`, {
      cache: "no-store",
      headers: { Authorization: `Bearer ${session.token}` },
    });
    const result = await response.json();
    if (!response.ok || !result.ok) throw new Error("Invalid session");
    const nextSession = { ...result.user, token: session.token };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSession));
    return nextSession;
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

export function logout() {
  localStorage.removeItem(STORAGE_KEY);
  window.location.replace("/login");
}
