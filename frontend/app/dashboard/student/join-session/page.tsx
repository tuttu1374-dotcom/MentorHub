"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

function JoinSessionContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const sessionToken = searchParams.get("session");

  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("Verifying session...");

  useEffect(() => {
    let cancelled = false;

    async function joinSession() {
      try {
        if (!sessionToken) {
          throw new Error("Session token is missing.");
        }

        const {
          data: { session: authSession },
        } = await supabase.auth.getSession();

        if (!authSession) {
          router.replace("/login");
          return;
        }

        const response = await fetch(
               "https://mentorhub-x4dj.onrender.com/api/sessions/join",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${authSession.access_token}`,
            },
            body: JSON.stringify({
              session_token: sessionToken,
            }),
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.error || "Unable to join session."
          );
        }

        if (result.session.status !== "active") {
          throw new Error(
            "Your mentor has not started this session yet."
          );
        }

        if (cancelled) return;

        setMessage("Session verified! Opening session room...");

        router.replace(
          `/live-session?session=${encodeURIComponent(sessionToken)}`
        );

      } catch (error: any) {
        if (!cancelled) {
          setMessage(
            error.message || "Unable to join session."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    joinSession();

    return () => {
      cancelled = true;
    };
  }, [sessionToken, router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-100 p-6">
      <div className="w-full max-w-lg rounded-xl bg-white p-8 text-center shadow-lg">

        <div className="mb-5 text-4xl">
          {loading ? "⏳" : "📚"}
        </div>

        <h1 className="mb-4 text-2xl font-bold text-purple-950">
          Join Session
        </h1>

        <p className="text-gray-800">
          {message}
        </p>

        {loading && (
          <div className="mt-5 h-2 overflow-hidden rounded-full bg-purple-100">
            <div className="h-full w-1/2 animate-pulse rounded-full bg-purple-700" />
          </div>
        )}

        {!loading && (
          <button
            onClick={() => router.push("/dashboard/student")}
            className="mt-6 rounded-lg bg-purple-800 px-6 py-3 font-semibold text-white"
          >
            Back to Dashboard
          </button>
        )}

      </div>
    </div>
  );
}

export default function JoinSessionPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-gray-900">
          Loading Join Session...
        </div>
      }
    >
      <JoinSessionContent />
    </Suspense>
  );
}