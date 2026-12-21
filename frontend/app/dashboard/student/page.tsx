"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function StudentDashboard() {
  const router = useRouter();

  const [name, setName] = useState("Student");
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", user.id)
        .maybeSingle();

      setName(
        profile?.full_name ||
        user.user_metadata?.full_name ||
        "Student"
      );

      const { data, error: sessionError } = await supabase
        .from("sessions")
        .select("*")
        .eq("student_id", user.id)
        .order("start_time", { ascending: false });

      if (sessionError) throw sessionError;

      setSessions(data || []);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Unable to load sessions.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function logout() {
    await supabase.auth.signOut();
    router.replace("/login");
  }

  function joinSession(session: any) {
    if (!session.session_token) {
      alert("Session link is not available.");
      return;
    }

    router.push(
      `/dashboard/student/join-session?session=${encodeURIComponent(
        session.session_token
      )}`
    );
  }

  function openSession(session: any) {
    if (!session.session_token) {
      alert("Session token is missing.");
      return;
    }

    router.push(
      `/live-session?session=${encodeURIComponent(
        session.session_token
      )}`
    );
  }

  const completed = sessions.filter(
    (s) => s.status === "completed"
  );

  const upcoming = sessions.filter(
    (s) =>
      s.status === "scheduled" ||
      s.status === "accepted"
  );

  const active = sessions.filter(
    (s) => s.status === "active"
  );

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <p className="font-semibold text-purple-950">
          Loading dashboard...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 md:flex">


      <aside className="bg-purple-950 p-6 text-white md:w-64">
        <h1 className="mb-10 text-2xl font-bold">
          MentorHub
        </h1>

        <nav className="space-y-5">
          <p className="rounded-lg bg-purple-700 p-3">
            Dashboard
          </p>

          <button
            onClick={() =>
              router.push("/dashboard/student/mentors")
            }
            className="w-full rounded-lg p-3 text-left hover:bg-purple-700"
          >
            Find Mentors
          </button>

          <button
            onClick={() =>
              document
                .getElementById("my-sessions")
                ?.scrollIntoView({ behavior: "smooth" })
            }
            className="w-full rounded-lg p-3 text-left hover:bg-purple-700"
          >
            My Sessions
          </button>

          <button
            onClick={() =>
              router.push("/dashboard/student/message")
            }
            className="w-full rounded-lg p-3 text-left hover:bg-purple-700"
          >
            Messages
          </button>
                <button
            onClick={() => router.push("/code-editor")}
             className="w-full rounded-lg p-3 text-left hover:bg-purple-700">
                       Code Editor
               </button>

          <button
            onClick={() => router.push("/profile")}
            className="w-full rounded-lg p-3 text-left hover:bg-purple-700"
          >
            Profile
          </button>
        </nav>

        <button
          onClick={logout}
          className="mt-12 w-full rounded-lg border border-purple-400 p-3"
        >
          Logout
        </button>
      </aside>

      

      <main className="min-w-0 flex-1 p-6 md:p-10">

        <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-3xl font-bold text-purple-950">
              Welcome back, {name}!
            </h2>

            <p className="mt-2 text-gray-600">
              Continue your learning journey with your mentors.
            </p>
          </div>

          <button
            onClick={loadData}
            className="rounded-lg border border-purple-700 px-4 py-2 font-semibold text-purple-800"
          >
            Refresh
          </button>
        </div>

        {error && (
          <div className="mb-5 rounded-lg bg-red-100 p-4 text-red-800">
            {error}
          </div>
        )}

    

        <div className="mb-8 grid gap-5 md:grid-cols-3">

          <StatCard
            title="My Sessions"
            value={sessions.length}
          />

          <StatCard
            title="Upcoming Sessions"
            value={upcoming.length}
          />

          <StatCard
            title="Completed Sessions"
            value={completed.length}
          />

        </div>

       

        <section className="mb-8 rounded-xl border bg-white p-6 shadow-sm">

          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-xl font-bold text-purple-950">
              Active Sessions
            </h3>

            <span className="rounded-full bg-green-100 px-3 py-1 text-sm font-semibold text-green-800">
              {active.length} Active
            </span>
          </div>

          {active.length === 0 ? (
            <p className="text-gray-700">
              No active sessions right now.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {active.map((session) => (
                <div
                  key={session.session_id}
                  className="rounded-xl border border-green-200 bg-green-50 p-5"
                >
                  <h4 className="font-bold text-gray-950">
                    {session.title}
                  </h4>

                  <p className="mt-2 text-sm text-gray-700">
                    Your mentor has started this session.
                  </p>

                  <button
                    onClick={() => openSession(session)}
                    className="mt-4 rounded-lg bg-purple-800 px-5 py-2 font-semibold text-white hover:bg-purple-900"
                  >
                    Join Active Session
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>



        <section
          id="my-sessions"
          className="rounded-xl border bg-white p-6 shadow-sm"
        >
          <h3 className="mb-5 text-xl font-bold text-purple-950">
            My Sessions
          </h3>

          {sessions.length === 0 ? (
            <p className="font-medium text-gray-900">
              No sessions available yet.
            </p>
          ) : (
            <div className="space-y-4">
              {sessions.map((session) => (
                <div
                  key={session.session_id}
                  className="rounded-xl border p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">

                    <div>
                      <h4 className="text-base font-semibold text-gray-950">
                        {session.title}
                      </h4>

                      <p className="mt-1 text-sm text-gray-800">
                        {session.start_time
                          ? new Date(
                              session.start_time
                            ).toLocaleString()
                          : "Schedule pending"}
                      </p>
                    </div>

                    <span className="rounded-full bg-purple-100 px-3 py-1 text-sm capitalize text-purple-800">
                      {session.status}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">

                    {session.status === "scheduled" && (
                      <button
                        onClick={() => joinSession(session)}
                        className="rounded-lg bg-purple-800 px-5 py-2 font-semibold text-white"
                      >
                        Join Session
                      </button>
                    )}

                    {session.status === "active" && (
                      <button
                        onClick={() => openSession(session)}
                        className="rounded-lg bg-green-700 px-5 py-2 font-semibold text-white"
                      >
                        Join Active Session
                      </button>
                    )}

                    {session.status === "completed" && (
                      <span className="font-medium text-green-700">
                        Session completed
                      </span>
                    )}

                    {session.status === "accepted" && (
                      <span className="text-sm text-gray-600">
                        Waiting for mentor to schedule the session.
                      </span>
                    )}

                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

      </main>
    </div>
  );
}

function StatCard({
  title,
  value,
}: {
  title: string;
  value: number;
}) {
  return (
    <div className="rounded-xl border bg-white p-6 shadow-sm">
      <p className="text-gray-600">{title}</p>

      <h3 className="mt-2 text-3xl font-bold text-purple-800">
        {value}
      </h3>
    </div>
  );
}