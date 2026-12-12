"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import {
  jobsAPI,
  resumesAPI,
  candidatesAPI,
  screeningAPI,
  Job,
  Resume,
  Candidate,
  UploadProgress,
} from "@/lib/api";

// ── useJobs ───────────────────────────────────────────────────────────────────
export function useJobs(params?: { status?: string }) {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await jobsAPI.list(params);
      setJobs((res.jobs as Job[]) || []);
      setTotal(res.total);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setIsLoading(false);
    }
  }, [JSON.stringify(params)]);

  useEffect(() => { fetch(); }, [fetch]);

  const createJob = async (data: Partial<Job>) => {
    const job = await jobsAPI.create(data);
    setJobs((prev) => [job, ...prev]);
    return job;
  };

  const updateJob = async (id: string, data: Partial<Job>) => {
    const updated = await jobsAPI.update(id, data);
    setJobs((prev) => prev.map((j) => (j.id === id ? updated : j)));
    return updated;
  };

  const deleteJob = async (id: string) => {
    await jobsAPI.delete(id);
    setJobs((prev) => prev.filter((j) => j.id !== id));
  };

  return { jobs, total, isLoading, error, refetch: fetch, createJob, updateJob, deleteJob };
}

// ── useCandidates ─────────────────────────────────────────────────────────────
export function useCandidates(
  jobId: string | null,
  params?: {
    status?: string;
    search?: string;
    min_score?: number;
    max_score?: number;
    sort_by?: string;
    sort_dir?: string;
    page?: number;
    page_size?: number;
    starred?: boolean;
  }
) {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [total, setTotal] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    if (!jobId) return;
    try {
      setIsLoading(true);
      setError(null);
      const res = await candidatesAPI.list(jobId, params);
      setCandidates((res.candidates as Candidate[]) || []);
      setTotal(res.total);
      setHasNext(res.has_next);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setIsLoading(false);
    }
  }, [jobId, JSON.stringify(params)]);

  useEffect(() => { fetch(); }, [fetch]);

  const updateCandidate = async (
    id: string,
    data: { status?: string; recruiter_notes?: string; starred?: boolean }
  ) => {
    const updated = await candidatesAPI.update(id, data);
    setCandidates((prev) => prev.map((c) => (c.id === id ? updated : c)));
    return updated;
  };

  const toggleStar = (id: string) => {
    const c = candidates.find((c) => c.id === id);
    if (c) updateCandidate(id, { starred: !c.starred });
  };

  return {
    candidates,
    total,
    hasNext,
    isLoading,
    error,
    refetch: fetch,
    updateCandidate,
    toggleStar,
  };
}

// ── useJobStats ───────────────────────────────────────────────────────────────
export function useJobStats(jobId: string | null) {
  const [stats, setStats] = useState<{
    total_resumes: number;
    processed: number;
    shortlisted: number;
    rejected: number;
    pending: number;
    avg_score: number;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const fetch = useCallback(async () => {
    if (!jobId) return;
    try {
      setIsLoading(true);
      const data = await candidatesAPI.getStats(jobId);
      setStats(data);
    } catch {
      // Silently fail — stats are non-critical
    } finally {
      setIsLoading(false);
    }
  }, [jobId]);

  useEffect(() => { fetch(); }, [fetch]);
  return { stats, isLoading, refetch: fetch };
}

// ── useResumeUpload ───────────────────────────────────────────────────────────
export interface UploadItem {
  id: string;
  filename: string;
  progress: number;
  stage: string;
  status: "queued" | "uploading" | "parsing" | "scoring" | "done" | "error";
  score?: number;
  error?: string;
}

export function useResumeUpload(jobId: string | null) {
  const [items, setItems] = useState<UploadItem[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);

  // Subscribe to WebSocket progress
  useEffect(() => {
    if (!jobId) return;
    const ws = resumesAPI.subscribeToProgress(jobId, (event: UploadProgress) => {
      setItems((prev) =>
        prev.map((item) =>
          item.id === event.resume_id
            ? {
                ...item,
                progress: event.progress,
                stage: event.stage,
                status: event.event === "done" ? "done" : event.event === "error" ? "error" : "parsing",
                score: event.score,
                error: event.error,
              }
            : item
        )
      );
    });
    wsRef.current = ws;
    return () => ws.close();
  }, [jobId]);

  const uploadFiles = async (files: File[]) => {
    if (!jobId || !files.length) return;
    setIsUploading(true);

    // Optimistic UI: add all items immediately
    const newItems: UploadItem[] = files.map((f) => ({
      id: `temp-${f.name}-${Date.now()}`,
      filename: f.name,
      progress: 0,
      stage: "queued",
      status: "queued",
    }));
    setItems((prev) => [...newItems, ...prev]);

    try {
      if (files.length === 1) {
        const res = await resumesAPI.upload(files[0], jobId);
        setItems((prev) =>
          prev.map((item) =>
            item.filename === files[0].name && item.id.startsWith("temp-")
              ? { ...item, id: res.id, status: "parsing", progress: 10, stage: "parsing" }
              : item
          )
        );
      } else {
        const res = await resumesAPI.uploadBulk(files, jobId);
        res.resume_ids.forEach((id, i) => {
          setItems((prev) =>
            prev.map((item, idx) =>
              idx === i && item.id.startsWith("temp-")
                ? { ...item, id, status: "parsing", progress: 10, stage: "parsing" }
                : item
            )
          );
        });
      }
    } catch (e: any) {
      setItems((prev) =>
        prev.map((item) =>
          item.id.startsWith("temp-")
            ? { ...item, status: "error", error: e.message }
            : item
        )
      );
    } finally {
      setIsUploading(false);
    }
  };

  const clearCompleted = () => {
    setItems((prev) => prev.filter((i) => i.status !== "done"));
  };

  return { items, isUploading, uploadFiles, clearCompleted };
}

// ── useAIScreening ────────────────────────────────────────────────────────────
export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  criteria?: Record<string, unknown>;
  timestamp: Date;
}

