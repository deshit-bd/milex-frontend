"use client";

import CustomersPage from "@/components/customers/CustomersPage";
import RoleGuard from "@/components/shared/RoleGuard";
import { READ_ONLY_ROLES } from "@/lib/auth";

export default function ReadOnlyCustomersRoute() {
  return (
    <RoleGuard allowedRoles={READ_ONLY_ROLES}>
      {(session) => <CustomersPage session={session} />}
    </RoleGuard>
  );
}
