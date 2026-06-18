"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import LoginForm from "@/components/auth/LoginForm";
import { getRoleRoute, validateSession } from "@/lib/auth";

export default function LoginPage() {
  const router = useRouter();

  useEffect(() => {
    validateSession().then((session) => {
      if (session) router.replace(getRoleRoute(session));
    });
  }, [router]);

  return <LoginForm />;
}
