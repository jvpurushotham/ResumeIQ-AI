"use client";

import { Candidate } from "@/lib/api";
import {
  Star, MapPin, Briefcase, GraduationCap, Globe,
  TrendingUp, AlertTriangle, CheckCircle, Clock, XCircle,
  ExternalLink, MessageSquare
} from "lucide-react";

// ── Score Ring ─────────────────────────────────────────────────────────────────
interface ScoreRingProps {
  score: number;
  size?: number;
  strokeWidth?: number;
  showLabel?: boolean;
  className?: string;
}

export function ScoreRing({ score, size = 56, strokeWidth = 5, showLabel = true, className = "" }: ScoreRingProps) {
  const radius = (size - strokeWidth * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.min(Math.max(score || 0, 0), 100);
  const offset = circumference - (pct / 100) * circumference;

  const color =
    pct >= 85 ? "#34D399" :
    pct >= 70 ? "#6366F1" :
    pct >= 55 ? "#FB923C" :
    "#F87171";

  return (
    <div className={`relative flex items-center justify-center ${className}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none" stroke="#F1F3F9" strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none" stroke={color} strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 0.8s ease" }}
        />
      </svg>
      {showLabel && (
        <span className="absolute text-xs font-bold" style={{ color }}>
          {Math.round(pct)}
        </span>
      )}
    </div>
  );
}

// ── Status Badge ───────────────────────────────────────────────────────────────
const STATUS_CONFIG: Record<string, { label: string; className: string; icon: React.FC<{ className?: string }> }> = {
  pending:     { label: "Pending",     className: "bg-gray-100 text-gray-600",        icon: Clock },
  review:      { label: "In Review",   className: "bg-blue-100 text-blue-600",        icon: MessageSquare },
  shortlisted: { label: "Shortlisted", className: "bg-green-100 text-green-700",      icon: CheckCircle },
  interview:   { label: "Interview",   className: "bg-purple-100 text-purple-700",    icon: TrendingUp },
  rejected:    { label: "Rejected",    className: "bg-red-100 text-red-600",          icon: XCircle },
  hired:       { label: "Hired 🎉",    className: "bg-emerald-100 text-emerald-700",  icon: CheckCircle },
};

export function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.pending;
  const Icon = cfg.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${cfg.className}`}>
      <Icon className="w-3 h-3" />
      {cfg.label}
    </span>
  );
}

// ── Percentile Band ────────────────────────────────────────────────────────────
export function PercentileBand({ percentile }: { percentile?: number }) {
  if (!percentile) return null;
  const band =
    percentile >= 95 ? { label: "Top 5%",  className: "bg-emerald-100 text-emerald-700" } :
    percentile >= 90 ? { label: "Top 10%", className: "bg-indigo-100 text-indigo-700" } :
    percentile >= 75 ? { label: "Top 25%", className: "bg-blue-100 text-blue-600" } :
    percentile >= 50 ? { label: "Top 50%", className: "bg-orange-100 text-orange-600" } :
    { label: "Bottom 50%", className: "bg-gray-100 text-gray-600" };

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold ${band.className}`}>
      {band.label}
    </span>
  );
}

// ── Candidate Card ─────────────────────────────────────────────────────────────
interface CandidateCardProps {
  candidate: Candidate;
  rank?: number;
  onStar?: (id: string) => void;
  onStatusChange?: (id: string, status: string) => void;
  onClick?: (candidate: Candidate) => void;
  className?: string;
}

export function CandidateCard({
  candidate,
  rank,
  onStar,
  onStatusChange,
  onClick,
  className = "",
}: CandidateCardProps) {
  const initials = candidate.full_name
    ?.split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) || "??";

  const avatarColor = candidate.ai_score
    ? candidate.ai_score >= 80 ? "from-emerald-400 to-teal-500"
    : candidate.ai_score >= 65 ? "from-indigo-400 to-purple-500"
    : candidate.ai_score >= 50 ? "from-orange-400 to-amber-500"
    : "from-red-400 to-pink-500"
    : "from-gray-400 to-gray-500";

  return (
    <div
      className={`card p-5 cursor-pointer group ${className}`}
      onClick={() => onClick?.(candidate)}
    >
      {/* Header row */}
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          {/* Rank badge */}
          {rank && (
            <span className="w-6 h-6 rounded-full bg-primary-50 text-primary-600 text-xs font-bold flex items-center justify-center shrink-0">
              {rank}
            </span>
          )}
          {/* Avatar */}
          <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${avatarColor} flex items-center justify-center text-white font-bold text-sm shrink-0`}>
            {initials}
          </div>
          <div className="min-w-0">
            <h3 className="font-semibold text-foreground text-sm truncate">
              {candidate.full_name || "Unknown Candidate"}
            </h3>
            <p className="text-xs text-muted-foreground truncate">
              {candidate.current_title || "Role not specified"}
              {candidate.current_company && ` · ${candidate.current_company}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <ScoreRing score={candidate.ai_score || 0} size={44} />
          <button
            onClick={(e) => { e.stopPropagation(); onStar?.(candidate.id); }}
            className={`p-1 rounded-lg transition-colors ${candidate.starred ? "text-yellow-500" : "text-gray-300 hover:text-yellow-400"}`}
          >
            <Star className="w-4 h-4" fill={candidate.starred ? "currentColor" : "none"} />
          </button>
        </div>
      </div>

      {/* Meta chips */}
      <div className="flex flex-wrap gap-1.5 mb-3">
        {candidate.location && (
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground bg-surface px-2 py-0.5 rounded-full">
            <MapPin className="w-3 h-3" /> {candidate.location}
          </span>
        )}
        {candidate.total_experience_years != null && (
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground bg-surface px-2 py-0.5 rounded-full">
            <Briefcase className="w-3 h-3" /> {candidate.total_experience_years}y exp
          </span>
        )}
        {candidate.highest_degree && (
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground bg-surface px-2 py-0.5 rounded-full">
            <GraduationCap className="w-3 h-3" /> {candidate.highest_degree}
          </span>
        )}
      </div>

      {/* Skills */}
      {candidate.skills && candidate.skills.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-3">
          {candidate.skills.slice(0, 5).map((skill) => (
            <span key={skill} className="chip text-xs py-0.5 px-2">
              {skill}
            </span>
          ))}
          {candidate.skills.length > 5 && (
            <span className="text-xs text-muted-foreground self-center">
              +{candidate.skills.length - 5} more
            </span>
          )}
        </div>
      )}

      {/* AI Summary */}
      {candidate.ai_summary && (
        <p className="text-xs text-muted-foreground leading-relaxed mb-3 line-clamp-2">
          {candidate.ai_summary}
        </p>
      )}

      {/* Footer row */}
      <div className="flex items-center justify-between pt-2 border-t border-border">
        <div className="flex items-center gap-2">
          <StatusBadge status={candidate.status} />
          <PercentileBand percentile={candidate.percentile} />
        </div>

        <div className="flex items-center gap-1">
          {candidate.linkedin_url && (
            <a
              href={candidate.linkedin_url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="p-1 rounded hover:bg-surface text-muted-foreground hover:text-primary-500 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
          {candidate.github_url && (
            <a
              href={candidate.github_url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="p-1 rounded hover:bg-surface text-muted-foreground hover:text-foreground transition-colors"
            >
              <Globe className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>

      {/* Score bars on hover */}
      <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 opacity-0 group-hover:opacity-100 transition-opacity max-h-0 group-hover:max-h-40 overflow-hidden">
        {[
          { label: "Skills", value: candidate.skills_score },
          { label: "Experience", value: candidate.experience_score },
          { label: "Education", value: candidate.education_score },
          { label: "ATS", value: candidate.ats_score },
        ].map(({ label, value }) => value != null && (
          <div key={label}>
            <div className="flex justify-between text-xs mb-0.5">
              <span className="text-muted-foreground">{label}</span>
              <span className="font-medium text-foreground">{Math.round(value)}</span>
            </div>
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${value}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Empty State ────────────────────────────────────────────────────────────────
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.FC<{ className?: string }>;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-16 h-16 rounded-2xl bg-primary-50 flex items-center justify-center mb-4">
        <Icon className="w-8 h-8 text-primary-400" />
      </div>
      <h3 className="text-lg font-semibold text-foreground mb-2">{title}</h3>
      <p className="text-muted-foreground text-sm max-w-xs mb-6">{description}</p>
      {action}
    </div>
  );
}

// ── Loading Skeleton ───────────────────────────────────────────────────────────
export function CardSkeleton({ count = 3 }: { count?: number }) {
  return (
    <>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card p-5 animate-pulse">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-11 h-11 rounded-xl skeleton" />
            <div className="flex-1">
              <div className="h-4 skeleton rounded w-32 mb-2" />
              <div className="h-3 skeleton rounded w-48" />
            </div>
            <div className="w-11 h-11 skeleton rounded-full" />
          </div>
          <div className="flex gap-2 mb-3">
            {[60, 80, 70].map((w) => (
              <div key={w} className={`h-5 skeleton rounded-full`} style={{ width: w }} />
            ))}
          </div>
          <div className="h-3 skeleton rounded w-full mb-1" />
          <div className="h-3 skeleton rounded w-3/4" />
        </div>
      ))}
    </>
  );
}

// ── Score Pill ─────────────────────────────────────────────────────────────────
export function ScorePill({ score }: { score: number }) {
  const color =
    score >= 85 ? "bg-emerald-100 text-emerald-700" :
    score >= 70 ? "bg-indigo-100 text-indigo-700" :
    score >= 55 ? "bg-orange-100 text-orange-700" :
    "bg-red-100 text-red-600";

  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold ${color}`}>
      {Math.round(score)}
    </span>
  );
}
