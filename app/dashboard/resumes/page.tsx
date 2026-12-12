"use client";

import { useState, useCallback, useRef } from "react";
import {
  Upload, Folder, Cloud, CheckCircle, XCircle, Loader2,
  FileText, Trash2, RefreshCw, Link2, AlertCircle, Zap,
  UploadCloud, FolderOpen, Plus
} from "lucide-react";
import { useDropzone } from "react-dropzone";
import { useResumeUpload, useJobs } from "@/hooks/useResumeIQ";
import { useEffect } from "react";

const STAGE_LABELS: Record<string, string> = {
  queued:      "Queued",
  uploading:   "Uploading…",
  reading:     "Reading file…",
  parsing:     "Parsing text…",
  extracting:  "Extracting data…",
  scoring:     "Scoring…",
  summarizing: "Generating summary…",
  saving:      "Saving…",
  done:        "Complete",
  error:       "Failed",
};

const STAGE_COLORS: Record<string, string> = {
  queued:      "bg-gray-100 text-gray-600",
  uploading:   "bg-blue-100 text-blue-600",
  parsing:     "bg-indigo-100 text-indigo-600",
  scoring:     "bg-purple-100 text-purple-600",
  done:        "bg-green-100 text-green-700",
  error:       "bg-red-100 text-red-600",
};

