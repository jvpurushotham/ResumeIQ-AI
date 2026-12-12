"use client";

import { useState } from "react";
import {
  Download, FileText, FileSpreadsheet, FileJson,
  Filter, Calendar, CheckCircle, Loader2, Clock, Table2
} from "lucide-react";
import { useJobs, useCandidates } from "@/hooks/useResumeIQ";
import { candidatesAPI } from "@/lib/api";

const EXPORT_FORMATS = [
  {
    id: "csv",
    icon: Table2,
    label: "CSV Spreadsheet",
    desc: "Open in Excel, Google Sheets, or any BI tool",
    color: "bg-green-50 border-green-200 text-green-700",
    badge: "Most Popular",
  },
  {
    id: "json",
    icon: FileJson,
    label: "JSON",
    desc: "Full structured data export for developers",
    color: "bg-blue-50 border-blue-200 text-blue-700",
    badge: "",
  },
  {
    id: "pdf",
    icon: FileText,
    label: "PDF Report",
    desc: "Formatted candidate shortlist for sharing",
    color: "bg-purple-50 border-purple-200 text-purple-700",
    badge: "Coming Soon",
    disabled: true,
  },
];

export default function ExportsPage() {
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [format, setFormat] = useState("csv");
  const [statusFilter, setStatusFilter] = useState("");
  const [minScore, setMinScore] = useState<number | undefined>(undefined);
  const [starred, setStarred] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [lastExport, setLastExport] = useState<string | null>(null);

  const { jobs } = useJobs();
  const { candidates, total } = useCandidates(selectedJobId, {
    status: statusFilter || undefined,
    min_score: minScore,
    starred: starred || undefined,
    page_size: 1,
  });

  const handleExport = async () => {
    if (!selectedJobId) { alert("Please select a job first"); return; }
    setIsExporting(true);
    try {
      if (format === "csv") {
        await candidatesAPI.exportCSV(selectedJobId, {
          status: statusFilter || undefined,
          min_score: minScore,
        });
        setLastExport(new Date().toLocaleTimeString());
      } else if (format === "json") {
        // JSON export: fetch all candidates and download
        const res = await candidatesAPI.list(selectedJobId, {
          status: statusFilter || undefined,
          min_score: minScore,
          page_size: 500,
        });
        const blob = new Blob([JSON.stringify(res.candidates, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `candidates_${selectedJobId}.json`;
        a.click();
        URL.revokeObjectURL(url);
        setLastExport(new Date().toLocaleTimeString());
      }
    } catch (e: any) {
      alert(e.message);
    } finally {
      setIsExporting(false);
    }
  };

  const selectedFormat = EXPORT_FORMATS.find(f => f.id === format);

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Export Data</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Download your candidate data in multiple formats
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Config */}
        <div className="lg:col-span-2 space-y-5">
          {/* Job selector */}
          <div className="card p-5">
            <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
              <Filter className="w-4 h-4 text-primary-500" />
              Export Filters
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="block text-sm font-medium text-foreground mb-1.5">Job Pipeline *</label>
                <select
                  value={selectedJobId || ""}
                  onChange={e => setSelectedJobId(e.target.value)}
                  className="input"
                >
                  <option value="">Select a job…</option>
                  {jobs.map(j => <option key={j.id} value={j.id}>{j.title}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Candidate Status</label>
                <select
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value)}
                  className="input"
                >
                  <option value="">All Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="review">In Review</option>
                  <option value="shortlisted">Shortlisted</option>
                  <option value="interview">Interview</option>
                  <option value="rejected">Rejected</option>
                  <option value="hired">Hired</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">Minimum AI Score</label>
                <input
                  type="number"
                  min={0} max={100}
                  placeholder="e.g. 70"
                  value={minScore ?? ""}
                  onChange={e => setMinScore(e.target.value ? Number(e.target.value) : undefined)}
                  className="input"
                />
              </div>

              <div className="flex items-center gap-3 col-span-2">
                <input
                  type="checkbox"
                  id="starred-only"
                  checked={starred}
                  onChange={e => setStarred(e.target.checked)}
                  className="w-4 h-4 rounded"
                />
                <label htmlFor="starred-only" className="text-sm text-foreground cursor-pointer">
                  Starred candidates only
                </label>
              </div>
            </div>
          </div>

          {/* Format selector */}
          <div className="card p-5">
            <h3 className="font-semibold text-foreground mb-4 flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-primary-500" />
              Export Format
            </h3>
            <div className="grid grid-cols-1 gap-3">
              {EXPORT_FORMATS.map(fmt => {
                const Icon = fmt.icon;
                return (
                  <label
                    key={fmt.id}
                    className={`flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                      format === fmt.id
                        ? "border-primary-400 bg-primary-50"
                        : "border-border bg-white hover:border-primary-200"
                    } ${fmt.disabled ? "opacity-50 cursor-not-allowed" : ""}`}
                  >
                    <input
                      type="radio"
                      value={fmt.id}
                      checked={format === fmt.id}
                      onChange={() => !fmt.disabled && setFormat(fmt.id)}
                      className="w-4 h-4 text-primary-500"
                      disabled={fmt.disabled}
                    />
                    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${fmt.color}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-foreground text-sm">{fmt.label}</span>
                        {fmt.badge && (
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                            fmt.badge === "Coming Soon"
                              ? "bg-gray-100 text-gray-500"
                              : "bg-green-100 text-green-700"
                          }`}>
                            {fmt.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{fmt.desc}</p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Preview + Export */}
        <div className="space-y-5">
          <div className="card p-5">
            <h3 className="font-semibold text-foreground mb-4">Export Preview</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">Job</span>
                <span className="font-medium text-foreground text-right truncate max-w-[160px]">
                  {jobs.find(j => j.id === selectedJobId)?.title || "Not selected"}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">Format</span>
                <span className="font-medium text-foreground">{selectedFormat?.label || "—"}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">Status filter</span>
                <span className="font-medium text-foreground capitalize">{statusFilter || "All"}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="text-muted-foreground">Min score</span>
                <span className="font-medium text-foreground">{minScore ?? "None"}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-muted-foreground">Est. records</span>
                <span className="font-bold text-primary-600">{total}</span>
              </div>
            </div>

            <button
              onClick={handleExport}
              disabled={!selectedJobId || isExporting || total === 0}
              className="btn-primary w-full mt-5 disabled:opacity-50"
            >
              {isExporting
                ? <><Loader2 className="w-4 h-4 animate-spin" /> Exporting…</>
                : <><Download className="w-4 h-4" /> Export {total} Records</>
              }
            </button>

            {lastExport && (
              <div className="mt-3 flex items-center gap-2 text-xs text-green-600 bg-green-50 border border-green-200 rounded-xl p-3">
                <CheckCircle className="w-4 h-4 shrink-0" />
                <span>Last exported at {lastExport}</span>
              </div>
            )}
          </div>

          {/* Included fields */}
          <div className="card p-5">
            <h3 className="font-semibold text-foreground mb-3 text-sm">Included Fields</h3>
            <ul className="space-y-1.5 text-xs text-muted-foreground">
              {[
                "Rank", "Full Name", "Email", "Phone", "Location",
                "Current Title", "Company", "Experience (years)",
                "Education", "College", "CGPA",
                "AI Score", "Skills Score", "Experience Score",
                "ATS Score", "Education Score",
                "Skills (all)", "Status", "Starred",
                "LinkedIn URL", "GitHub URL", "AI Summary",
              ].map(field => (
                <li key={field} className="flex items-center gap-2">
                  <CheckCircle className="w-3 h-3 text-green-500 shrink-0" />
                  {field}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
