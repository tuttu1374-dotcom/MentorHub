"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";



type Mentor = {
  user_id: string;
  full_name: string | null;
  bio: string | null;
  city: string | null;
  expertise: string | null;
  skills: string | null;
  experience_years: number | null;
  qualification: string | null;
  availability: string | null;
};

export default function FindMentors() {
  const router = useRouter();
  const [mentors, setMentors] = useState<Mentor[]>([]);
  const [loading, setLoading] = useState(true);
  const [requesting, setRequesting] = useState(false);


   async function handleRequestSession(mentorId: string) {
         setRequesting(true);

           const {
             data: { user },
            error: userError,
     } = await supabase.auth.getUser();

      if (userError || !user) {
        alert("Please login first.");
        setRequesting(false);
        return;
      }

     const { error } = await supabase.from("sessions").insert({
        mentor_id: mentorId,
        student_id: user.id,
        title: "Mentorship Session",
        description: "Session request from student",
        status: "pending",
       });

       setRequesting(false);

      if (error) {
        alert(error.message);
        return;
       }

      alert("Session request sent successfully!");
    }
  useEffect(() => {
    async function loadMentors() {
      const { data, error } = await supabase.rpc("get_public_mentors");

      if (error) {
        console.error("Mentor loading error:", error.message);
      } else {
        setMentors((data || []) as unknown as Mentor[]);
      }

      setLoading(false);
    }

    loadMentors();
  }, []);

  return (
    <main className="min-h-screen bg-gray-50 p-6 md:p-10">
      <button
        onClick={() => router.push("/dashboard/student")}
        className="mb-6 text-purple-700"
      >
        ← Back to Dashboard
      </button>

      <h1 className="text-3xl font-bold text-purple-950">
        Find Your Mentor
      </h1>

      <p className="mb-8 mt-2 text-gray-500">
        Explore mentors and their professional details.
      </p>

      {loading ? (
        <p>Loading mentors...</p>
      ) : mentors.length === 0 ? (
        <p className="rounded-xl bg-white p-6 text-gray-600">
          No mentors available yet.
        </p>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {mentors.map((mentor) => (
            <div
              key={mentor.user_id}
              className="rounded-xl border border-purple-100 bg-white p-6 shadow-sm"
            >
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-purple-100 text-xl font-bold text-purple-700">
                {(mentor.full_name || "M").charAt(0)}
              </div>

              <h2 className="text-xl font-bold text-gray-900">
                {mentor.full_name || "Mentor"}
              </h2>

              <p className="mt-2 text-sm text-purple-700">
                {mentor.expertise || "Expertise not added"}
              </p>

              <p className="mt-3 text-sm text-gray-600">
                Skills: {mentor.skills || "Not added"}
              </p>

              <p className="mt-2 text-sm text-gray-600">
                Experience: {mentor.experience_years ?? "Not added"} years
              </p>

              <p className="mt-2 text-sm text-gray-600">
                Qualification: {mentor.qualification || "Not added"}
              </p>

              <p className="mt-2 text-sm text-gray-600">
                Availability: {mentor.availability || "Not added"}
              </p>

               {mentor.city && (
                <p className="mt-2 text-sm text-gray-500">
                    City: {mentor.city}
                   </p>
                )}
                <button
                   onClick={() => handleRequestSession(mentor.user_id)}
            disabled={requesting}
             className="mt-5 w-full rounded-lg bg-purple-700 p-3 text-white hover:bg-purple-800 disabled:opacity-50">
            {requesting ? "Sending..." : "Request a Session"}
             </button>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}