export function useAIScreening(jobId: string | null) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "👋 Hi! I'm your AI Screening Assistant. Describe the ideal candidate and I'll extract the criteria and rank all resumes.\n\nTry: *\"Senior Python developer with Django, AWS, Docker, 3+ years, Bangalore\"*",
      timestamp: new Date(),
    },
  ]);
  const [isThinking, setIsThinking] = useState(false);
  const [lastCriteria, setLastCriteria] = useState<Record<string, unknown> | null>(null);
  const [screeningResult, setScreeningResult] = useState<{
    total_processed: number;
    top_5_pct: number;
    top_10_pct: number;
    top_25_pct: number;
    processing_time: number;
  } | null>(null);

  const sendMessage = async (message: string) => {
    if (!message.trim() || isThinking) return;

    setMessages((prev) => [
      ...prev,
      { role: "user", content: message, timestamp: new Date() },
    ]);
    setIsThinking(true);

    try {
      const history = messages.slice(-6).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const res = await screeningAPI.query({
        message,
        job_id: jobId || undefined,
        conversation_history: history,
      });

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: res.message,
          criteria: res.criteria,
          timestamp: new Date(),
        },
      ]);

      if (res.criteria) {
        setLastCriteria(res.criteria);
      }
    } catch (e: any) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `⚠️ Error: ${e.message}. Please try again.`,
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsThinking(false);
    }
  };

  const runScreening = async (weights?: Record<string, number>) => {
    if (!jobId || !lastCriteria) return;
    setIsThinking(true);

    try {
      const query = Object.entries(lastCriteria)
        .map(([k, v]) => `${k}: ${v}`)
        .join(", ");

      const result = await screeningAPI.run({
        natural_language_query: query,
        job_id: jobId,
        weights,
      });

      setScreeningResult(result);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `✅ **Screening complete!** Processed ${result.total_processed} resumes in ${result.processing_time}s.\n\n📊 **Results:**\n- Top 5%: ${result.top_5_pct} candidates\n- Top 10%: ${result.top_10_pct} candidates\n- Top 25%: ${result.top_25_pct} candidates\n\nSwitch to the Candidates tab to view rankings.`,
          timestamp: new Date(),
        },
      ]);
    } catch (e: any) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `⚠️ Screening failed: ${e.message}`,
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsThinking(false);
    }
  };

  const clearChat = () => {
    setMessages([
      {
        role: "assistant",
        content: "Chat cleared. How can I help with screening?",
        timestamp: new Date(),
      },
    ]);
    setLastCriteria(null);
    setScreeningResult(null);
  };

  return {
    messages,
    isThinking,
    lastCriteria,
    screeningResult,
    sendMessage,
    runScreening,
    clearChat,
  };
}

// ── useWeights ────────────────────────────────────────────────────────────────
const DEFAULT_WEIGHTS = {
  skills: 30,
  experience: 25,
  education: 10,
  projects: 10,
  ats_score: 10,
  certifications: 5,
  location: 5,
  communication: 5,
};

export function useWeights(jobId: string | null) {
  const [weights, setWeights] = useState(DEFAULT_WEIGHTS);
  const [isSaving, setIsSaving] = useState(false);

  // Load from API
  useEffect(() => {
    if (!jobId) return;
    screeningAPI.getWeights(jobId).then((w) => {
      if (w && Object.keys(w).length > 0) setWeights(w as typeof DEFAULT_WEIGHTS);
    }).catch(() => {});
  }, [jobId]);

  const updateWeight = (key: string, value: number) => {
    setWeights((prev) => ({ ...prev, [key]: value }));
  };

  const saveWeights = async () => {
    if (!jobId) return;
    setIsSaving(true);
    try {
      await screeningAPI.updateWeights(jobId, weights);
    } finally {
      setIsSaving(false);
    }
  };

  const total = Object.values(weights).reduce((a, b) => a + b, 0);

  return { weights, updateWeight, saveWeights, isSaving, total };
}
