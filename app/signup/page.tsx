"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Sparkles, Mail, Lock, User, Building2, ArrowRight, CheckCircle } from "lucide-react";
import { useRouter } from "next/navigation";

const roles = ["Recruiter", "HR Manager", "Admin"];

export default function SignupPage() {
  const router = useRouter();
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    name: "",
    email: "",
    company: "",
    role: "Recruiter",
    password: "",
    agree: false,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 1) { setStep(2); return; }
    setLoading(true);
    await new Promise((r) => setTimeout(r, 1500));
    setLoading(false);
    router.push("/dashboard");
  };

  const perks = [
    "Process 500 resumes free",
    "AI-powered candidate ranking",
    "No credit card required",
    "Setup in under 5 minutes",
  ];

  return (
    <div className="min-h-screen bg-mesh-gradient flex flex-col lg:flex-row overflow-x-hidden">
      {/* Left Panel */}
      <div className="hidden lg:flex lg:w-2/5 flex-col justify-center items-start p-16 bg-gradient-to-br from-primary-600 to-purple-700 relative overflow-hidden">
        <div className="absolute inset-0 dot-grid opacity-10" />
        <div className="relative z-10">
          <Link href="/" className="flex items-center gap-2.5 mb-16">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <span className="font-black text-2xl text-white">ResumeIQ AI</span>
          </Link>

          <h2 className="text-4xl font-black text-white mb-4 leading-tight">
            Hire Smarter,<br />Not Harder.
          </h2>
          <p className="text-white/70 text-lg mb-12 leading-relaxed">
            Join 500+ companies using AI to find their best candidates in minutes, not weeks.
          </p>

          <div className="space-y-4">
            {perks.map((perk) => (
              <div key={perk} className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center">
                  <CheckCircle className="w-4 h-4 text-white" />
                </div>
                <span className="text-white/90 font-medium">{perk}</span>
              </div>
            ))}
          </div>

          {/* Testimonial */}
          <div className="mt-16 p-6 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/20">
            <p className="text-white/80 text-sm italic mb-3">
              &ldquo;ResumeIQ screened 1,200 resumes in 2 hours. We found our CTO candidate in the top 5%.&rdquo;
            </p>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-white/30 flex items-center justify-center text-white text-xs font-bold">
                AR
              </div>
              <div>
                <p className="text-white text-xs font-bold">Ananya Rao</p>
                <p className="text-white/60 text-[10px]">VP Talent, Startup XYZ</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Panel */}
      <div className="flex-1 flex items-center justify-center px-4 py-6 sm:px-6 lg:px-12">
        <div className="w-full max-w-[28rem] animate-fade-up">
          {/* Logo (mobile only) */}
          <div className="lg:hidden text-center mb-8">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-primary-gradient flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <span className="font-black text-2xl text-foreground">
                Resume<span className="gradient-text">IQ</span>
              </span>
            </Link>
          </div>

          <div className="mb-8">
            <div className="flex items-center gap-2 mb-2">
              <div className={`w-8 h-1.5 rounded-full transition-all ${step >= 1 ? "bg-primary-500" : "bg-border"}`} />
              <div className={`w-8 h-1.5 rounded-full transition-all ${step >= 2 ? "bg-primary-500" : "bg-border"}`} />
            </div>
            <h1 className="text-2xl font-black text-foreground mb-2">
              {step === 1 ? "Create your account" : "Personalize your setup"}
            </h1>
            <p className="text-muted-foreground">
              Step {step} of 2 — {step === 1 ? "Basic information" : "Company & role details"}
            </p>
          </div>

          <div className="card p-5 sm:p-8 shadow-hover">
            {/* Social signup */}
            {step === 1 && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
                  <button id="google-signup-btn" className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-border bg-white hover:bg-surface hover:border-primary-200 transition-all text-sm font-semibold text-foreground">
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                    </svg>
                    Google
                  </button>
                  <button id="microsoft-signup-btn" className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-border bg-white hover:bg-surface hover:border-primary-200 transition-all text-sm font-semibold text-foreground">
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                      <path d="M11.4 2H2v9.4h9.4V2z" fill="#F25022"/>
                      <path d="M22 2h-9.4v9.4H22V2z" fill="#7FBA00"/>
                      <path d="M11.4 12.6H2V22h9.4v-9.4z" fill="#00A4EF"/>
                      <path d="M22 12.6h-9.4V22H22v-9.4z" fill="#FFB900"/>
                    </svg>
                    Microsoft
                  </button>
                </div>
                <div className="divider mb-6">or continue with email</div>
              </>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {step === 1 ? (
                <>
                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-2" htmlFor="signup-name">Full Name</label>
                    <div className="relative">
                      <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
                      <input id="signup-name" type="text" className="input pl-12" placeholder="Priya Sharma" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-2" htmlFor="signup-email">Work Email</label>
                    <div className="relative">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
                      <input id="signup-email" type="email" className="input pl-12" placeholder="priya@company.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-2" htmlFor="signup-password">Password</label>
                    <div className="relative">
                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
                      <input id="signup-password" type={showPass ? "text" : "password"} className="input pl-12 pr-12" placeholder="Min. 8 characters" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={8} />
                      <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-4 top-1/2 -translate-y-1/2 text-muted hover:text-foreground">
                        {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-2" htmlFor="signup-company">Company Name</label>
                    <div className="relative">
                      <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
                      <input id="signup-company" type="text" className="input pl-10" placeholder="Acme Corp" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} required />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-2">Your Role</label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {roles.map((role) => (
                        <button
                          key={role}
                          type="button"
                          onClick={() => setForm({ ...form, role })}
                          className={`py-3 px-3 rounded-xl border text-sm font-semibold transition-all ${
                            form.role === role
                              ? "border-primary-400 bg-primary-50 text-primary-600"
                              : "border-border bg-white text-muted-foreground hover:border-primary-200"
                          }`}
                        >
                          {role}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <input
                      id="agree-terms"
                      type="checkbox"
                      className="w-4 h-4 mt-0.5 rounded border-border accent-primary-500"
                      checked={form.agree}
                      onChange={(e) => setForm({ ...form, agree: e.target.checked })}
                      required
                    />
                    <label htmlFor="agree-terms" className="text-sm text-muted-foreground leading-relaxed">
                      I agree to the{" "}
                      <Link href="/terms" className="text-primary-500 hover:underline">Terms of Service</Link>
                      {" "}and{" "}
                      <Link href="/privacy" className="text-primary-500 hover:underline">Privacy Policy</Link>
                    </label>
                  </div>
                </>
              )}

              <button
                id="signup-submit-btn"
                type="submit"
                disabled={loading}
                className="btn-primary w-full justify-center py-3.5 text-base disabled:opacity-70"
              >
                {loading ? (
                  <><div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Creating account...</>
                ) : (
                  <>{step === 1 ? "Continue" : "Create Free Account"} <ArrowRight className="w-5 h-5" /></>
                )}
              </button>
            </form>

            <p className="text-center text-sm text-muted-foreground mt-6 break-words">
              Already have an account?{" "}
              <Link href="/login" className="text-primary-500 font-semibold hover:underline">Sign in</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
