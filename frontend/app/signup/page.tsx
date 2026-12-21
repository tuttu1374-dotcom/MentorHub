"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function SignupPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState("student");
  const [loading, setLoading] = useState(false);

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  const emailValid = emailPattern.test(email.trim());
  const passwordValid = password.length >= 8;
  const passwordsMatch =
    confirmPassword.length > 0 && password === confirmPassword;

  const handleSignup = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    if (!name.trim()) {
      alert("Please enter your full name.");
      return;
    }

    if (!emailValid) {
      alert("Please enter a valid email address.");
      return;
    }

    if (!passwordValid) {
      alert("Password must be at least 8 characters.");
      return;
    }

    if (!passwordsMatch) {
      alert("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/login`,
          data: {
            full_name: name.trim(),
            role,
          },
        },
      });

      if (error) {
        if (error.status === 429) {
          alert("Too many attempts. Please try again later.");
        } else {
          alert(error.message);
        }
        return;
      }

      if (data.user && !data.session) {
        alert("Account created! Please verify your email.");
      } else if (data.user && data.session) {
        alert("Signup successful! Your account is ready.");
      }
    } catch {
      alert("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const inputStyle =
    "w-full rounded-lg border-2 border-violet-300 bg-white px-4 py-3 text-gray-900 placeholder:text-gray-500 outline-none transition focus:border-violet-700 focus:ring-2 focus:ring-violet-200";

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-violet-100 via-white to-purple-200 p-5">
      <div className="w-full max-w-md rounded-2xl border border-violet-200 bg-white p-8 shadow-2xl shadow-violet-200/70">

        <div className="mb-7 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-700 text-2xl font-bold text-white">
            M
          </div>

          <h1 className="text-3xl font-bold text-violet-950">
            Create Account
          </h1>

          <p className="mt-2 text-sm text-gray-600">
            Join our Mentorship Platform
          </p>
        </div>

        <form onSubmit={handleSignup} className="space-y-5">

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-900">
              Full Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your full name"
              required
              className={inputStyle}
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-900">
              Email Address
            </label>
            <input
              type="text"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
              className={inputStyle}
            />

            {email.length > 0 && (
              <p className={`mt-1 text-sm font-medium ${
                emailValid ? "text-green-700" : "text-red-600"
              }`}>
                {emailValid
                  ? "✓ Valid email format"
                  : "✗ Please enter a valid email address (include @)"}
              </p>
            )}
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-900">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              required
              className={inputStyle}
            />

            {password.length > 0 && (
              <p className={`mt-1 text-sm font-medium ${
                passwordValid ? "text-green-700" : "text-red-600"
              }`}>
                {passwordValid
                  ? "✓ Password length is valid"
                  : "✗ Password must be at least 8 characters"}
              </p>
            )}
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-900">
              Confirm Password
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm your password"
              required
              className={inputStyle}
            />

            {confirmPassword.length > 0 && (
              <p className={`mt-1 text-sm font-medium ${
                passwordsMatch ? "text-green-700" : "text-red-600"
              }`}>
                {passwordsMatch
                  ? "✓ Passwords match"
                  : "✗ Passwords do not match"}
              </p>
            )}
          </div>

          <div>
            <label className="mb-3 block text-sm font-semibold text-gray-900">
              Select Your Role
            </label>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole("student")}
                className={`rounded-lg border-2 p-3 font-semibold transition ${
                  role === "student"
                    ? "border-violet-700 bg-violet-700 text-white"
                    : "border-violet-300 bg-white text-violet-950 hover:bg-violet-50"
                }`}
              >
                Student
              </button>

              <button
                type="button"
                onClick={() => setRole("mentor")}
                className={`rounded-lg border-2 p-3 font-semibold transition ${
                  role === "mentor"
                    ? "border-violet-700 bg-violet-700 text-white"
                    : "border-violet-300 bg-white text-violet-950 hover:bg-violet-50"
                }`}
              >
                Mentor
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-violet-800 py-3 font-bold text-white shadow-lg shadow-violet-200 transition hover:bg-violet-900 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Creating Account..." : "Create Account"}
          </button>

        </form>

        <p className="mt-6 text-center text-sm text-gray-700">
          Already have an account?{" "}
          <a
            href="/login"
            className="font-bold text-violet-800 underline underline-offset-4 hover:text-violet-950"
          >
            Login
          </a>
        </p>

      </div>
    </main>
  );
}