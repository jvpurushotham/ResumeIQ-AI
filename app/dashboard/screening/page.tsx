"use client";

import { useState, useRef, useEffect } from "react";
import {
  Sparkles, Send, Bot, User, Loader2, RotateCcw, Zap, Play,
  Sliders, ChevronRight, Trophy, TrendingUp, Users, BarChart3,
  CheckCircle, AlertCircle, Info, Download
} from "lucide-react";
import { useAIScreening, useWeights } from "@/hooks/useResumeIQ";
import { useJobs } from "@/hooks/useResumeIQ";
import { candidatesAPI } from "@/lib/api";

const WEIGHT_CONFIG = [
  { key: "skills",         label: "Technical Skills",  icon: "💻", color: "#6366F1" },
  { key: "experience",     label: "Work Experience",   icon: "💼", color: "#818CF8" },
  { key: "education",      label: "Education",         icon: "🎓", color: "#34D399" },
  { key: "projects",       label: "Projects",          icon: "🚀", color: "#60A5FA" },
  { key: "ats_score",      label: "ATS Compatibility", icon: "📋", color: "#A78BFA" },
  { key: "certifications", label: "Certifications",    icon: "🏆", color: "#FB923C" },
  { key: "location",       label: "Location Match",    icon: "📍", color: "#F472B6" },
  { key: "communication",  label: "Communication",     icon: "💬", color: "#2DD4BF" },
];

const QUICK_PROMPTS = [
  "Senior Python developer, Django, AWS, Docker, 3+ years, Bangalore",
  "React frontend engineer with TypeScript, Next.js, 2+ years",
  "ML engineer with TensorFlow, PyTorch, PhD preferred",
  "Full stack developer, Node.js, PostgreSQL, 5+ years, remote ok",
  "DevOps engineer, Kubernetes, Terraform, AWS, 4+ years",
];

