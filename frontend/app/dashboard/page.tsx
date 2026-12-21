"use client";

import { useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";

export default function Dashboard() {
  const router = useRouter();

  useEffect(() => {
    async function checkRole() {
      const { data, error } = await supabase.auth.getUser();

      if (error || !data.user) {
        router.replace("/login");
        return;
      }

      const role = data.user.user_metadata?.role;

      if (role === "student") {
        router.replace("/dashboard/student");
      } else if (role === "mentor") {
        router.replace("/dashboard/mentor");
      } else {
        router.replace("/login");
      }
    }

    checkRole();
  }, [router]);

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-100">
      <p className="text-xl font-semibold text-indigo-900">
        Loading Dashboard...
      </p>
    </main>
  );
}