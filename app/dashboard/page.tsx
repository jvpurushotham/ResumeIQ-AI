"use client";

import { useState, useEffect, useRef } from "react";
import {
  FileText, Users, CheckCircle2, XCircle, TrendingUp,
  Brain, Zap, FolderSync, ArrowUpRight, Star, Clock,
  MoreHorizontal, Filter, ChevronRight, Award
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, CartesianGrid, Legend,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis
} from "recharts";

// ── Mock data ────────────────────────────────────────────────────────────────
const statsData = [
  { label: "Total Resumes", value: 1247, icon: FileText, change: "+12%", color: "text-primary-500 bg-primary-50", chartColor: "#6366F1" },
  { label: "Processed", value: 1204, icon: CheckCircle2, change: "+8%", color: "text-accent-500 bg-accent-50", chartColor: "#34D399" },
  { label: "Shortlisted", value: 87, icon: Star, change: "+23%", color: "text-purple-500 bg-purple-50", chartColor: "#A855F7" },
  { label: "Rejected", value: 543, icon: XCircle, change: "-5%", color: "text-red-400 bg-red-50", chartColor: "#F87171" },
  { label: "Pending", value: 43, icon: Clock, change: "+4", color: "text-orange-400 bg-orange-50", chartColor: "#FB923C" },
  { label: "Avg. Score", value: "78.4", icon: TrendingUp, change: "+2.1", color: "text-blue-500 bg-blue-50", chartColor: "#60A5FA" },
];

const resumeTimeline = [
  { day: "Mon", processed: 180, shortlisted: 12 },
  { day: "Tue", processed: 240, shortlisted: 18 },
  { day: "Wed", processed: 320, shortlisted: 25 },
  { day: "Thu", processed: 210, shortlisted: 15 },
  { day: "Fri", processed: 290, shortlisted: 22 },
  { day: "Sat", processed: 140, shortlisted: 9 },
  { day: "Sun", processed: 80, shortlisted: 5 },
];

const skillDistribution = [
  { skill: "Python", count: 487 },
  { skill: "JavaScript", count: 342 },
  { skill: "Java", count: 298 },
  { skill: "React", count: 245 },
  { skill: "AWS", count: 198 },
  { skill: "Docker", count: 176 },
  { skill: "SQL", count: 423 },
  { skill: "Node.js", count: 201 },
];

const educationDist = [
  { name: "B.Tech/B.E.", value: 42, color: "#6366F1" },
  { name: "MCA/M.Tech", value: 28, color: "#34D399" },
  { name: "BCA/BSc", value: 18, color: "#A855F7" },
  { name: "MBA", value: 8, color: "#FB923C" },
  { name: "PhD", value: 4, color: "#60A5FA" },
];

const topCandidates = [
  { name: "Aisha Reddy", role: "Senior Backend Dev", score: 94, skills: ["Python", "Django", "AWS"], college: "IIT Bombay", exp: "3.5 yrs", status: "Shortlisted" },
  { name: "Priya Mehta", role: "ML Engineer", score: 91, skills: ["Python", "TensorFlow", "GCP"], college: "BITS Pilani", exp: "4 yrs", status: "Shortlisted" },
  { name: "Vikram Shah", role: "Full Stack Dev", score: 87, skills: ["React", "Node.js", "Docker"], college: "NIT Trichy", exp: "2.5 yrs", status: "Review" },
  { name: "Riya Patel", role: "DevOps Engineer", score: 85, skills: ["Kubernetes", "AWS", "CI/CD"], college: "IIT Delhi", exp: "3 yrs", status: "Shortlisted" },
  { name: "Arjun Kumar", role: "Backend Dev", score: 82, skills: ["Python", "FastAPI", "SQL"], college: "VIT", exp: "2 yrs", status: "Review" },
];

const hiringFunnel = [
  { stage: "Applications", count: 1247, pct: 100 },
  { stage: "Parsed", count: 1204, pct: 96 },
  { stage: "Screened", count: 634, pct: 51 },
  { stage: "Shortlisted", count: 87, pct: 7 },
  { stage: "Interview", count: 23, pct: 1.8 },
];

const radarData = [
  { subject: "Skills Match", A: 85 },
  { subject: "Experience", A: 72 },
  { subject: "Education", A: 68 },
  { subject: "Projects", A: 78 },
  { subject: "ATS Score", A: 82 },
  { subject: "Location", A: 65 },
];