export default function AIScreeningPage() {
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [inputMessage, setInputMessage] = useState("");
  const [activeTab, setActiveTab] = useState<"chat" | "weights" | "results">("chat");
  const chatBottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const { jobs } = useJobs({ status: "active" });

  // Auto-select first job
  useEffect(() => {
    if (jobs.length > 0 && !selectedJobId) {
      setSelectedJobId(jobs[0].id);
    }
  }, [jobs, selectedJobId]);

  const {
    messages, isThinking, lastCriteria, screeningResult,
    sendMessage, runScreening, clearChat,
  } = useAIScreening(selectedJobId);

  const {
    weights, updateWeight, saveWeights, isSaving, total: weightTotal,
  } = useWeights(selectedJobId);

  // Auto-scroll chat
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isThinking]);

  const handleSend = () => {
    if (!inputMessage.trim() || isThinking) return;
    sendMessage(inputMessage);
    setInputMessage("");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleRunScreening = async () => {
    await runScreening(weights);
    setActiveTab("results");
  };

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col">
      {/* Header */}
      <div className="bg-white border-b border-border px-6 py-4 shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary-500" />
              AI Screening Assistant
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Describe your ideal candidate in plain English
            </p>
          </div>

          <div className="flex items-center gap-3">
            {/* Job selector */}
            <select
              value={selectedJobId || ""}
              onChange={(e) => setSelectedJobId(e.target.value)}
              className="input w-56 h-9 text-sm"
            >
              <option value="">Select a job...</option>
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>{j.title}</option>
              ))}
            </select>

            <button
              onClick={handleRunScreening}
              disabled={!lastCriteria || !selectedJobId || isThinking}
              className="btn-primary h-9 text-sm gap-2 disabled:opacity-50"
            >
              <Play className="w-4 h-4" />
              Run AI Ranking
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mt-4">
          {[
            { id: "chat", label: "AI Chat", icon: Bot },
            { id: "weights", label: "Scoring Weights", icon: Sliders },
            { id: "results", label: "Results", icon: BarChart3, badge: screeningResult?.total_processed },
          ].map(({ id, label, icon: Icon, badge }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id as any)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                activeTab === id
                  ? "bg-primary-50 text-primary-600"
                  : "text-muted-foreground hover:text-foreground hover:bg-surface"
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
              {badge != null && (
                <span className="bg-primary-500 text-white text-xs rounded-full px-1.5 py-0.5 min-w-[1.25rem] text-center">
                  {badge}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">

        {/* ── Chat Tab ──────────────────────────────────────────────────────── */}
        {activeTab === "chat" && (
          <div className="flex h-full">
            {/* Chat area */}
            <div className="flex-1 flex flex-col">
              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {messages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : ""}`}
                  >
                    {/* Avatar */}
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                      msg.role === "assistant"
                        ? "bg-primary-gradient text-white"
                        : "bg-surface border border-border"
                    }`}>
                      {msg.role === "assistant"
                        ? <Bot className="w-4 h-4" />
                        : <User className="w-4 h-4 text-muted-foreground" />}
                    </div>

                    {/* Bubble */}
                    <div className={`max-w-[75%] ${msg.role === "user" ? "items-end" : "items-start"} flex flex-col gap-1`}>
                      <div className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                        msg.role === "assistant"
                          ? "bg-white border border-border shadow-sm"
                          : "bg-primary-gradient text-white"
                      }`}>
                        <div className="whitespace-pre-wrap">{msg.content}</div>
                      </div>
                      {msg.criteria && (
                        <div className="bg-primary-50 border border-primary-100 rounded-xl p-3 mt-1 w-full">
                          <p className="text-xs font-semibold text-primary-600 mb-2 flex items-center gap-1">
                            <CheckCircle className="w-3 h-3" /> Extracted Criteria
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {Object.entries(msg.criteria).map(([k, v]) => (
                              <span key={k} className="text-xs bg-white border border-primary-200 text-primary-700 px-2 py-0.5 rounded-full">
                                <span className="font-medium capitalize">{k.replace(/_/g, " ")}:</span>{" "}
                                {Array.isArray(v) ? (v as string[]).join(", ") : String(v)}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      <span className="text-xs text-muted-foreground px-1">
                        {msg.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                  </div>
                ))}

                {/* Thinking indicator */}
                {isThinking && (
                  <div className="flex gap-3">
                    <div className="w-8 h-8 rounded-xl bg-primary-gradient flex items-center justify-center">
                      <Bot className="w-4 h-4 text-white" />
                    </div>
                    <div className="bg-white border border-border rounded-2xl px-4 py-3">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Loader2 className="w-4 h-4 animate-spin text-primary-500" />
                        AI is thinking...
                      </div>
                    </div>
                  </div>
                )}
                <div ref={chatBottomRef} />
              </div>

              {/* Quick prompts */}
              <div className="px-6 pb-2 flex gap-2 overflow-x-auto scrollbar-hide">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => setInputMessage(prompt)}
                    className="shrink-0 text-xs bg-surface border border-border text-muted-foreground hover:text-foreground hover:border-primary-200 px-3 py-1.5 rounded-full transition-colors whitespace-nowrap"
                  >
                    {prompt.length > 45 ? prompt.slice(0, 45) + "…" : prompt}
                  </button>
                ))}
              </div>

              {/* Input */}
              <div className="p-4 bg-white border-t border-border">
                <div className="flex gap-3 items-end">
                  <textarea
                    ref={inputRef}
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Describe your ideal candidate... (e.g. Senior Python developer with Django, AWS, 3+ years)"
                    rows={2}
                    className="input flex-1 resize-none text-sm"
                  />
                  <div className="flex flex-col gap-2">
                    <button
                      onClick={handleSend}
                      disabled={!inputMessage.trim() || isThinking}
                      className="btn-primary w-10 h-10 p-0 rounded-xl disabled:opacity-50"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                    <button
                      onClick={clearChat}
                      className="btn-ghost w-10 h-10 p-0 rounded-xl"
                      title="Clear chat"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  Press <kbd className="bg-surface border border-border px-1 rounded text-xs">Enter</kbd> to send ·
                  <kbd className="bg-surface border border-border px-1 rounded text-xs ml-1">Shift+Enter</kbd> for new line
                </p>
              </div>
            </div>

            {/* Side panel — criteria preview */}
            <div className="w-72 border-l border-border bg-surface/50 p-4 overflow-y-auto">
              <h3 className="font-semibold text-foreground text-sm mb-3 flex items-center gap-2">
                <Info className="w-4 h-4 text-primary-500" />
                Active Criteria
              </h3>
              {lastCriteria ? (
                <div className="space-y-2">
                  {Object.entries(lastCriteria).map(([k, v]) => (
                    <div key={k} className="bg-white rounded-xl p-3 border border-border">
                      <p className="text-xs text-muted-foreground font-medium capitalize mb-1">
                        {k.replace(/_/g, " ")}
                      </p>
                      <p className="text-sm font-semibold text-foreground">
                        {Array.isArray(v) ? (v as string[]).join(", ") : String(v)}
                      </p>
                    </div>
                  ))}
                  <button
                    onClick={handleRunScreening}
                    disabled={!selectedJobId || isThinking}
                    className="btn-primary w-full mt-3 text-sm disabled:opacity-50"
                  >
                    <Play className="w-4 h-4" />
                    Run Ranking
                  </button>
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="w-12 h-12 rounded-2xl bg-primary-50 flex items-center justify-center mx-auto mb-3">
                    <Sparkles className="w-6 h-6 text-primary-400" />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Criteria will appear here after you send a message.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── Weights Tab ────────────────────────────────────────────────────── */}
        {activeTab === "weights" && (
          <div className="p-6 max-w-2xl">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-lg font-bold text-foreground">Scoring Weights</h2>
                <p className="text-sm text-muted-foreground mt-0.5">
                  Adjust how much each dimension contributes to the final score
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`text-sm font-semibold px-3 py-1 rounded-full ${
                  Math.abs(weightTotal - 100) < 5
                    ? "bg-green-100 text-green-700"
                    : "bg-orange-100 text-orange-700"
                }`}>
                  Total: {weightTotal}%
                </span>
                <button
                  onClick={saveWeights}
                  disabled={isSaving || !selectedJobId}
                  className="btn-primary text-sm h-9 disabled:opacity-50"
                >
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save Weights"}
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {WEIGHT_CONFIG.map(({ key, label, icon, color }) => {
                const value = (weights as any)[key] ?? 0;
                return (
                  <div key={key} className="card p-5">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{icon}</span>
                        <div>
                          <p className="font-semibold text-foreground text-sm">{label}</p>
                          <p className="text-xs text-muted-foreground">Weight: {value}%</p>
                        </div>
                      </div>
                      <span className="text-lg font-bold" style={{ color }}>
                        {value}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={50}
                      step={1}
                      value={value}
                      onChange={(e) => updateWeight(key, Number(e.target.value))}
                      className="w-full h-2 rounded-full appearance-none cursor-pointer"
                      style={{
                        background: `linear-gradient(to right, ${color} ${value * 2}%, #F1F3F9 ${value * 2}%)`,
                      }}
                    />
                    <div className="flex justify-between text-xs text-muted-foreground mt-1">
                      <span>0%</span>
                      <span>50%</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {Math.abs(weightTotal - 100) >= 5 && (
              <div className="mt-4 bg-orange-50 border border-orange-200 rounded-xl p-4 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-orange-500 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-orange-700">Weights don't sum to 100%</p>
                  <p className="text-xs text-orange-600 mt-0.5">
                    Current total: {weightTotal}%. Adjust sliders so they sum to ~100% for best results.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Results Tab ────────────────────────────────────────────────────── */}
        {activeTab === "results" && (
          <div className="p-6">
            {screeningResult ? (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-foreground">Screening Results</h2>
                  <button
                    onClick={() => selectedJobId && candidatesAPI.exportCSV(selectedJobId)}
                    className="btn-secondary text-sm h-9"
                  >
                    <Download className="w-4 h-4" />
                    Export CSV
                  </button>
                </div>

                {/* KPI cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    { label: "Resumes Processed", value: screeningResult.total_processed, icon: Users, color: "text-primary-500", bg: "bg-primary-50" },
                    { label: "Top 5% Candidates", value: screeningResult.top_5_pct, icon: Trophy, color: "text-emerald-500", bg: "bg-emerald-50" },
                    { label: "Top 10% Candidates", value: screeningResult.top_10_pct, icon: TrendingUp, color: "text-indigo-500", bg: "bg-indigo-50" },
                    { label: "Top 25% Candidates", value: screeningResult.top_25_pct, icon: BarChart3, color: "text-purple-500", bg: "bg-purple-50" },
                  ].map(({ label, value, icon: Icon, color, bg }) => (
                    <div key={label} className="card p-5">
                      <div className={`w-10 h-10 rounded-xl ${bg} flex items-center justify-center mb-3`}>
                        <Icon className={`w-5 h-5 ${color}`} />
                      </div>
                      <p className="text-2xl font-bold text-foreground">{value}</p>
                      <p className="text-xs text-muted-foreground mt-1">{label}</p>
                    </div>
                  ))}
                </div>

                <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-green-700">Screening Complete!</p>
                    <p className="text-xs text-green-600 mt-0.5">
                      Processed {screeningResult.total_processed} resumes in {screeningResult.processing_time}s.
                      Go to Candidates to view the ranked list.
                    </p>
                  </div>
                </div>

                <div className="flex justify-center">
                  <a href="/dashboard/candidates" className="btn-primary">
                    <Users className="w-4 h-4" />
                    View Ranked Candidates
                    <ChevronRight className="w-4 h-4" />
                  </a>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-24 text-center">
                <div className="w-20 h-20 rounded-3xl bg-primary-50 flex items-center justify-center mb-5">
                  <Zap className="w-10 h-10 text-primary-400" />
                </div>
                <h3 className="text-xl font-bold text-foreground mb-2">No Screening Run Yet</h3>
                <p className="text-muted-foreground text-sm max-w-sm mb-6">
                  Use the AI Chat to describe your ideal candidate, then click "Run AI Ranking" to score all resumes.
                </p>
                <button
                  onClick={() => setActiveTab("chat")}
                  className="btn-primary"
                >
                  <Bot className="w-4 h-4" />
                  Start with AI Chat
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
