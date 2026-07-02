"use client";
import React, { useState } from "react";
import { Lock, Mail, Eye, EyeOff, Loader2, AlertCircle } from "lucide-react";

export default function AdminLoginPage() {
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [showPw,   setShowPw]   = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Invalid email or password");
      }
      window.location.href = "/admin";
    } catch (err) {
      const message = err instanceof Error ? err.message : "Invalid email or password. Please try again.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F6F3] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-white via-[#F7F6F3] to-[#EAE6DF] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md relative z-10">
        {/* Logo */}
        <div className="text-center mb-10">
          <img src="/logo.png" alt="Wish Me Invites" className="h-20 w-auto object-contain mx-auto mb-4" />
          <h1 className="text-zinc-800 text-xl font-black tracking-tight">Admin Portal</h1>
          <p className="text-zinc-500 text-sm mt-1 font-medium">Sign in to manage your platform</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-[32px] p-8 md:p-10 shadow-[0_8px_30px_rgb(0,0,0,0.06)] border border-zinc-100/80">
          {error && (
            <div className="mb-6 p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-rose-500 flex-shrink-0" />
              <p className="text-rose-700 text-sm font-semibold">{error}</p>
            </div>
          )}

          <form onSubmit={handleLogin} className="flex flex-col gap-5">
            <div>
              <label className="block text-zinc-700 text-sm font-bold mb-2">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
                <input
                  type="email" value={email} onChange={e => setEmail(e.target.value)}
                  required placeholder="admin@wishmeinvites.com"
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-2xl pl-12 pr-4 py-3.5 text-zinc-900 placeholder:text-zinc-400 text-sm font-medium focus:outline-none focus:ring-4 focus:ring-[#722F37]/10 focus:border-[#722F37]/30 transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-zinc-700 text-sm font-bold mb-2">Password</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-400" />
                <input
                  type={showPw ? "text" : "password"} value={password} onChange={e => setPassword(e.target.value)}
                  required placeholder="Enter your password"
                  className="w-full bg-zinc-50 border border-zinc-200 rounded-2xl pl-12 pr-12 py-3.5 text-zinc-900 placeholder:text-zinc-400 text-sm font-medium focus:outline-none focus:ring-4 focus:ring-[#722F37]/10 focus:border-[#722F37]/30 transition-all"
                />
                <button type="button" onClick={() => setShowPw(!showPw)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 transition-colors">
                  {showPw ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading}
              className="mt-4 w-full py-4 bg-gradient-to-r from-[#722F37] to-[#B76E79] hover:from-[#5a252b] hover:to-[#9c5963] text-white rounded-2xl font-bold text-sm shadow-xl shadow-[#722F37]/20 disabled:opacity-60 transition-all flex items-center justify-center gap-2">
              {loading ? <><Loader2 className="w-5 h-5 animate-spin" />Signing in...</> : "Sign In to Admin"}
            </button>
          </form>
        </div>

        <p className="text-center text-zinc-400 text-xs mt-8 font-medium">
          Access restricted to authorized administrators only.
        </p>
      </div>
    </div>
  );
}
