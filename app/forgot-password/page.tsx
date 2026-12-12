"use client";

import Link from "next/link";
import { Mail, ArrowLeft, Sparkles, CheckCircle2 } from "lucide-react";
import { useState } from "react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    await new Promise((r) => setTimeout(r, 1500));
    setLoading(false);
    setSent(true);
  };

  return (
    <div className="min-h-screen bg-mesh-gradient flex items-center justify-center p-4">
      <div className="w-full max-w-md animate-fade-up">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2.5 mb-6">
            <div className="w-10 h-10 rounded-xl bg-primary-gradient flex items-center justify-center shadow-soft">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <span className="font-black text-2xl text-foreground">Resume<span className="gradient-text">IQ</span></span>
          </Link>
          <h1 className="text-2xl font-black text-foreground mb-2">{sent ? "Check your email" : "Reset your password"}</h1>
          <p className="text-muted-foreground">{sent ? `We sent a reset link to ${email}` : "Enter your email and we'll send a reset link."}</p>
        </div>
        <div className="card p-8 shadow-hover">
          {sent ? (
            <div className="text-center py-4">
              <div className="w-16 h-16 rounded-full bg-accent-100 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-8 h-8 text-accent-500" />
              </div>
              <p className="text-sm text-muted-foreground mb-6">Didn&apos;t receive it? Check your spam folder or try a different email.</p>
              <button onClick={() => setSent(false)} className="btn-secondary w-full justify-center">Try different email</button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-foreground mb-2" htmlFor="forgot-email">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
                  <input id="forgot-email" type="email" className="input pl-10" placeholder="recruiter@company.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
                </div>
              </div>
              <button type="submit" disabled={loading} className="btn-primary w-full justify-center py-3.5 disabled:opacity-70">
                {loading ? <><div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Sending...</> : "Send Reset Link"}
              </button>
            </form>
          )}
          <Link href="/login" className="flex items-center justify-center gap-2 mt-6 text-sm text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
