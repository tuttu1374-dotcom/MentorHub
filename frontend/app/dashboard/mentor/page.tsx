"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

const API_URL = "https://mentorhub-x4dj.onrender.com";

export default function MentorDashboard() {
  const router = useRouter();

  const [name, setName] = useState("Mentor");
  const [sessions, setSessions] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [scheduling, setScheduling] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const [selectedStudent, setSelectedStudent] = useState("");
  const [sessionTitle, setSessionTitle] = useState("");
  const [sessionDate, setSessionDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");

  const [error, setError] = useState("");

  const getAuthToken = async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session) {
      router.replace("/login");
      throw new Error("Please login again.");
    }

    return session.access_token;
  };

  const loadDashboard = useCallback(async () => {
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
        "Mentor"
      );

      const { data: sessionData, error: sessionError } =
        await supabase
          .from("sessions")
          .select("*")
          .eq("mentor_id", user.id)
          .order("start_time", { ascending: false });

      if (sessionError) throw sessionError;

      setSessions(sessionData || []);

      const { data: studentData, error: studentError } =
        await supabase.rpc("get_my_students");

      if (studentError) {
        console.error("Student loading error:", studentError);
      }

      setStudents(studentData || []);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Unable to load dashboard.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  

  async function handleLogout() {
    await supabase.auth.signOut();
    router.replace("/login");
  }

  
  async function handleRequestStatus(
    sessionId: string,
    newStatus: "accepted" | "rejected"
  ) {
    try {
      const { error } = await supabase
        .from("sessions")
        .update({ status: newStatus })
        .eq("session_id", sessionId);

      if (error) throw error;

      await loadDashboard();
      alert(`Request ${newStatus} successfully.`);
    } catch (err: any) {
      alert(err.message || "Unable to update request.");
    }
  }

  

  async function handleScheduleSession(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (
      !selectedStudent ||
      !sessionTitle.trim() ||
      !sessionDate ||
      !startTime ||
      !endTime
    ) {
      alert("Please fill all session details.");
      return;
    }

    const startDateTime = new Date(
      `${sessionDate}T${startTime}`
    );

    const endDateTime = new Date(
      `${sessionDate}T${endTime}`
    );

    if (endDateTime <= startDateTime) {
      alert("End time must be after start time.");
      return;
    }

    try {
      setScheduling(true);

      const token = await getAuthToken();

      const response = await fetch(`${API_URL}/api/sessions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          student_id: selectedStudent,
          title: sessionTitle.trim(),
          start_time: startDateTime.toISOString(),
          end_time: endDateTime.toISOString(),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to schedule session.");
      }

      alert("Session scheduled successfully!");

      setSelectedStudent("");
      setSessionTitle("");
      setSessionDate("");
      setStartTime("");
      setEndTime("");

      await loadDashboard();
    } catch (err: any) {
      alert(err.message || "Something went wrong.");
    } finally {
      setScheduling(false);
    }
  }

  

  async function handleStartSession(sessionId: string) {
    try {
      setProcessingId(sessionId);

      const token = await getAuthToken();

      const response = await fetch(
        `${API_URL}/api/sessions/${sessionId}/start`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to start session.");
      }

      alert("Session started successfully!");
      await loadDashboard();
    } catch (err: any) {
      alert(err.message || "Unable to start session.");
    } finally {
      setProcessingId(null);
    }
  }



  async function handleEndSession(sessionId: string) {
    const confirmed = window.confirm(
      "Are you sure you want to end this session?"
    );

    if (!confirmed) return;

    try {
      setProcessingId(sessionId);

      const token = await getAuthToken();

      const response = await fetch(
        `${API_URL}/api/sessions/${sessionId}/end`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to end session.");
      }

      alert("Session completed successfully!");
      await loadDashboard();
    } catch (err: any) {
      alert(err.message || "Unable to end session.");
    } finally {
      setProcessingId(null);
    }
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

  

  const pending = sessions.filter(
    (s) => s.status === "pending"
  );

  const upcoming = sessions.filter(
    (s) =>
      s.status === "scheduled" ||
      s.status === "accepted"
  );

  const active = sessions.filter(
    (s) => s.status === "active"
  );

  const completed = sessions.filter(
    (s) => s.status === "completed"
  );

  const uniqueStudents = new Set(
    sessions.map((s) => s.student_id)
  ).size;

  
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <p className="text-lg font-semibold text-purple-950">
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

        <nav className="space-y-4">
          <button className="w-full rounded-lg bg-purple-700 p-3 text-left">
            Dashboard
          </button>

          <button
            onClick={() =>
              document.getElementById("students")?.scrollIntoView({
                behavior: "smooth",
              })
            }
            className="w-full rounded-lg p-3 text-left hover:bg-purple-700"
          >
            My Students
          </button>

          <button
            onClick={() =>
              document.getElementById("requests")?.scrollIntoView({
                behavior: "smooth",
              })
            }
            className="w-full rounded-lg p-3 text-left hover:bg-purple-700"
          >
            Session Requests
          </button>

          <button
            onClick={() =>
              document.getElementById("my-sessions")?.scrollIntoView({
                behavior: "smooth",
              })
            }
            className="w-full rounded-lg p-3 text-left hover:bg-purple-700"
          >
            My Sessions
          </button>

          <button
            onClick={() => router.push("/dashboard/mentor/message")}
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
          onClick={handleLogout}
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
              Manage your students and mentoring sessions.
            </p>
          </div>

          <button
            onClick={loadDashboard}
            className="rounded-lg border border-purple-700 px-4 py-2 font-semibold text-purple-800 hover:bg-purple-50"
          >
            Refresh
          </button>
        </div>

        {error && (
          <div className="mb-5 rounded-lg bg-red-100 p-4 text-red-800">
            {error}
          </div>
        )}


        <div className="mb-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">

          <StatCard title="Total Students" value={uniqueStudents} />

          <StatCard title="Pending Requests" value={pending.length} />

          <StatCard title="Upcoming Sessions" value={upcoming.length} />

          <StatCard title="Completed Sessions" value={completed.length} />

        </div>



        <section className="mb-8 rounded-xl border bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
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
                    Status: Active
                  </p>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      onClick={() => openSession(session)}
                      className="rounded-lg bg-purple-800 px-4 py-2 font-semibold text-white hover:bg-purple-900"
                    >
                      Open Session
                    </button>

                    <button
                      disabled={processingId === session.session_id}
                      onClick={() => handleEndSession(session.session_id)}
                      className="rounded-lg bg-red-600 px-4 py-2 font-semibold text-white disabled:opacity-50"
                    >
                      {processingId === session.session_id
                        ? "Please wait..."
                        : "End Session"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

       

        <section
          id="students"
          className="mb-8 rounded-xl border bg-white p-6 shadow-sm"
        >
          <h3 className="mb-5 text-xl font-bold text-purple-950">
            My Students
          </h3>

          {students.length === 0 ? (
            <p className="text-gray-700">
              No students found.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {students.map((student: any, index: number) => (
                <div
                  key={student.student_id || student.id || index}
                  className="rounded-lg border p-4"
                >
                  <h4 className="font-semibold text-gray-950">
                    {student.full_name || student.name || "Student"}
                  </h4>

                  <p className="mt-1 text-sm text-gray-700">
                    {student.institute_name || "Institute not available"}
                  </p>

                  <p className="text-sm text-gray-700">
                    {student.course || ""}
                  </p>

                  <p className="mt-2 text-sm text-gray-600">
                    {student.education_level || ""}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

       
        <section
          id="requests"
          className="mb-8 rounded-xl border bg-white p-6 shadow-sm"
        >
          <h3 className="mb-5 text-xl font-bold text-purple-950">
            Session Requests
          </h3>

          {pending.length === 0 ? (
            <p className="text-gray-700">
              No pending requests.
            </p>
          ) : (
            pending.map((session) => (
              <div
                key={session.session_id}
                className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4"
              >
                <div>
                  <h4 className="font-semibold text-gray-950">
                    {session.title}
                  </h4>

                  <p className="text-sm text-gray-600">
                    {session.start_time
                      ? new Date(session.start_time).toLocaleString()
                      : "Date pending"}
                  </p>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() =>
                      handleRequestStatus(
                        session.session_id,
                        "accepted"
                      )
                    }
                    className="rounded-lg bg-green-600 px-4 py-2 text-white"
                  >
                    Accept
                  </button>

                  <button
                    onClick={() =>
                      handleRequestStatus(
                        session.session_id,
                        "rejected"
                      )
                    }
                    className="rounded-lg bg-red-600 px-4 py-2 text-white"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))
          )}
        </section>



        <section
          id="my-sessions"
          className="rounded-xl border bg-white p-6 shadow-sm"
        >
          <h3 className="mb-5 text-xl font-bold text-purple-950">
            My Sessions
          </h3>

      

          <form
            onSubmit={handleScheduleSession}
            className="mb-8 grid gap-4 rounded-xl bg-purple-50 p-5 md:grid-cols-2"
          >
            <h4 className="font-bold text-purple-950 md:col-span-2">
              Schedule New Session
            </h4>

            <select
              value={selectedStudent}
              onChange={(e) => setSelectedStudent(e.target.value)}
              required
              className="rounded-lg border bg-white p-3 text-gray-900"
            >
                
              <option value="">Select Student</option>
               
              {students.map((student: any, index: number) => (
                
                    
                   
                <option
                  key={student.user_id}
                  value={student.user_id}
                >
                  {student.full_name || student.name || "Student"}
                </option>
                
              ))}
            </select>

            <input
              type="text"
              placeholder="Session title"
              value={sessionTitle}
              onChange={(e) => setSessionTitle(e.target.value)}
              required
              className="rounded-lg border p-3 text-gray-900"
            />

            <input
              type="date"
              value={sessionDate}
              onChange={(e) => setSessionDate(e.target.value)}
              required
              className="rounded-lg border p-3 text-gray-900"
            />

            <div className="grid grid-cols-2 gap-3">
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
                className="min-w-0 rounded-lg border p-3 text-gray-900"
              />

              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
                className="min-w-0 rounded-lg border p-3 text-gray-900"
              />
            </div>

            <button
              type="submit"
              disabled={scheduling}
              className="rounded-lg bg-purple-800 p-3 font-semibold text-white hover:bg-purple-900 disabled:opacity-50 md:col-span-2"
            >
              {scheduling ? "Scheduling..." : "Schedule Session"}
            </button>
          </form>



          {sessions.length === 0 ? (
            <p className="text-gray-700">
              No sessions available yet.
            </p>
          ) : (
            <div className="space-y-4">
              {sessions.map((session) => (
                <div
                  key={session.session_id}
                  className="rounded-xl border p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h4 className="font-bold text-gray-950">
                        {session.title}
                      </h4>

                      <p className="mt-1 text-sm text-gray-700">
                        {session.start_time
                          ? new Date(session.start_time).toLocaleString()
                          : "Schedule pending"}
                      </p>
                    </div>

                    <span className="rounded-full bg-purple-100 px-3 py-1 text-sm font-semibold capitalize text-purple-800">
                      {session.status}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">

                    {session.status === "scheduled" && (
                      <button
                        disabled={processingId === session.session_id}
                        onClick={() =>
                          handleStartSession(session.session_id)
                        }
                        className="rounded-lg bg-green-700 px-4 py-2 font-semibold text-white disabled:opacity-50"
                      >
                        {processingId === session.session_id
                          ? "Please wait..."
                          : "Start Session"}
                      </button>
                    )}

                    {session.status === "active" && (
                      <>
                        <button
                          onClick={() => openSession(session)}
                          className="rounded-lg bg-purple-800 px-4 py-2 font-semibold text-white"
                        >
                          Open Session
                        </button>

                        <button
                          disabled={processingId === session.session_id}
                          onClick={() =>
                            handleEndSession(session.session_id)
                          }
                          className="rounded-lg bg-red-600 px-4 py-2 font-semibold text-white disabled:opacity-50"
                        >
                          End Session
                        </button>
                      </>
                    )}

                    {session.status === "completed" && (
                      <span className="text-sm font-medium text-green-700">
                        Session completed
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