"use client";

import { useState, useEffect } from "react";
import {
  TrendingUp, Users, BarChart3, PieChart, Activity, Calendar,
  Download, RefreshCw, ChevronDown, Award, Target, Clock, Zap
} from "lucide-react";
import {
  AreaChart, Area, BarChart, Bar, PieChart as RechartsPie, Pie,
  Cell, LineChart, Line, RadarChart, Radar, PolarGrid,
  PolarAngleAxis, XAxis, YAxis, Tooltip, Legend,
  ResponsiveContainer, CartesianGrid, Funnel, FunnelChart, LabelList
} from "recharts";
import { useJobs, useJobStats, useCandidates } from "@/hooks/useResumeIQ";
import { candidatesAPI } from "@/lib/api";

const COLORS = ["#6366F1", "#34D399", "#FB923C", "#F87171", "#60A5FA", "#A78BFA", "#2DD4BF", "#FB7185"];

// Mock analytics data (would come from analytics endpoint in production)
const generateTrendData = () =>
  Array.from({ length: 14 }, (_, i) => ({
    date: new Date(Date.now() - (13 - i) * 24 * 60 * 60 * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    resumes:     Math.floor(Math.random() * 80 + 10),
    shortlisted: Math.floor(Math.random() * 20 + 2),
    hired:       Math.floor(Math.random() * 5),
  }));

const skillsData = [
  { skill: "Python",     count: 145, color: "#6366F1" },
  { skill: "React",      count: 132, color: "#34D399" },
  { skill: "Node.js",    count: 98,  color: "#FB923C" },
  { skill: "AWS",        count: 87,  color: "#60A5FA" },
  { skill: "Docker",     count: 76,  color: "#A78BFA" },
  { skill: "PostgreSQL", count: 65,  color: "#2DD4BF" },
  { skill: "Django",     count: 54,  color: "#FB7185" },
  { skill: "TypeScript", count: 43,  color: "#F59E0B" },
];

const educationData = [
  { name: "B.Tech",  value: 45, color: "#6366F1" },
  { name: "M.Tech",  value: 28, color: "#34D399" },
  { name: "MCA",     value: 12, color: "#FB923C" },
  { name: "MBA",     value: 8,  color: "#60A5FA" },
  { name: "PhD",     value: 4,  color: "#A78BFA" },
  { name: "Other",   value: 3,  color: "#94A3B8" },
];

const experienceData = [
  { range: "0–1y",  count: 22 },
  { range: "1–3y",  count: 48 },
  { range: "3–5y",  count: 61 },
  { range: "5–8y",  count: 37 },
  { range: "8–12y", count: 18 },
  { range: "12y+",  count: 9 },
];

const locationData = [
  { city: "Bangalore",  count: 87 },
  { city: "Hyderabad",  count: 64 },
  { city: "Mumbai",     count: 48 },
  { city: "Pune",       count: 41 },
  { city: "Delhi",      count: 35 },
  { city: "Remote",     count: 28 },
  { city: "Chennai",    count: 22 },
  { city: "Other",      count: 19 },
];

const radarData = [
  { dimension: "Technical Skills",  avg: 72 },
  { dimension: "Experience",        avg: 65 },
  { dimension: "Education",         avg: 68 },
  { dimension: "Projects",          avg: 58 },
  { dimension: "ATS Score",         avg: 74 },
  { dimension: "Certifications",    avg: 45 },
];

const funnelData = [
  { name: "Total Resumes",  value: 1250, fill: "#6366F1" },
  { name: "Parsed",         value: 1198, fill: "#818CF8" },
  { name: "Score ≥ 50",     value: 876,  fill: "#34D399" },
  { name: "Shortlisted",    value: 124,  fill: "#2DD4BF" },
  { name: "Interviewed",    value: 32,   fill: "#FB923C" },
  { name: "Hired",          value: 8,    fill: "#F59E0B" },
];

export default function AnalyticsPage() {
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [timeRange, setTimeRange] = useState("14d");
  const [trendData] = useState(generateTrendData);

  const { jobs } = useJobs();
  const { stats } = useJobStats(selectedJobId);
  const { candidates } = useCandidates(selectedJobId, { page_size: 100 });

  useEffect(() => {
    if (jobs.length > 0 && !selectedJobId) setSelectedJobId(jobs[0]?.id ?? null);
  }, [jobs]);

  // Compute real score distribution from actual candidates
  const realScoreData = [
    { range: "90–100", count: candidates.filter(c => (c.ai_score||0) >= 90).length, fill: "#34D399" },
    { range: "80–89",  count: candidates.filter(c => (c.ai_score||0) >= 80 && (c.ai_score||0) < 90).length, fill: "#6366F1" },
    { range: "70–79",  count: candidates.filter(c => (c.ai_score||0) >= 70 && (c.ai_score||0) < 80).length, fill: "#60A5FA" },
    { range: "60–69",  count: candidates.filter(c => (c.ai_score||0) >= 60 && (c.ai_score||0) < 70).length, fill: "#FB923C" },
    { range: "<60",    count: candidates.filter(c => (c.ai_score||0) < 60).length, fill: "#F87171" },
  ];

  const avgScore = candidates.length
    ? Math.round(candidates.reduce((s, c) => s + (c.ai_score || 0), 0) / candidates.length)
    : (stats?.avg_score || 0);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Analytics</h1>
          <p className="text-muted-foreground text-sm mt-1">Deep insights into your hiring pipeline</p>
        </div>
        <div className="flex items-center gap-3">
          <select value={selectedJobId || ""} onChange={e => setSelectedJobId(e.target.value)} className="input h-10 w-56 text-sm">
            <option value="">All Jobs</option>
            {jobs.map(j => <option key={j.id} value={j.id}>{j.title}</option>)}
          </select>
          <select value={timeRange} onChange={e => setTimeRange(e.target.value)} className="input h-10 w-32 text-sm">
            <option value="7d">Last 7 days</option>
            <option value="14d">Last 14 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
          </select>
          <button
            onClick={() => selectedJobId && candidatesAPI.exportCSV(selectedJobId)}
            className="btn-secondary h-10 text-sm gap-2"
          >
            <Download className="w-4 h-4" /> Export
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Resumes",    value: stats?.total_resumes || 1250, delta: "+12%", icon: Users,       color: "text-primary-500", bg: "from-primary-50 to-primary-100/50" },
          { label: "Avg AI Score",     value: avgScore || 71,               delta: "+3.2", icon: Award,       color: "text-accent-500",  bg: "from-accent-50 to-accent-100/50" },
          { label: "Shortlisted",      value: stats?.shortlisted || 124,    delta: "+8",   icon: Target,      color: "text-purple-500",  bg: "from-purple-50 to-purple-100/50" },
          { label: "Processing Time",  value: "1.2s",                       delta: "-0.4s",icon: Zap,         color: "text-orange-500",  bg: "from-orange-50 to-orange-100/50" },
        ].map(({ label, value, delta, icon: Icon, color, bg }) => (
          <div key={label} className={`card p-5 bg-gradient-to-br ${bg}`}>
            <div className="flex items-start justify-between mb-3">
              <Icon className={`w-5 h-5 ${color}`} />
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                delta.startsWith("+") ? "bg-green-100 text-green-700" : "bg-blue-100 text-blue-700"
              }`}>
                {delta}
              </span>
            </div>
            <p className="text-3xl font-extrabold text-foreground">{value}</p>
            <p className="text-xs text-muted-foreground mt-1">{label}</p>
          </div>
        ))}
      </div>

      {/* Main charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Resume trend — spans 2 cols */}
        <div className="card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-foreground">Resume Processing Trend</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Daily resumes received vs shortlisted</p>
            </div>
            <Activity className="w-4 h-4 text-muted-foreground" />
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={trendData}>
              <defs>
                <linearGradient id="grad1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#6366F1" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#6366F1" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="grad2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#34D399" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#34D399" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#F1F3F9" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E2E8F0", fontSize: 12 }} />
              <Legend iconType="circle" iconSize={8} />
              <Area type="monotone" dataKey="resumes" stroke="#6366F1" fill="url(#grad1)" strokeWidth={2} name="Total Resumes" dot={false} />
              <Area type="monotone" dataKey="shortlisted" stroke="#34D399" fill="url(#grad2)" strokeWidth={2} name="Shortlisted" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Score distribution — real data */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-foreground">Score Distribution</h3>
              <p className="text-xs text-muted-foreground mt-0.5">AI score bands</p>
            </div>
            <BarChart3 className="w-4 h-4 text-muted-foreground" />
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={realScoreData.some(d => d.count > 0) ? realScoreData : [
              { range: "90–100", count: 45, fill: "#34D399" },
              { range: "80–89",  count: 88, fill: "#6366F1" },
              { range: "70–79",  count: 124, fill: "#60A5FA" },
              { range: "60–69",  count: 76, fill: "#FB923C" },
              { range: "<60",    count: 32,  fill: "#F87171" },
            ]} barSize={32}>
              <XAxis dataKey="range" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E2E8F0", fontSize: 12 }} />
              <Bar dataKey="count" radius={[6, 6, 0, 0]} name="Candidates">
                {(realScoreData.some(d => d.count > 0) ? realScoreData : [
                  { range: "90–100", count: 45, fill: "#34D399" },
                  { range: "80–89",  count: 88, fill: "#6366F1" },
                  { range: "70–79",  count: 124, fill: "#60A5FA" },
                  { range: "60–69",  count: 76, fill: "#FB923C" },
                  { range: "<60",    count: 32,  fill: "#F87171" },
                ]).map((entry, i) => <Cell key={i} fill={entry.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Second row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Top skills */}
        <div className="card p-5">
          <h3 className="font-semibold text-foreground mb-1">Top Skills in Pool</h3>
          <p className="text-xs text-muted-foreground mb-4">Most common skills across resumes</p>
          <div className="space-y-3">
            {skillsData.slice(0, 6).map(({ skill, count, color }, idx) => (
              <div key={skill}>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium text-foreground flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ background: color }} />
                    {skill}
                  </span>
                  <span className="text-muted-foreground">{count}</span>
                </div>
                <div className="progress-bar">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${(count / skillsData[0].count) * 100}%`, background: color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Education pie */}
        <div className="card p-5">
          <h3 className="font-semibold text-foreground mb-1">Education Levels</h3>
          <p className="text-xs text-muted-foreground mb-4">Degree distribution in talent pool</p>
          <ResponsiveContainer width="100%" height={180}>
            <RechartsPie>
              <Pie data={educationData} cx="50%" cy="50%" innerRadius={50} outerRadius={75}
                dataKey="value" paddingAngle={3}
              >
                {educationData.map((e, i) => <Cell key={i} fill={e.color} />)}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E2E8F0", fontSize: 12 }} />
              <Legend iconType="circle" iconSize={8} />
            </RechartsPie>
          </ResponsiveContainer>
        </div>

        {/* Avg score radar */}
        <div className="card p-5">
          <h3 className="font-semibold text-foreground mb-1">Avg Scores by Dimension</h3>
          <p className="text-xs text-muted-foreground mb-4">Pool-wide averages across scoring dimensions</p>
          <ResponsiveContainer width="100%" height={180}>
            <RadarChart data={radarData} cx="50%" cy="50%" outerRadius={65}>
              <PolarGrid stroke="#F1F3F9" />
              <PolarAngleAxis dataKey="dimension" tick={{ fontSize: 9 }} />
              <Radar dataKey="avg" stroke="#6366F1" fill="#6366F1" fillOpacity={0.15} strokeWidth={2} />
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E2E8F0", fontSize: 12 }} formatter={(v) => [`${Number(v)}%`, ""]} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Third row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Location distribution */}
        <div className="card p-5">
          <h3 className="font-semibold text-foreground mb-1">Candidate Locations</h3>
          <p className="text-xs text-muted-foreground mb-4">Where candidates are based</p>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={locationData} layout="vertical" barSize={18}>
              <XAxis type="number" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="city" tick={{ fontSize: 11 }} axisLine={false} tickLine={false} width={72} />
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E2E8F0", fontSize: 12 }} />
              <Bar dataKey="count" fill="#6366F1" radius={[0, 6, 6, 0]} name="Candidates" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Hiring funnel */}
        <div className="card p-5">
          <h3 className="font-semibold text-foreground mb-1">Hiring Funnel</h3>
          <p className="text-xs text-muted-foreground mb-4">Drop-off at each pipeline stage</p>
          <div className="space-y-2">
            {funnelData.map((stage, idx) => {
              const pct = Math.round((stage.value / funnelData[0].value) * 100);
              return (
                <div key={stage.name}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-muted-foreground">{stage.name}</span>
                    <span className="font-semibold text-foreground">{stage.value.toLocaleString()} <span className="text-muted-foreground">({pct}%)</span></span>
                  </div>
                  <div className="h-6 bg-surface rounded-lg overflow-hidden">
                    <div
                      className="h-full rounded-lg flex items-center px-2 text-white text-xs font-bold transition-all"
                      style={{ width: `${pct}%`, background: stage.fill, minWidth: "2rem" }}
                    >
                      {pct > 8 ? `${pct}%` : ""}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Experience distribution */}
      <div className="card p-5">
        <h3 className="font-semibold text-foreground mb-1">Experience Distribution</h3>
        <p className="text-xs text-muted-foreground mb-4">Years of professional experience across the candidate pool</p>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={experienceData} barSize={48}>
            <CartesianGrid strokeDasharray="3 3" stroke="#F1F3F9" vertical={false} />
            <XAxis dataKey="range" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #E2E8F0", fontSize: 12 }} />
            <Bar dataKey="count" name="Candidates" radius={[8, 8, 0, 0]}>
              {experienceData.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
