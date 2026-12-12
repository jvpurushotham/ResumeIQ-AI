"use client";

import { useState, useCallback } from "react";
import {
  Search, Filter, LayoutGrid, LayoutList, Star, Download,
  ChevronDown, SortAsc, SortDesc, RefreshCw, Users, TrendingUp,
  CheckCircle, XCircle, Clock, MessageSquare, Loader2, Briefcase
} from "lucide-react";
import { useCandidates, useJobs, useJobStats } from "@/hooks/useResumeIQ";
import { candidatesAPI, Candidate } from "@/lib/api";
import {
  CandidateCard, CardSkeleton, EmptyState, ScoreRing, StatusBadge, PercentileBand, ScorePill
} from "@/components/dashboard/CandidateCard";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell
} from "recharts";

const STATUS_OPTIONS = [
  { value: "", label: "All Statuses" },
  { value: "pending", label: "Pending" },
  { value: "review", label: "In Review" },
  { value: "shortlisted", label: "Shortlisted" },
  { value: "interview", label: "Interview" },
  { value: "rejected", label: "Rejected" },
  { value: "hired", label: "Hired" },
];

const SORT_OPTIONS = [
  { value: "ai_score", label: "AI Score" },
  { value: "total_experience_years", label: "Experience" },
  { value: "full_name", label: "Name" },
  { value: "created_at", label: "Date Added" },
];

const SCORE_BANDS = [
  { label: "Top 5%",  min: 85, color: "#34D399" },
  { label: "Top 10%", min: 75, color: "#6366F1" },
  { label: "Top 25%", min: 60, color: "#60A5FA" },
  { label: "All",     min: 0,  color: "#94A3B8" },
];