// ── Animated counter ─────────────────────────────────────────────────────────
function AnimatedValue({ value, duration = 1500 }: { value: string | number; duration?: number }) {
  const [display, setDisplay] = useState(0);
  const isNumber = typeof value === "number";
  const ref = useRef<HTMLSpanElement>(null);
  const started = useRef(false);

  useEffect(() => {
    if (!isNumber) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started.current) {
          started.current = true;
          const start = performance.now();
          const end = value as number;
          const animate = (now: number) => {
            const progress = Math.min((now - start) / duration, 1);
            const ease = 1 - Math.pow(1 - progress, 3);
            setDisplay(Math.round(ease * end));
            if (progress < 1) requestAnimationFrame(animate);
          };
          requestAnimationFrame(animate);
        }
      },
      { threshold: 0.5 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [value, duration, isNumber]);

  return (
    <span ref={ref} className="tabular-nums">
      {isNumber ? display.toLocaleString() : value}
    </span>
  );
}

// ── Status badge ─────────────────────────────────────────────────────────────
function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Shortlisted: "bg-accent-50 text-accent-700 border-accent-200",
    Review: "bg-primary-50 text-primary-700 border-primary-200",
    Rejected: "bg-red-50 text-red-600 border-red-200",
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${styles[status] || "bg-surface text-muted"}`}>
      {status}
    </span>
  );
}

// ── Score ring ────────────────────────────────────────────────────────────────
function ScoreRing({ score }: { score: number }) {
  const color = score >= 85 ? "#34D399" : score >= 70 ? "#6366F1" : "#FB923C";
  return (
    <div className="relative w-10 h-10">
      <svg viewBox="0 0 36 36" className="w-10 h-10 -rotate-90">
        <circle cx="18" cy="18" r="15" fill="none" stroke="#E2E8F0" strokeWidth="3" />
        <circle
          cx="18" cy="18" r="15" fill="none"
          stroke={color} strokeWidth="3" strokeLinecap="round"
          strokeDasharray={`${(score / 100) * 94.25} 94.25`}
          className="transition-all duration-1000"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-[10px] font-black" style={{ color }}>{score}</span>
      </div>
    </div>
  );
}

// ── Main Dashboard ────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const [activeJob, setActiveJob] = useState("Python Backend Developer");

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-foreground">Recruitment Dashboard</h1>
          <p className="text-muted-foreground text-sm">
            Welcome back, Priya — here&apos;s your hiring pipeline overview.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-accent-50 border border-accent-100">
            <div className="w-2 h-2 rounded-full bg-accent-400 animate-pulse" />
            <span className="text-xs font-semibold text-accent-700">Live Syncing • 43 pending</span>
          </div>
          <select
            className="input py-2 text-sm bg-white w-auto"
            value={activeJob}
            onChange={(e) => setActiveJob(e.target.value)}
          >
            <option>Python Backend Developer</option>
            <option>React Frontend Developer</option>
            <option>DevOps Engineer</option>
            <option>ML Engineer</option>
          </select>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {statsData.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className={`stat-card animate-fade-up`}
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <div className="flex items-center justify-between">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${stat.color}`}>
                  <Icon className="w-4.5 h-4.5" />
                </div>
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                  stat.change.startsWith("+") ? "bg-accent-50 text-accent-700" : "bg-red-50 text-red-500"
                }`}>
                  {stat.change}
                </span>
              </div>
              <div>
                <p className="text-2xl font-black text-foreground">
                  <AnimatedValue value={typeof stat.value === "number" ? stat.value : stat.value} />
                </p>
                <p className="text-xs text-muted mt-0.5">{stat.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Row 1 */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Timeline chart */}
        <div className="lg:col-span-2 card p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-bold text-foreground">Resume Processing Timeline</h3>
              <p className="text-xs text-muted mt-0.5">This week • Daily processed vs shortlisted</p>
            </div>
            <button className="p-2 rounded-lg hover:bg-surface transition-colors">
              <MoreHorizontal className="w-4 h-4 text-muted" />
            </button>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={resumeTimeline} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F3F9" vertical={false} />
              <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "#94A3B8", fontSize: 12 }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: "#94A3B8", fontSize: 12 }} />
              <Tooltip
                contentStyle={{ background: "#fff", border: "1px solid #E2E8F0", borderRadius: 12, fontSize: 12 }}
              />
              <Bar dataKey="processed" name="Processed" fill="#C7D2FE" radius={[4, 4, 0, 0]} />
              <Bar dataKey="shortlisted" name="Shortlisted" fill="#6366F1" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Education pie */}
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-foreground">Education</h3>
              <p className="text-xs text-muted mt-0.5">Distribution</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={160}>
            <PieChart>
              <Pie data={educationDist} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={3} dataKey="value">
                {educationDist.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ background: "#fff", border: "1px solid #E2E8F0", borderRadius: 12, fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="space-y-2 mt-2">
            {educationDist.map((item) => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full" style={{ background: item.color }} />
                  <span className="text-muted-foreground">{item.name}</span>
                </div>
                <span className="font-semibold text-foreground">{item.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Skills bar */}
        <div className="lg:col-span-2 card p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-bold text-foreground">Top Skills Distribution</h3>
              <p className="text-xs text-muted mt-0.5">Across all {1247} resumes</p>
            </div>
            <button className="flex items-center gap-1 text-xs text-primary-500 font-semibold hover:underline">
              View all <ChevronRight className="w-3 h-3" />
            </button>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={skillDistribution} layout="vertical" barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F3F9" horizontal={false} />
              <XAxis type="number" axisLine={false} tickLine={false} tick={{ fill: "#94A3B8", fontSize: 12 }} />
              <YAxis dataKey="skill" type="category" axisLine={false} tickLine={false} tick={{ fill: "#64748B", fontSize: 12 }} width={80} />
              <Tooltip contentStyle={{ background: "#fff", border: "1px solid #E2E8F0", borderRadius: 12, fontSize: 12 }} />
              <Bar dataKey="count" name="Candidates" radius={[0, 4, 4, 0]}>
                {skillDistribution.map((_, i) => (
                  <Cell key={i} fill={`hsl(${245 + i * 8}, 70%, ${65 + i * 2}%)`} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Radar chart */}
        <div className="card p-6">
          <div className="mb-4">
            <h3 className="font-bold text-foreground">Avg. Score Breakdown</h3>
            <p className="text-xs text-muted mt-0.5">All shortlisted candidates</p>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="#E2E8F0" />
              <PolarAngleAxis dataKey="subject" tick={{ fill: "#94A3B8", fontSize: 10 }} />
              <PolarRadiusAxis tick={false} axisLine={false} domain={[0, 100]} />
              <Radar name="Score" dataKey="A" stroke="#6366F1" fill="#6366F1" fillOpacity={0.15} strokeWidth={2} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Top candidates */}
        <div className="lg:col-span-2 card p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-bold text-foreground">Top Ranked Candidates</h3>
              <p className="text-xs text-muted mt-0.5">AI-ranked for {activeJob}</p>
            </div>
            <div className="flex items-center gap-2">
              <button className="flex items-center gap-1 text-xs text-muted hover:text-foreground transition-colors">
                <Filter className="w-3.5 h-3.5" /> Filter
              </button>
              <a href="/dashboard/candidates" className="btn-secondary text-xs py-1.5 px-3">
                View All <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
          <div className="space-y-3">
            {topCandidates.map((c, i) => (
              <div key={c.name} className="flex items-center gap-4 p-3 rounded-xl hover:bg-surface transition-colors cursor-pointer group">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold text-muted w-5">#{i + 1}</span>
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-400 to-purple-500 flex items-center justify-center text-white text-xs font-bold shrink-0">
                    {c.name.charAt(0)}
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-foreground truncate">{c.name}</p>
                    <StatusBadge status={c.status} />
                  </div>
                  <p className="text-xs text-muted truncate">{c.role} • {c.college} • {c.exp}</p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {c.skills.slice(0, 3).map((s) => (
                      <span key={s} className="text-[9px] font-medium px-1.5 py-0.5 rounded-md bg-primary-50 text-primary-600">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
                <ScoreRing score={c.score} />
              </div>
            ))}
          </div>
        </div>

        {/* Hiring funnel */}
        <div className="card p-6">
          <div className="mb-6">
            <h3 className="font-bold text-foreground">Hiring Funnel</h3>
            <p className="text-xs text-muted mt-0.5">Current pipeline progress</p>
          </div>
          <div className="space-y-4">
            {hiringFunnel.map((stage, i) => (
              <div key={stage.stage}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-sm font-medium text-foreground">{stage.stage}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-foreground">{stage.count.toLocaleString()}</span>
                    <span className="text-xs text-muted">({stage.pct}%)</span>
                  </div>
                </div>
                <div className="progress-bar">
                  <div
                    className="progress-fill transition-all duration-700"
                    style={{ width: `${stage.pct}%`, animationDelay: `${i * 100}ms` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* AI insight */}
          <div className="mt-6 p-4 rounded-xl bg-primary-50 border border-primary-100">
            <div className="flex items-center gap-2 mb-2">
              <Brain className="w-4 h-4 text-primary-500" />
              <span className="text-xs font-bold text-primary-600">AI Insight</span>
            </div>
            <p className="text-xs text-primary-700 leading-relaxed">
              Top 7% shortlist rate suggests strong criteria alignment. Consider expanding AWS requirement to include Azure to widen the shortlist by ~12%.
            </p>
          </div>

          {/* Quick actions */}
          <div className="mt-4 space-y-2">
            <button className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl bg-white border border-border text-xs font-semibold text-foreground hover:bg-surface hover:border-primary-200 transition-all">
              <Zap className="w-4 h-4 text-primary-400" />
              Generate Interview Kit
            </button>
            <button className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl bg-white border border-border text-xs font-semibold text-foreground hover:bg-surface hover:border-primary-200 transition-all">
              <FolderSync className="w-4 h-4 text-accent-400" />
              Sync Google Drive
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
