"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Play,
  Sparkles,
  Zap,
  TrendingUp,
  Users,
  CheckCircle2,
  Star,
  Brain,
  FileText,
} from "lucide-react";

// Animated counter
function Counter({ end, suffix = "", duration = 2000 }: { end: number; suffix?: string; duration?: number }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const started = useRef(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started.current) {
          started.current = true;
          const startTime = performance.now();
          const animate = (currentTime: number) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            setCount(Math.floor(eased * end));
            if (progress < 1) requestAnimationFrame(animate);
            else setCount(end);
          };
          requestAnimationFrame(animate);
        }
      },
      { threshold: 0.5 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [end, duration]);

  return <span ref={ref} className="counter">{count.toLocaleString()}{suffix}</span>;
}

// Floating resume card mockup
function ResumeCardMockup({ name, role, score, skills, delay = 0 }: {
  name: string; role: string; score: number; skills: string[]; delay?: number;
}) {
  const scoreColor = score >= 85 ? "text-accent-500 bg-accent-50" : score >= 70 ? "text-primary-500 bg-primary-50" : "text-yellow-600 bg-yellow-50";

  return (
    <div
      className="card p-4 w-64 animate-float"
      style={{ animationDelay: `${delay}ms`, animationDuration: `${3 + delay / 1000}s` }}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-400 to-purple-500 flex items-center justify-center text-white text-xs font-bold">
            {name.charAt(0)}
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground leading-tight">{name}</p>
            <p className="text-xs text-muted">{role}</p>
          </div>
        </div>
        <div className={`px-2.5 py-1 rounded-lg text-sm font-bold ${scoreColor}`}>
          {score}
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5 mb-3">
        {skills.map((skill) => (
          <span key={skill} className="badge-primary text-[10px] py-0.5 px-2 rounded-md">
            {skill}
          </span>
        ))}
      </div>
      <div className="progress-bar">
        <div className="progress-fill" style={{ width: `${score}%` }} />
      </div>
      <div className="flex items-center gap-1 mt-2">
        <CheckCircle2 className="w-3 h-3 text-accent-500" />
        <span className="text-[10px] text-muted">AI Verified • Top {score >= 85 ? "5%" : "10%"}</span>
      </div>
    </div>
  );
}