export default function CandidatesPage() {
  const [view, setView] = useState<"grid" | "list">("grid");
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [activeBand, setActiveBand] = useState("All");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkStatus, setBulkStatus] = useState("");
  const [isBulkUpdating, setIsBulkUpdating] = useState(false);

  // Filters
  const [filters, setFilters] = useState({
    search: "",
    status: "",
    min_score: undefined as number | undefined,
    sort_by: "ai_score",
    sort_dir: "desc",
    page: 1,
    page_size: 20,
  });

  const { jobs, isLoading: jobsLoading } = useJobs();
  const { stats } = useJobStats(selectedJobId);

  // Auto-select first job
  if (jobs.length > 0 && !selectedJobId) setSelectedJobId(jobs[0]?.id ?? null);

  const activeMinScore = SCORE_BANDS.find(b => b.label === activeBand)?.min || 0;
  const { candidates, total, hasNext, isLoading, refetch, updateCandidate, toggleStar } =
    useCandidates(selectedJobId, {
      ...filters,
      min_score: activeBand !== "All" ? activeMinScore : filters.min_score,
    });

  const handleFilterChange = (key: string, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }));
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const selectAll = () => setSelectedIds(new Set(candidates.map(c => c.id)));
  const clearSelection = () => setSelectedIds(new Set());

  const handleBulkUpdate = async () => {
    if (!bulkStatus || !selectedIds.size) return;
    setIsBulkUpdating(true);
    try {
      await candidatesAPI.bulkUpdateStatus(Array.from(selectedIds), bulkStatus);
      clearSelection();
      refetch();
    } finally {
      setIsBulkUpdating(false);
    }
  };

  const scoreDistribution = [
    { range: "90-100", count: candidates.filter(c => (c.ai_score||0) >= 90).length, color: "#34D399" },
    { range: "80-89",  count: candidates.filter(c => (c.ai_score||0) >= 80 && (c.ai_score||0) < 90).length, color: "#6366F1" },
    { range: "70-79",  count: candidates.filter(c => (c.ai_score||0) >= 70 && (c.ai_score||0) < 80).length, color: "#60A5FA" },
    { range: "60-69",  count: candidates.filter(c => (c.ai_score||0) >= 60 && (c.ai_score||0) < 70).length, color: "#FB923C" },
    { range: "<60",    count: candidates.filter(c => (c.ai_score||0) < 60).length, color: "#F87171" },
  ];

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Candidates</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {total > 0 ? `${total} candidates across all jobs` : "No candidates yet — upload resumes to get started"}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={refetch} className="btn-ghost h-9 w-9 p-0">
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={() => selectedJobId && candidatesAPI.exportCSV(selectedJobId, { status: filters.status, min_score: filters.min_score })}
            disabled={!selectedJobId}
            className="btn-secondary text-sm h-9 gap-2"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
        </div>
      </div>

      {/* Job Selector + Stats */}
      <div className="flex gap-4 flex-wrap">
        <select
          value={selectedJobId || ""}
          onChange={e => setSelectedJobId(e.target.value)}
          className="input h-10 w-64 text-sm"
        >
          <option value="">All Jobs</option>
          {jobs.map(j => <option key={j.id} value={j.id}>{j.title}</option>)}
        </select>

        {stats && (
          <div className="flex gap-3 flex-wrap">
            {[
              { label: "Total Resumes", value: stats.total_resumes, icon: Users, color: "text-primary-500" },
              { label: "Processed",     value: stats.processed,     icon: CheckCircle, color: "text-accent-500" },
              { label: "Shortlisted",   value: stats.shortlisted,   icon: TrendingUp,  color: "text-purple-500" },
              { label: "Avg Score",     value: `${stats.avg_score}`, icon: Briefcase, color: "text-orange-500" },
            ].map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="flex items-center gap-2 bg-white border border-border rounded-xl px-4 py-2 text-sm">
                <Icon className={`w-4 h-4 ${color}`} />
                <span className="font-bold text-foreground">{value}</span>
                <span className="text-muted-foreground">{label}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Score band filters */}
      <div className="flex gap-2">
        {SCORE_BANDS.map(band => (
          <button
            key={band.label}
            onClick={() => setActiveBand(band.label)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all border ${
              activeBand === band.label
                ? "border-transparent text-white shadow-md"
                : "border-border bg-white text-muted-foreground hover:border-primary-200"
            }`}
            style={activeBand === band.label ? { background: band.color } : {}}
          >
            {band.label}
          </button>
        ))}
      </div>

      {/* Search + Filters toolbar */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search by name, email, title, company…"
            value={filters.search}
            onChange={e => handleFilterChange("search", e.target.value)}
            className="input pl-10 h-10 text-sm w-full"
          />
        </div>

        <select
          value={filters.status}
          onChange={e => handleFilterChange("status", e.target.value)}
          className="input h-10 w-40 text-sm"
        >
          {STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>

        <select
          value={filters.sort_by}
          onChange={e => handleFilterChange("sort_by", e.target.value)}
          className="input h-10 w-40 text-sm"
        >
          {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>Sort: {o.label}</option>)}
        </select>

        <button
          onClick={() => handleFilterChange("sort_dir", filters.sort_dir === "desc" ? "asc" : "desc")}
          className="btn-ghost h-10 w-10 p-0"
          title="Toggle sort direction"
        >
          {filters.sort_dir === "desc" ? <SortDesc className="w-4 h-4" /> : <SortAsc className="w-4 h-4" />}
        </button>

        <div className="flex bg-surface rounded-xl border border-border p-0.5">
          <button
            onClick={() => setView("grid")}
            className={`p-2 rounded-lg transition-colors ${view === "grid" ? "bg-white shadow-sm text-primary-600" : "text-muted-foreground"}`}
          >
            <LayoutGrid className="w-4 h-4" />
          </button>
          <button
            onClick={() => setView("list")}
            className={`p-2 rounded-lg transition-colors ${view === "list" ? "bg-white shadow-sm text-primary-600" : "text-muted-foreground"}`}
          >
            <LayoutList className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bulk actions bar */}
      {selectedIds.size > 0 && (
        <div className="bg-primary-50 border border-primary-200 rounded-xl p-3 flex items-center gap-4">
          <span className="text-sm font-semibold text-primary-700">
            {selectedIds.size} selected
          </span>
          <select
            value={bulkStatus}
            onChange={e => setBulkStatus(e.target.value)}
            className="input h-8 text-xs w-36"
          >
            <option value="">Change status…</option>
            {STATUS_OPTIONS.slice(1).map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <button
            onClick={handleBulkUpdate}
            disabled={!bulkStatus || isBulkUpdating}
            className="btn-primary h-8 text-xs disabled:opacity-50"
          >
            {isBulkUpdating ? <Loader2 className="w-3 h-3 animate-spin" /> : "Apply"}
          </button>
          <button onClick={clearSelection} className="btn-ghost h-8 text-xs ml-auto">
            Clear selection
          </button>
        </div>
      )}

      {/* Score distribution mini chart */}
      {candidates.length > 3 && (
        <div className="card p-4">
          <p className="text-xs font-semibold text-muted-foreground mb-3">Score Distribution</p>
          <ResponsiveContainer width="100%" height={60}>
            <BarChart data={scoreDistribution} barCategoryGap="20%">
              <XAxis dataKey="range" tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ borderRadius: 8, border: "1px solid #E2E8F0", fontSize: 12 }}
                formatter={(v) => [`${Number(v)} candidates`, ""]}
              />
              <Bar dataKey="count" radius={4}>
                {scoreDistribution.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Candidates grid/list */}
      {isLoading ? (
        <div className={view === "grid" ? "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4" : "space-y-3"}>
          <CardSkeleton count={6} />
        </div>
      ) : candidates.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No candidates found"
          description={filters.search || filters.status ? "Try adjusting your filters." : "Upload resumes and run AI screening to see candidates here."}
          action={
            <a href="/dashboard/resumes" className="btn-primary text-sm">
              Upload Resumes
            </a>
          }
        />
      ) : view === "grid" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {candidates.map((c, idx) => (
            <div key={c.id} className="relative">
              {/* Checkbox */}
              <div className="absolute top-3 left-3 z-10">
                <input
                  type="checkbox"
                  checked={selectedIds.has(c.id)}
                  onChange={() => toggleSelect(c.id)}
                  onClick={e => e.stopPropagation()}
                  className="w-4 h-4 rounded border-gray-300 text-primary-500 cursor-pointer"
                />
              </div>
              <CandidateCard
                candidate={c}
                rank={filters.sort_by === "ai_score" ? idx + 1 : undefined}
                onStar={toggleStar}
                onStatusChange={(id, status) => updateCandidate(id, { status })}
                className="pl-8"
              />
            </div>
          ))}
        </div>
      ) : (
        /* List view */
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-surface border-b border-border">
              <tr>
                <th className="w-8 p-3">
                  <input type="checkbox" onChange={e => e.target.checked ? selectAll() : clearSelection()} className="w-4 h-4 rounded" />
                </th>
                <th className="text-left p-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Candidate</th>
                <th className="text-left p-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Score</th>
                <th className="text-left p-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Experience</th>
                <th className="text-left p-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Skills</th>
                <th className="text-left p-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Status</th>
                <th className="text-left p-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Band</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {candidates.map((c, idx) => (
                <tr key={c.id} className="hover:bg-surface/50 transition-colors group">
                  <td className="p-3">
                    <input type="checkbox" checked={selectedIds.has(c.id)} onChange={() => toggleSelect(c.id)} className="w-4 h-4 rounded" />
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-primary-gradient flex items-center justify-center text-white text-xs font-bold shrink-0">
                        {(c.full_name || "??").split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)}
                      </div>
                      <div>
                        <p className="font-semibold text-foreground">{c.full_name || "Unknown"}</p>
                        <p className="text-xs text-muted-foreground">{c.current_title}{c.current_company ? ` · ${c.current_company}` : ""}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <ScoreRing score={c.ai_score || 0} size={36} strokeWidth={3} />
                      <ScorePill score={c.ai_score || 0} />
                    </div>
                  </td>
                  <td className="p-3 text-muted-foreground">
                    {c.total_experience_years != null ? `${c.total_experience_years}y` : "—"}
                  </td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-1">
                      {(c.skills || []).slice(0, 3).map(s => (
                        <span key={s} className="chip text-xs py-0 px-1.5">{s}</span>
                      ))}
                      {(c.skills || []).length > 3 && (
                        <span className="text-xs text-muted-foreground">+{(c.skills || []).length - 3}</span>
                      )}
                    </div>
                  </td>
                  <td className="p-3">
                    <select
                      value={c.status}
                      onChange={e => { e.stopPropagation(); updateCandidate(c.id, { status: e.target.value }); }}
                      onClick={e => e.stopPropagation()}
                      className="text-xs border border-border rounded-lg px-2 py-1 bg-white cursor-pointer"
                    >
                      {STATUS_OPTIONS.slice(1).map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  </td>
                  <td className="p-3">
                    <PercentileBand percentile={c.percentile} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {total > filters.page_size && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Showing {((filters.page - 1) * filters.page_size) + 1}–{Math.min(filters.page * filters.page_size, total)} of {total}
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => handleFilterChange("page", filters.page - 1)}
              disabled={filters.page === 1}
              className="btn-secondary h-9 text-sm disabled:opacity-40"
            >
              ← Previous
            </button>
            <button
              onClick={() => handleFilterChange("page", filters.page + 1)}
              disabled={!hasNext}
              className="btn-secondary h-9 text-sm disabled:opacity-40"
            >
              Next →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
