/**
 * ResumeIQ AI — Frontend API Client
 * Typed client for all backend endpoints.
 */

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
const API_PREFIX = `${BASE_URL}/api/v1`;

// ── Token Management ──────────────────────────────────────────────────────────
function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("resumeiq_token");
}

function setToken(token: string): void {
  localStorage.setItem("resumeiq_token", token);
}

function clearToken(): void {
  localStorage.removeItem("resumeiq_token");
}

// ── HTTP Client ───────────────────────────────────────────────────────────────
class APIError extends Error {
  constructor(
    message: string,
    public status: number,
    public detail?: unknown
  ) {
    super(message);
    this.name = "APIError";
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  formData?: FormData
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {};

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  if (!formData) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(`${API_PREFIX}${path}`, {
    ...options,
    headers: {
      ...headers,
      ...(options.headers as Record<string, string>),
    },
    body: formData || options.body,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: "Unknown error" }));
    throw new APIError(
      error.detail || `HTTP ${response.status}`,
      response.status,
      error
    );
  }

  if (response.status === 204) return undefined as T;
  return response.json();
}

// ── Types ─────────────────────────────────────────────────────────────────────
export interface User {
  id: string;
  email: string;
  full_name: string;
  company?: string;
  role: string;
  plan: string;
  credits_used: number;
  credits_limit: number;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Job {
  id: string;
  title: string;
  description?: string;
  department?: string;
  location?: string;
  employment_type?: string;
  experience_min?: number;
  experience_max?: number;
  required_skills?: string[];
  preferred_skills?: string[];
  education_required?: string;
  status: "draft" | "active" | "paused" | "closed";
  resume_count?: number;
  shortlisted_count?: number;
  created_at: string;
  updated_at: string;
}

export interface Resume {
  id: string;
  original_filename: string;
  file_size: number;
  status: "uploaded" | "queued" | "parsing" | "parsed" | "scoring" | "done" | "error";
  error_message?: string;
  processing_time?: number;
  created_at: string;
  processed_at?: string;
}

export interface Candidate {
  id: string;
  resume_id: string;
  job_id: string;
  full_name?: string;
  email?: string;
  phone?: string;
  location?: string;
  linkedin_url?: string;
  github_url?: string;
  portfolio_url?: string;
  current_title?: string;
  current_company?: string;
  total_experience_years?: number;
  highest_degree?: string;
  college?: string;
  graduation_year?: number;
  cgpa?: number;
  skills?: string[];
  certifications?: string[];
  languages?: string[];
  experience_entries?: ExperienceEntry[];
  education_entries?: EducationEntry[];
  projects?: Project[];
  ai_score?: number;
  skills_score?: number;
  experience_score?: number;
  education_score?: number;
  ats_score?: number;
  rank?: number;
  percentile?: number;
  ai_summary?: string;
  skill_gaps?: string[];
  strengths?: string[];
  status: "pending" | "review" | "shortlisted" | "interview" | "rejected" | "hired";
  recruiter_notes?: string;
  starred: boolean;
  created_at: string;
}

export interface ExperienceEntry {
  title?: string;
  company?: string;
  start_date?: string;
  end_date?: string;
  duration_months?: number;
  description?: string;
  is_current: boolean;
}

export interface EducationEntry {
  degree?: string;
  institution?: string;
  field_of_study?: string;
  start_year?: number;
  end_year?: number;
  cgpa?: number;
  is_current: boolean;
}

export interface Project {
  title?: string;
  description?: string;
  tech?: string[];
}

export interface PaginatedResponse<T> {
  total: number;
  page: number;
  page_size: number;
  has_next: boolean;
  items?: T[];
  candidates?: T[];
  jobs?: T[];
  resumes?: T[];
}

export interface UploadProgress {
  resume_id: string;
  job_id: string;
  filename: string;
  progress: number;
  stage: string;
  score?: number;
  error?: string;
  event: "progress" | "done" | "error";
}

// ── Auth API ─────────────────────────────────────────────────────────────────
export const authAPI = {
  register: async (data: {
    email: string;
    password: string;
    full_name: string;
    company?: string;
    role?: string;
  }): Promise<TokenResponse> => {
    const response = await request<TokenResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    });
    setToken(response.access_token);
    return response;
  },

  login: async (email: string, password: string): Promise<TokenResponse> => {
    const response = await request<TokenResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setToken(response.access_token);
    return response;
  },

  logout: () => {
    clearToken();
  },

  me: () => request<User>("/auth/me"),

  updateProfile: (data: { full_name?: string; company?: string }) =>
    request<User>("/auth/me", {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
};

// ── Jobs API ──────────────────────────────────────────────────────────────────
export const jobsAPI = {
  list: (params?: { status?: string; page?: number; page_size?: number }) => {
    const query = new URLSearchParams(params as Record<string, string>).toString();
    return request<PaginatedResponse<Job>>(`/jobs${query ? `?${query}` : ""}`);
  },

  get: (jobId: string) => request<Job>(`/jobs/${jobId}`),

  create: (data: Partial<Job>) =>
    request<Job>("/jobs", { method: "POST", body: JSON.stringify(data) }),

  update: (jobId: string, data: Partial<Job>) =>
    request<Job>(`/jobs/${jobId}`, { method: "PATCH", body: JSON.stringify(data) }),

  delete: (jobId: string) =>
    request<void>(`/jobs/${jobId}`, { method: "DELETE" }),
};

// ── Resumes API ───────────────────────────────────────────────────────────────
export const resumesAPI = {
  upload: async (file: File, jobId: string): Promise<Resume> => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("job_id", jobId);
    return request<Resume>("/resumes/upload", { method: "POST" }, formData);
  },

  uploadBulk: async (files: File[], jobId: string): Promise<{
    total: number;
    queued: number;
    duplicates: number;
    errors: number;
    resume_ids: string[];
  }> => {
    const formData = new FormData();
    files.forEach((f) => formData.append("files", f));
    formData.append("job_id", jobId);
    return request("/resumes/upload/bulk", { method: "POST" }, formData);
  },

  getStatus: (resumeId: string) => request<Resume>(`/resumes/${resumeId}/status`),

  listForJob: (jobId: string, params?: { status?: string; page?: number }) => {
    const query = new URLSearchParams(params as Record<string, string>).toString();
    return request<PaginatedResponse<Resume>>(`/resumes/job/${jobId}${query ? `?${query}` : ""}`);
  },

  delete: (resumeId: string) =>
    request<void>(`/resumes/${resumeId}`, { method: "DELETE" }),

  /** Subscribe to real-time processing progress via WebSocket */
  subscribeToProgress: (
    jobId: string,
    onProgress: (event: UploadProgress) => void,
    onError?: (err: Event) => void
  ): WebSocket => {
    const wsUrl = BASE_URL.replace(/^http/, "ws");
    const ws = new WebSocket(`${wsUrl}/api/v1/resumes/ws/${jobId}`);
    ws.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data) as UploadProgress;
        onProgress(data);
      } catch (_) {}
    };
    if (onError) ws.onerror = onError;
    return ws;
  },
};

