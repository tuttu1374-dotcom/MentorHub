"use client"

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function LoginPage(){
        const router = useRouter();

        const[email, setEmail] = useState("");
        const[password, setPassword] = useState("");
        const[loading, setLoading] = useState(false);

        const handleLogin = async (e: React.FormEvent<HTMLFormElement>)=>{
              e.preventDefault();
              setLoading(true);
              try{
                const {data, error} = await supabase.auth.signInWithPassword({
                    email: email.trim(),
                    password,
                });
                if(error){
                     alert(error.message);
                     return;

                }
                const role = data.user.user_metadata?.role;
                if(role === "mentor") {
                      router.replace("/dashboard/mentor");


                } else if(role === "student"){
                      router.replace("/dashboard/student");

                     
                }else {
                     alert("User role not found.");
                }
              } catch{
                   alert("Something went wrong. Please try again.");
              } finally{
                  setLoading(false);
              }
        };
       const inputStyle =  "w-full rounded-lg border-2 border-violet-300 bg-white px-4 py-3 text-gray-900 placeholder:text-gray-500 outline-none focus:border-violet-700 focus:ring-2 focus:ring-violet-200";
      
    return(
          <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-violet-100 via-white to-purple-200 p-5">
      <div className="w-full max-w-md rounded-2xl border border-violet-200 bg-white p-8 shadow-2xl shadow-violet-200/70">

        <div className="mb-7 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-700 text-2xl font-bold text-white">
            M
          </div>

          <h1 className="text-3xl font-bold text-violet-950">
            Welcome Back
          </h1>

          <p className="mt-2 text-sm text-gray-600">
            Login to your Mentorship Account
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">
            <div>
            <label className="mb-2 block text-sm font-semibold text-gray-900">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
              className={inputStyle}
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-900">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
              className={inputStyle}
            />
          </div>

          <div className="text-right">
            <a
              href="/forgot-password"
              className="text-sm font-semibold text-violet-800 underline"
            >
              Forgot Password?
            </a>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-violet-800 py-3 font-bold text-white transition hover:bg-violet-900 disabled:opacity-60"
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-700">
          Don't have an account?{" "}
          <a
            href="/"
            className="font-bold text-violet-800 underline"
          >
            Sign Up
          </a>
        </p>

      </div>
    </main>
    
    )
    
       
}
