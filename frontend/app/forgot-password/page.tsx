"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const handleReset = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        {
          redirectTo: `${window.location.origin}/reset-password`,
        }
      );

      if (error) {
        setMessage(error.message);
      } else {
        setMessage("Password reset link sent! Please check your email.");
      }
    } catch {
      setMessage("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-violet-100 via-white to-purple-200 p-5">
      <div className="w-full max-w-md rounded-2xl border border-violet-200 bg-white p-8 shadow-2xl">

        <h1 className="text-center text-3xl font-bold text-violet-950">
          Forgot Password?
        </h1>

        <p className="mb-6 mt-3 text-center text-gray-600">
          Enter your registered email to reset your password.
        </p>

        <form onSubmit={handleReset} className="space-y-5">
          <div>
            <label className="mb-2 block font-semibold text-gray-900">
              Email Address
            </label>

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
              className="w-full rounded-lg border-2 border-violet-300 bg-white px-4 py-3 text-gray-900 outline-none focus:border-violet-700"
            />
          </div>

          {message && (
            <p className="text-sm font-medium text-violet-800">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-violet-800 py-3 font-bold text-white hover:bg-violet-900 disabled:opacity-60"
          >
            {loading ? "Sending..." : "Send Reset Link"}
          </button>
        </form>

        <p className="mt-6 text-center">
          <a
            href="/login"
            className="font-semibold text-violet-800 underline"
          >
            Back to Login
          </a>
        </p>
      </div>
    </main>
  );
}