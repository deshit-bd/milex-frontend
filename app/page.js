"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getRoleRoute, validateSession } from "@/lib/auth";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    validateSession().then((session) => router.replace(getRoleRoute(session)));
  }, [router]);

  return <main className="route-loader">Loading...</main>;
}