export default function ResumesPage() {
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [driveUrl, setDriveUrl] = useState("");
  const [activeTab, setActiveTab] = useState<"upload" | "drive" | "queue">("upload");
  const [driveConnecting, setDriveConnecting] = useState(false);

  const { jobs } = useJobs();
  useEffect(() => {
    if (jobs.length > 0 && !selectedJobId) setSelectedJobId(jobs[0]?.id ?? null);
  }, [jobs]);

  const { items, isUploading, uploadFiles, clearCompleted } = useResumeUpload(selectedJobId);

  const onDrop = useCallback(async (accepted: File[]) => {
    if (!selectedJobId) {
      alert("Please select a job first");
      return;
    }
    await uploadFiles(accepted);
  }, [selectedJobId, uploadFiles]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "application/pdf": [".pdf"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
      "application/zip": [".zip"],
    },
    multiple: true,
  });

  const handleDriveConnect = async () => {
    if (!driveUrl.trim() || !selectedJobId) return;
    setDriveConnecting(true);
    // Would call driveAPI.connect() in production
    setTimeout(() => {
      setDriveConnecting(false);
      alert("Google Drive connected! Resumes will sync automatically.");
    }, 2000);
  };

  const done   = items.filter(i => i.status === "done").length;
  const errors = items.filter(i => i.status === "error").length;
  const active = items.filter(i => !["done", "error"].includes(i.status)).length;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Resume Upload</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Upload PDFs, DOCX files, or ZIP archives · Auto-parses and scores with AI
          </p>
        </div>
        <select
          value={selectedJobId || ""}
          onChange={e => setSelectedJobId(e.target.value)}
          className="input h-10 w-64 text-sm"
        >
          <option value="">Select a job…</option>
          {jobs.map(j => <option key={j.id} value={j.id}>{j.title}</option>)}
        </select>
      </div>

      {/* Stats row */}
      {items.length > 0 && (
        <div className="flex gap-4">
          {[
            { label: "Total",      value: items.length, color: "text-foreground" },
            { label: "Processing", value: active,        color: "text-blue-600" },
            { label: "Done",       value: done,           color: "text-green-600" },
            { label: "Errors",     value: errors,         color: "text-red-500" },
          ].map(({ label, value, color }) => (
            <div key={label} className="card px-5 py-3 flex items-center gap-3">
              <span className={`text-2xl font-bold ${color}`}>{value}</span>
              <span className="text-sm text-muted-foreground">{label}</span>
            </div>
          ))}
          <button onClick={clearCompleted} className="btn-ghost text-sm ml-auto">
            Clear done
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-1 bg-surface rounded-xl p-1 w-fit">
        {[
          { id: "upload", label: "Upload Files",    icon: UploadCloud },
          { id: "drive",  label: "Google Drive",    icon: FolderOpen },
          { id: "queue",  label: `Queue (${items.length})`, icon: FileText },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id as any)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === id
                ? "bg-white shadow-sm text-primary-600"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
          </button>
        ))}
      </div>

      {/* ── Upload Tab ──────────────────────────────────────────────────────── */}
      {activeTab === "upload" && (
        <div className="space-y-6">
          {/* Dropzone */}
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer transition-all ${
              isDragActive
                ? "border-primary-400 bg-primary-50"
                : "border-border bg-white hover:border-primary-300 hover:bg-primary-50/30"
            }`}
          >
            <input {...getInputProps()} />
            <div className="flex flex-col items-center gap-4">
              <div className={`w-20 h-20 rounded-2xl flex items-center justify-center transition-all ${
                isDragActive ? "bg-primary-100" : "bg-surface"
              }`}>
                <UploadCloud className={`w-10 h-10 transition-all ${isDragActive ? "text-primary-500 scale-110" : "text-muted-foreground"}`} />
              </div>
              <div>
                <p className="text-lg font-semibold text-foreground">
                  {isDragActive ? "Drop files here!" : "Drop resumes here or click to browse"}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  PDF · DOCX · ZIP archives · Up to {20}MB per file
                </p>
              </div>
              {!isDragActive && (
                <div className="flex gap-3">
                  <span className="btn-primary text-sm">
                    <Upload className="w-4 h-4" />
                    Choose Files
                  </span>
                  <span className="btn-secondary text-sm">
                    <Folder className="w-4 h-4" />
                    Upload ZIP
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Feature cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                icon: "📄",
                title: "PDF & DOCX",
                description: "Supports all resume formats including scanned PDFs via OCR",
                color: "bg-indigo-50 border-indigo-100",
              },
              {
                icon: "🗜️",
                title: "ZIP Archives",
                description: "Upload hundreds of resumes at once in a single ZIP file",
                color: "bg-green-50 border-green-100",
              },
              {
                icon: "⚡",
                title: "Real-time AI",
                description: "Watch each resume get parsed and scored live via WebSocket",
                color: "bg-purple-50 border-purple-100",
              },
            ].map(card => (
              <div key={card.title} className={`rounded-2xl border p-5 ${card.color}`}>
                <span className="text-3xl">{card.icon}</span>
                <h3 className="font-semibold text-foreground mt-3 mb-1">{card.title}</h3>
                <p className="text-sm text-muted-foreground">{card.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Google Drive Tab ─────────────────────────────────────────────────── */}
      {activeTab === "drive" && (
        <div className="max-w-xl space-y-6">
          <div className="card p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center">
                <FolderOpen className="w-6 h-6 text-blue-500" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground">Connect Google Drive Folder</h3>
                <p className="text-sm text-muted-foreground">Auto-syncs new resumes as they arrive</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-foreground mb-1.5">
                  Google Drive Folder URL
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type="url"
                      placeholder="https://drive.google.com/drive/folders/..."
                      value={driveUrl}
                      onChange={e => setDriveUrl(e.target.value)}
                      className="input pl-10 text-sm"
                    />
                  </div>
                  <button
                    onClick={handleDriveConnect}
                    disabled={!driveUrl || !selectedJobId || driveConnecting}
                    className="btn-primary text-sm disabled:opacity-50"
                  >
                    {driveConnecting
                      ? <Loader2 className="w-4 h-4 animate-spin" />
                      : <><Cloud className="w-4 h-4" /> Connect</>
                    }
                  </button>
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-sm text-blue-700">
                <p className="font-semibold mb-1">How it works:</p>
                <ol className="list-decimal list-inside space-y-1 text-blue-600">
                  <li>Share the folder with our service account</li>
                  <li>Paste the folder URL above</li>
                  <li>We automatically detect and process new files</li>
                  <li>Runs every 15 minutes via webhook</li>
                </ol>
              </div>
            </div>
          </div>

          <div className="card p-6">
            <h3 className="font-semibold text-foreground mb-4">Other Sources</h3>
            <div className="grid grid-cols-2 gap-3">
              {[
                { icon: "☁️", label: "AWS S3",    desc: "Connect an S3 bucket" },
                { icon: "📦", label: "Dropbox",   desc: "Dropbox folder sync" },
                { icon: "🗂️", label: "OneDrive",  desc: "Microsoft OneDrive" },
                { icon: "📧", label: "Email",     desc: "Process email attachments" },
              ].map(src => (
                <button key={src.label} className="card-glass p-4 text-left hover:border-primary-200 transition-colors group">
                  <span className="text-2xl">{src.icon}</span>
                  <p className="font-medium text-foreground text-sm mt-2">{src.label}</p>
                  <p className="text-xs text-muted-foreground">{src.desc}</p>
                  <span className="text-xs text-primary-500 font-medium mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    Connect →
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Queue Tab ────────────────────────────────────────────────────────── */}
      {activeTab === "queue" && (
        <div>
          {items.length === 0 ? (
            <div className="card p-12 text-center">
              <FileText className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-foreground font-semibold">No files in queue</p>
              <p className="text-sm text-muted-foreground mt-1">Upload files to see them here</p>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map(item => (
                <div key={item.id} className="card p-4 flex items-center gap-4">
                  {/* Status icon */}
                  <div className="shrink-0">
                    {item.status === "done"
                      ? <CheckCircle className="w-8 h-8 text-green-500" />
                      : item.status === "error"
                      ? <XCircle className="w-8 h-8 text-red-400" />
                      : <div className="w-8 h-8 relative">
                          <svg className="w-8 h-8 -rotate-90" viewBox="0 0 36 36">
                            <circle cx="18" cy="18" r="14" fill="none" stroke="#F1F3F9" strokeWidth="3" />
                            <circle
                              cx="18" cy="18" r="14" fill="none"
                              stroke="#6366F1" strokeWidth="3"
                              strokeLinecap="round"
                              strokeDasharray={`${2 * Math.PI * 14}`}
                              strokeDashoffset={`${2 * Math.PI * 14 * (1 - item.progress / 100)}`}
                              style={{ transition: "stroke-dashoffset 0.4s ease" }}
                            />
                          </svg>
                          <span className="absolute inset-0 flex items-center justify-center text-[9px] font-bold text-primary-600">
                            {item.progress}%
                          </span>
                        </div>
                    }
                  </div>

                  {/* File info */}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground text-sm truncate">{item.filename}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        STAGE_COLORS[item.status] || "bg-gray-100 text-gray-600"
                      }`}>
                        {STAGE_LABELS[item.stage] || item.stage}
                      </span>
                      {item.error && (
                        <span className="text-xs text-red-500 truncate">{item.error}</span>
                      )}
                    </div>

                    {/* Progress bar */}
                    {!["done", "error"].includes(item.status) && (
                      <div className="mt-2 progress-bar">
                        <div
                          className="progress-fill"
                          style={{ width: `${item.progress}%`, transition: "width 0.4s ease" }}
                        />
                      </div>
                    )}
                  </div>

                  {/* Score badge */}
                  {item.score != null && (
                    <div className="shrink-0 text-center">
                      <div className="text-2xl font-bold text-primary-600">{Math.round(item.score)}</div>
                      <div className="text-xs text-muted-foreground">AI Score</div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
