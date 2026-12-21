"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Lock, Eye, EyeOff } from "lucide-react";

export default function ResetPasswordPage() {
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [validSession, setValidSession] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const verifyRecoverySession = async () => {
      const params = new URLSearchParams(window.location.search);
      const code = params.get("code");

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);

        if (error) {
          setMessage("Reset link invalid or expired. Please request a new link.");
          setChecking(false);
          return;
        }
      }

      const { data, error } = await supabase.auth.getSession();

      if (!error && data.session) {
        setValidSession(true);
      } else {
        setMessage("Reset link invalid or expired. Please request a new link.");
      }

      setChecking(false);
    };

    verifyRecoverySession();
  }, []);

  const handleReset = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setMessage("");

    if (password.length < 8) {
      setMessage("Password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("Passwords do not match.");
      return;
    }

    setLoading(true);

    const { error } = await supabase.auth.updateUser({
      password: password,
    });

    if (error) {
      setMessage(error.message);
    } else {
      setMessage("Password updated successfully!");

      setTimeout(() => {
        router.push("/login");
      }, 1500);
    }

    setLoading(false);
  };

  if (checking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-violet-50">
        <p className="font-semibold text-violet-800">
          Verifying reset link...
        </p>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-violet-100 via-white to-purple-200 p-5">
      <div className="w-full max-w-md rounded-2xl border border-violet-200 bg-white p-8 shadow-2xl">
        <div className="mb-5 flex justify-center">
          <div className="rounded-full bg-violet-100 p-4">
            <Lock className="h-8 w-8 text-violet-800" />
          </div>
        </div>

        <h1 className="text-center text-3xl font-bold text-violet-950">
          Reset Password
        </h1>

        <p className="mb-6 mt-3 text-center text-gray-600">
          Create a new password for your account.
        </p>

        {validSession ? (
          <form onSubmit={handleReset} className="space-y-5">
            <div>
              <label className="mb-2 block font-semibold text-gray-900">
                New Password
              </label>

              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter new password"
                  required
                  minLength={8}
                  className="w-full rounded-lg border-2 border-violet-300 bg-white px-4 py-3 pr-12 text-gray-900 outline-none focus:border-violet-700"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-3.5 text-gray-500"
                >
                  {showPassword ? (
                    <EyeOff size={20} />
                  ) : (
                    <Eye size={20} />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-2 block font-semibold text-gray-900">
                Confirm Password
              </label>

              <div className="relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  required
                  className="w-full rounded-lg border-2 border-violet-300 bg-white px-4 py-3 pr-12 text-gray-900 outline-none focus:border-violet-700"
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                  className="absolute right-4 top-3.5 text-gray-500"
                >
                  {showConfirmPassword ? (
                    <EyeOff size={20} />
                  ) : (
                    <Eye size={20} />
                  )}
                </button>
              </div>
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
              {loading ? "Updating..." : "Update Password"}
            </button>
          </form>
        ) : (
          <div className="text-center">
            <p className="mb-5 text-sm font-medium text-red-600">
              {message}
            </p>

            <button
              onClick={() => router.push("/forgot-password")}
              className="rounded-lg bg-violet-800 px-6 py-3 font-bold text-white hover:bg-violet-900"
            >
              Request New Reset Link
            </button>
          </div>
        )}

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