"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getRoleRoute, validateSession } from "@/lib/auth";

let validatedSession = null;

function canAccess(session, allowedRole, allowedRoles, blockedRole) {
  const roleAllowed =
    !allowedRole && !allowedRoles
      ? true
      : session &&
        (session.role === allowedRole || allowedRoles?.includes(session.role));
  return Boolean(
    session &&
    roleAllowed &&
    (!blockedRole || session.role !== blockedRole)
  );
}

export default function RoleGuard({ allowedRole, allowedRoles, blockedRole, children }) {
  const router = useRouter();
  const [session, setSession] = useState(() =>
    canAccess(validatedSession, allowedRole, allowedRoles, blockedRole) ? validatedSession : null
  );

  useEffect(() => {
    let active = true;

    async function checkAccess() {
      const activeSession = await validateSession();
      if (!active) return;

      if (!canAccess(activeSession, allowedRole, allowedRoles, blockedRole)) {
        validatedSession = activeSession;
        router.replace(getRoleRoute(activeSession));
        return;
      }

      validatedSession = activeSession;
      setSession(activeSession);
    }

    checkAccess();
    return () => {
      active = false;
    };
  }, [allowedRole, allowedRoles, blockedRole, router]);

  return session ? children(session) : <main className="route-loader">Loading...</main>;
}
