"use client";

import { useState, useEffect } from "react";
import {
  Plus, Briefcase, MapPin, Clock, Users, ChevronRight,
  TrendingUp, Edit2, Trash2, Search, Filter, MoreHorizontal,
  Play, Pause, CheckCircle, BarChart3, Upload, Loader2,
  Building2, Calendar
} from "lucide-react";
import { useJobs } from "@/hooks/useResumeIQ";
import { Job } from "@/lib/api";

const STATUS_COLORS: Record<string, string> = {
  draft:  "bg-gray-100 text-gray-600",
  active: "bg-green-100 text-green-700",
  paused: "bg-amber-100 text-amber-600",
  closed: "bg-red-100 text-red-600",
};

const JOB_TYPES = ["Full-time", "Part-time", "Contract", "Internship", "Remote"];
const DEPARTMENTS = ["Engineering", "Product", "Design", "Data Science", "DevOps", "Management", "Marketing", "Sales"];

export default function JobsPage() {
  const [showModal, setShowModal] = useState(false);
  const [editJob, setEditJob] = useState<Job | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { jobs, isLoading, createJob, updateJob, deleteJob, refetch } = useJobs({
    status: statusFilter || undefined,
  });

  const [form, setForm] = useState({
    title: "",
    description: "",
    department: "",
    location: "",
    employment_type: "Full-time",
    experience_min: 0,
    experience_max: 10,
    required_skills: "",
    preferred_skills: "",
    education_required: "",
    status: "active",
  });

  const resetForm = () => setForm({
    title: "", description: "", department: "", location: "",
    employment_type: "Full-time", experience_min: 0, experience_max: 10,
    required_skills: "", preferred_skills: "", education_required: "", status: "active",
  });

  const openCreate = () => { resetForm(); setEditJob(null); setShowModal(true); };
  const openEdit = (job: Job) => {
    setEditJob(job);
    setForm({
      title: job.title || "",
      description: (job as any).description || "",
      department: (job as any).department || "",
      location: job.location || "",
      employment_type: (job as any).employment_type || "Full-time",
      experience_min: job.experience_min || 0,
      experience_max: job.experience_max || 10,
      required_skills: (job.required_skills || []).join(", "),
      preferred_skills: (job.preferred_skills || []).join(", "),
      education_required: (job as any).education_required || "",
      status: job.status,
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const payload = {
        ...form,
        required_skills: form.required_skills.split(",").map(s => s.trim()).filter(Boolean),
        preferred_skills: form.preferred_skills.split(",").map(s => s.trim()).filter(Boolean),
        experience_min: Number(form.experience_min),
        experience_max: Number(form.experience_max),
        status: form.status as "draft" | "active" | "paused" | "closed",
      };
      if (editJob) {
        await updateJob(editJob.id, payload);
      } else {
        await createJob(payload);
      }
      setShowModal(false);
      resetForm();
    } catch (e: any) {
      alert(e.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Delete "${title}" and all its resumes? This cannot be undone.`)) return;
    try {
      await deleteJob(id);
    } catch (e: any) {
      alert(e.message);
    }
  };

  const filtered = jobs.filter(j =>
    !search || j.title?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Job Pipelines</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {jobs.length} active pipeline{jobs.length !== 1 ? "s" : ""} · Manage your hiring funnels
          </p>
        </div>
        <button onClick={openCreate} className="btn-primary gap-2">
          <Plus className="w-4 h-4" />
          New Job
        </button>
      </div>

      {/* Filters */}
      <div className="flex gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search jobs…"
            className="input pl-10 h-10 text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="input h-10 w-40 text-sm"
        >
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
          <option value="paused">Paused</option>
          <option value="closed">Closed</option>
        </select>
      </div>

      {/* Job cards grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="card p-5 animate-pulse space-y-3">
              <div className="h-4 skeleton rounded w-3/4" />
              <div className="h-3 skeleton rounded w-1/2" />
              <div className="h-3 skeleton rounded w-full" />
              <div className="h-8 skeleton rounded-xl" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-16 text-center">
          <div className="w-16 h-16 rounded-2xl bg-primary-50 flex items-center justify-center mx-auto mb-4">
            <Briefcase className="w-8 h-8 text-primary-400" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">No jobs yet</h3>
          <p className="text-muted-foreground text-sm mb-6 max-w-xs mx-auto">
            Create your first job pipeline to start uploading and screening resumes.
          </p>
          <button onClick={openCreate} className="btn-primary mx-auto">
            <Plus className="w-4 h-4" />
            Create First Job
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(job => (
            <div key={job.id} className="card p-5 group hover:shadow-lg transition-all">
              {/* Card header */}
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${STATUS_COLORS[job.status]}`}>
                      {job.status.charAt(0).toUpperCase() + job.status.slice(1)}
                    </span>
                    {(job as any).employment_type && (
                      <span className="text-xs text-muted-foreground">{(job as any).employment_type}</span>
                    )}
                  </div>
                  <h3 className="font-bold text-foreground leading-tight">{job.title}</h3>
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => openEdit(job)} className="btn-ghost p-1.5 h-auto">
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => handleDelete(job.id, job.title)} className="btn-ghost p-1.5 h-auto text-red-400 hover:text-red-600">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Meta */}
              <div className="flex flex-wrap gap-2 mb-4 text-xs text-muted-foreground">
                {job.location && (
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3 h-3" />{job.location}
                  </span>
                )}
                {job.experience_min != null && (
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />{job.experience_min}–{job.experience_max}y exp
                  </span>
                )}
                {(job as any).department && (
                  <span className="flex items-center gap-1">
                    <Building2 className="w-3 h-3" />{(job as any).department}
                  </span>
                )}
              </div>

              {/* Skills */}
              {job.required_skills && job.required_skills.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-4">
                  {job.required_skills.slice(0, 4).map(s => (
                    <span key={s} className="chip text-xs py-0.5 px-2">{s}</span>
                  ))}
                  {job.required_skills.length > 4 && (
                    <span className="text-xs text-muted-foreground self-center">+{job.required_skills.length - 4}</span>
                  )}
                </div>
              )}

              {/* Stats */}
              <div className="flex items-center gap-4 py-3 border-t border-border text-sm">
                <div className="flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-primary-400" />
                  <span className="font-semibold text-foreground">{(job as any).resume_count || 0}</span>
                  <span className="text-muted-foreground">resumes</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <CheckCircle className="w-4 h-4 text-green-400" />
                  <span className="font-semibold text-foreground">{(job as any).shortlisted_count || 0}</span>
                  <span className="text-muted-foreground">shortlisted</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-2 mt-2">
                <a
                  href={`/dashboard/resumes?job=${job.id}`}
                  className="btn-secondary flex-1 text-xs h-8 gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Upload
                </a>
                <a
                  href={`/dashboard/candidates?job=${job.id}`}
                  className="btn-primary flex-1 text-xs h-8 gap-1.5"
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  Candidates
                </a>
              </div>
            </div>
          ))}

          {/* Add new card */}
          <button
            onClick={openCreate}
            className="card border-dashed border-2 border-border p-5 flex flex-col items-center justify-center gap-3 text-muted-foreground hover:text-primary-500 hover:border-primary-300 transition-all min-h-[200px] group"
          >
            <div className="w-12 h-12 rounded-xl bg-surface group-hover:bg-primary-50 flex items-center justify-center transition-colors">
              <Plus className="w-6 h-6" />
            </div>
            <p className="text-sm font-medium">Add New Job</p>
          </button>
        </div>
      )}

      {/* ── Create/Edit Modal ─────────────────────────────────────────────────── */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowModal(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-border p-6 z-10">
              <h2 className="text-xl font-bold text-foreground">
                {editJob ? "Edit Job" : "Create New Job Pipeline"}
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                {editJob ? "Update job details and requirements" : "Set up a new hiring pipeline to screen candidates"}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-foreground mb-1.5">Job Title *</label>
                  <input
                    required
                    value={form.title}
                    onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                    placeholder="e.g. Senior Python Developer"
                    className="input"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Department</label>
                  <select
                    value={form.department}
                    onChange={e => setForm(f => ({ ...f, department: e.target.value }))}
                    className="input"
                  >
                    <option value="">Select…</option>
                    {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Employment Type</label>
                  <select
                    value={form.employment_type}
                    onChange={e => setForm(f => ({ ...f, employment_type: e.target.value }))}
                    className="input"
                  >
                    {JOB_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Location</label>
                  <input
                    value={form.location}
                    onChange={e => setForm(f => ({ ...f, location: e.target.value }))}
                    placeholder="e.g. Bangalore / Remote"
                    className="input"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Education Required</label>
                  <select
                    value={form.education_required}
                    onChange={e => setForm(f => ({ ...f, education_required: e.target.value }))}
                    className="input"
                  >
                    <option value="">Any</option>
                    <option value="B.Tech">B.Tech / BE</option>
                    <option value="M.Tech">M.Tech / ME</option>
                    <option value="MCA">MCA</option>
                    <option value="MBA">MBA</option>
                    <option value="PhD">PhD</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Min Experience (years)</label>
                  <input
                    type="number" min={0} max={30}
                    value={form.experience_min}
                    onChange={e => setForm(f => ({ ...f, experience_min: Number(e.target.value) }))}
                    className="input"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Max Experience (years)</label>
                  <input
                    type="number" min={0} max={30}
                    value={form.experience_max}
                    onChange={e => setForm(f => ({ ...f, experience_max: Number(e.target.value) }))}
                    className="input"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Required Skills <span className="text-muted-foreground font-normal">(comma separated)</span>
                  </label>
                  <input
                    value={form.required_skills}
                    onChange={e => setForm(f => ({ ...f, required_skills: e.target.value }))}
                    placeholder="Python, Django, Docker, AWS, PostgreSQL"
                    className="input"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Preferred Skills <span className="text-muted-foreground font-normal">(optional)</span>
                  </label>
                  <input
                    value={form.preferred_skills}
                    onChange={e => setForm(f => ({ ...f, preferred_skills: e.target.value }))}
                    placeholder="Kubernetes, Redis, GraphQL"
                    className="input"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-sm font-medium text-foreground mb-1.5">Job Description</label>
                  <textarea
                    rows={4}
                    value={form.description}
                    onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                    placeholder="Describe the role, responsibilities, and ideal candidate…"
                    className="input resize-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Status</label>
                  <select
                    value={form.status}
                    onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
                    className="input"
                  >
                    <option value="active">Active</option>
                    <option value="draft">Draft</option>
                    <option value="paused">Paused</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-border">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" disabled={isSubmitting} className="btn-primary">
                  {isSubmitting
                    ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</>
                    : <><CheckCircle className="w-4 h-4" /> {editJob ? "Update Job" : "Create Job"}</>
                  }
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