// ── Candidates API ────────────────────────────────────────────────────────────
export const candidatesAPI = {
  list: (
    jobId: string,
    params?: {
      status?: string;
      search?: string;
      min_score?: number;
      max_score?: number;
      location?: string;
      min_exp?: number;
      max_exp?: number;
      starred?: boolean;
      sort_by?: string;
      sort_dir?: string;
      page?: number;
      page_size?: number;
    }
  ) => {
    const query = new URLSearchParams(
      Object.fromEntries(
        Object.entries(params || {}).filter(([_, v]) => v !== undefined && v !== null)
      ) as Record<string, string>
    ).toString();
    return request<PaginatedResponse<Candidate>>(
      `/candidates/job/${jobId}${query ? `?${query}` : ""}`
    );
  },

  get: (candidateId: string) => request<Candidate>(`/candidates/${candidateId}`),

  update: (
    candidateId: string,
    data: { status?: string; recruiter_notes?: string; starred?: boolean }
  ) =>
    request<Candidate>(`/candidates/${candidateId}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  bulkUpdateStatus: (candidateIds: string[], status: string) =>
    request<{ updated: number }>(`/candidates/bulk-status?new_status=${status}`, {
      method: "POST",
      body: JSON.stringify(candidateIds),
    }),

  getStats: (jobId: string) =>
    request<{
      total_resumes: number;
      processed: number;
      shortlisted: number;
      rejected: number;
      pending: number;
      avg_score: number;
    }>(`/candidates/job/${jobId}/stats`),

  exportCSV: (jobId: string, params?: { status?: string; min_score?: number }) => {
    const token = getToken();
    const query = new URLSearchParams(params as Record<string, string>).toString();
    const url = `${API_PREFIX}/candidates/job/${jobId}/export${query ? `?${query}` : ""}`;
    const link = document.createElement("a");
    link.href = url;
    link.download = `candidates_${jobId}.csv`;
    if (token) link.setAttribute("data-token", token);
    link.click();
  },
};

// ── Screening API ─────────────────────────────────────────────────────────────
export const screeningAPI = {
  query: (data: {
    message: string;
    job_id?: string;
    conversation_history?: Array<{ role: string; content: string }>;
  }) =>
    request<{
      message: string;
      criteria?: Record<string, unknown>;
      suggestions?: string[];
    }>("/screening/query", { method: "POST", body: JSON.stringify(data) }),

  run: (data: {
    natural_language_query: string;
    job_id: string;
    min_score?: number;
    weights?: Record<string, number>;
  }) =>
    request<{
      job_id: string;
      total_processed: number;
      shortlisted_count: number;
      top_5_pct: number;
      top_10_pct: number;
      top_25_pct: number;
      processing_time: number;
      criteria: Record<string, unknown>;
    }>("/screening/run", { method: "POST", body: JSON.stringify(data) }),

  getWeights: (jobId: string) =>
    request<Record<string, number>>(`/screening/jobs/${jobId}/weights`),

  updateWeights: (jobId: string, weights: Record<string, number>) =>
    request<{ message: string; weights: Record<string, number> }>(
      `/screening/jobs/${jobId}/weights`,
      { method: "PUT", body: JSON.stringify(weights) }
    ),
};

// ── Re-exports ────────────────────────────────────────────────────────────────
export { getToken, setToken, clearToken, APIError };
export default { authAPI, jobsAPI, resumesAPI, candidatesAPI, screeningAPI };