// AI query animation
function AIQueryDemo() {
  const [text, setText] = useState("");
  const [showResult, setShowResult] = useState(false);
  const fullText = `I need Python developers with Django, Docker, AWS, 2+ years experience, Bangalore preferred`;

  useEffect(() => {
    let i = 0;
    const timer = setInterval(() => {
      if (i < fullText.length) {
        setText(fullText.slice(0, i + 1));
        i++;
      } else {
        clearInterval(timer);
        setTimeout(() => setShowResult(true), 500);
      }
    }, 40);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="card-glass p-4 rounded-xl border border-primary-100">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-6 h-6 rounded-full bg-primary-gradient flex items-center justify-center">
          <Brain className="w-3.5 h-3.5 text-white" />
        </div>
        <span className="text-xs font-semibold text-primary-600">AI Screening Assistant</span>
      </div>
      <div className="bg-surface rounded-lg p-3 mb-3">
        <p className="text-xs text-foreground font-mono">
          {text}
          <span className="inline-block w-0.5 h-3 bg-primary-500 ml-0.5 animate-pulse" />
        </p>
      </div>
      {showResult && (
        <div className="animate-fade-up space-y-2">
          <div className="flex items-center gap-2 p-2 bg-accent-50 rounded-lg">
            <CheckCircle2 className="w-3.5 h-3.5 text-accent-500 shrink-0" />
            <span className="text-[11px] text-accent-700 font-medium">Generated 8 screening criteria</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {["Python • Django", "Docker • AWS", "2+ years exp", "Bangalore"].map((item) => (
              <div key={item} className="flex items-center gap-1 text-[10px] text-muted-foreground bg-white rounded-md px-2 py-1 border border-border">
                <span className="w-1.5 h-1.5 rounded-full bg-primary-400" />
                {item}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

const stats = [
  { icon: FileText, value: 10000, suffix: "+", label: "Resumes Processed", color: "text-primary-500 bg-primary-50" },
  { icon: Users, value: 500, suffix: "+", label: "Companies Trust Us", color: "text-accent-500 bg-accent-50" },
  { icon: Zap, value: 98, suffix: "%", label: "Time Saved", color: "text-purple-500 bg-purple-50" },
  { icon: Star, value: 4.9, suffix: "/5", label: "User Rating", color: "text-yellow-500 bg-yellow-50" },
];

export default function HeroSection() {
  return (
    <section id="hero" className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden pt-20">
      {/* Background */}
      <div className="absolute inset-0 bg-mesh-gradient" />
      <div className="absolute inset-0 dot-grid opacity-40" />

      {/* Glow orbs */}
      <div className="hidden lg:block absolute top-20 left-1/4 w-72 h-72 rounded-full bg-primary-300/20 blur-3xl animate-float-slow" />
      <div className="hidden lg:block absolute bottom-20 right-1/4 w-72 h-72 rounded-full bg-accent-300/20 blur-3xl animate-float-slow animation-delay-500" />
      <div className="hidden lg:block absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full bg-purple-300/10 blur-3xl" />

      <div className="container-xl relative z-10">
        <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 items-center min-h-[calc(100vh-80px)]">

          {/* Left: Content */}
          <div className="flex flex-col items-start gap-6 py-10 sm:py-16 w-full max-w-2xl mx-auto lg:mx-0">
            {/* Badge */}
            <div className="animate-fade-up flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-primary-100 shadow-soft">
              <div className="w-2 h-2 rounded-full bg-accent-400 animate-pulse-soft" />
              <span className="text-xs font-semibold text-primary-600">AI-Powered • Enterprise Grade • Real-time</span>
            </div>

            {/* Headline */}
            <div className="animate-fade-up animation-delay-100">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black leading-[1.1] text-foreground text-balance">
                Screen{" "}
                <span className="relative">
                  <span className="gradient-text">1000+ Resumes</span>
                  <svg className="absolute -bottom-2 left-0 w-full" viewBox="0 0 300 8" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M1 5.5C75 2.5 150 6.5 299 3" stroke="#818CF8" strokeWidth="2.5" strokeLinecap="round" />
                  </svg>
                </span>
                <br />in{" "}
                <span className="gradient-text-accent">Minutes</span>
                {" "}using AI
              </h1>
            </div>

            {/* Subtitle */}
            <p className="animate-fade-up animation-delay-200 text-lg text-muted-foreground leading-relaxed max-w-xl text-balance">
              Connect your Google Drive, describe your ideal candidate in plain English, 
              and let our AI rank, score, and shortlist the best candidates — automatically.
            </p>

            {/* Feature chips */}
            <div className="animate-fade-up animation-delay-300 flex flex-wrap gap-2">
              {["🧠 GPT-4 Powered", "📊 Smart Ranking", "⚡ Real-time", "🔒 Secure", "📁 Drive Sync"].map((chip) => (
                <span key={chip} className="chip text-xs">{chip}</span>
              ))}
            </div>

            {/* CTA Buttons */}
            <div className="animate-fade-up animation-delay-400 flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
              <Link href="/signup" id="hero-start-btn" className="btn-primary text-base px-8 py-4 w-full sm:w-auto justify-center">
                <Sparkles className="w-5 h-5" />
                Start Screening Free
                <ArrowRight className="w-5 h-5" />
              </Link>
              <Link href="#demo" id="hero-demo-btn" className="btn-secondary text-base px-8 py-4 w-full sm:w-auto justify-center">
                <Play className="w-5 h-5" />
                Watch Live Demo
              </Link>
            </div>

            {/* Social proof */}
            <div className="animate-fade-up animation-delay-500 flex flex-wrap items-center gap-4 pt-2">
              <div className="flex -space-x-2">
                {["#6366F1", "#34D399", "#F59E0B", "#EC4899", "#8B5CF6"].map((color, i) => (
                  <div
                    key={i}
                    className="w-8 h-8 rounded-full border-2 border-white flex items-center justify-center text-white text-xs font-bold"
                    style={{ backgroundColor: color }}
                  >
                    {["A", "B", "C", "D", "E"][i]}
                  </div>
                ))}
              </div>
              <div>
                <div className="flex items-center gap-1">
                  {[1,2,3,4,5].map((s) => (
                    <Star key={s} className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400" />
                  ))}
                  <span className="text-sm font-semibold text-foreground ml-1">4.9/5</span>
                </div>
                <p className="text-xs text-muted">Loved by 500+ recruiters worldwide</p>
              </div>
            </div>

            {/* Stats row */}
            <div className="animate-fade-up animation-delay-600 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full pt-4 border-t border-border/50">
              {stats.map(({ icon: Icon, value, suffix, label, color }) => (
                <div key={label} className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${color}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <span className="text-xl font-black text-foreground">
                      <Counter end={typeof value === "number" ? value : 0} suffix={suffix} />
                    </span>
                  </div>
                  <p className="text-xs text-muted">{label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Visual Demo */}
          <div className="hidden lg:flex flex-col items-center justify-center relative py-16">
            {/* Main screen */}
            <div className="relative w-full max-w-sm mx-auto">
              {/* Floating cards */}
              <div className="absolute -left-8 top-10 z-20">
                <ResumeCardMockup
                  name="Aisha R."
                  role="Senior Backend Dev"
                  score={94}
                  skills={["Python", "Django", "AWS"]}
                  delay={0}
                />
              </div>
              <div className="absolute -right-8 top-40 z-20">
                <ResumeCardMockup
                  name="Vikram S."
                  role="Full Stack Dev"
                  score={87}
                  skills={["React", "Node.js", "Docker"]}
                  delay={500}
                />
              </div>
              <div className="absolute -left-4 bottom-10 z-20">
                <ResumeCardMockup
                  name="Priya M."
                  role="ML Engineer"
                  score={91}
                  skills={["Python", "TensorFlow", "GCP"]}
                  delay={1000}
                />
              </div>

              {/* Central dashboard preview */}
              <div className="relative z-10 mx-20 mt-16 mb-16">
                <div className="card p-5 shadow-hover">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-7 h-7 rounded-xl bg-primary-gradient flex items-center justify-center">
                      <TrendingUp className="w-4 h-4 text-white" />
                    </div>
                    <span className="font-bold text-sm text-foreground">Ranking Results</span>
                    <span className="ml-auto badge-accent text-[10px]">Live</span>
                  </div>

                  {/* Processing bar */}
                  <div className="mb-4">
                    <div className="flex justify-between text-xs text-muted mb-1">
                      <span>Processing resumes...</span>
                      <span className="text-accent-500 font-semibold">987/1000</span>
                    </div>
                    <div className="progress-bar">
                      <div className="progress-fill" style={{ width: "98.7%" }} />
                    </div>
                  </div>

                  <AIQueryDemo />

                  <div className="mt-4 space-y-2">
                    {[
                      { name: "Aisha R.", score: 94, top: "Top 5%" },
                      { name: "Priya M.", score: 91, top: "Top 5%" },
                      { name: "Vikram S.", score: 87, top: "Top 10%" },
                    ].map((c, i) => (
                      <div key={c.name} className="flex items-center gap-3 p-2 rounded-lg hover:bg-surface transition-colors">
                        <span className="text-xs font-bold text-muted w-4">#{i + 1}</span>
                        <div className="w-6 h-6 rounded-full bg-gradient-to-br from-primary-400 to-purple-500 flex items-center justify-center text-white text-[10px] font-bold">
                          {c.name.charAt(0)}
                        </div>
                        <span className="text-xs font-medium text-foreground flex-1">{c.name}</span>
                        <span className="badge-primary text-[9px]">{c.top}</span>
                        <span className="text-sm font-bold text-accent-500">{c.score}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Bottom wave */}
      <div className="absolute bottom-0 left-0 right-0">
        <svg viewBox="0 0 1440 60" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M0 60L60 50C120 40 240 20 360 15C480 10 600 20 720 25C840 30 960 30 1080 25C1200 20 1320 10 1380 5L1440 0V60H0Z" fill="#F8F9FC" />
        </svg>
      </div>
    </section>
  );
}
