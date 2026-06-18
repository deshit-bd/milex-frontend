"use client";

import { useParams } from "next/navigation";
import ReadOnlyAccountPage from "@/components/read-only/ReadOnlyAccountPage";
import RoleGuard from "@/components/shared/RoleGuard";
import { READ_ONLY_ROLES } from "@/lib/auth";

export default function ReadOnlyAccountRoute() {
  const params = useParams();

  return (
    <RoleGuard allowedRoles={READ_ONLY_ROLES}>
      {(session) => <ReadOnlyAccountPage session={session} recordId={params.id} />}
    </RoleGuard>
  );
}
