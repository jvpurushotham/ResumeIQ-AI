"use client";

import { useEffect, useRef, useState } from "react";
import { FolderOpen, Cpu, Trophy, Download, ArrowRight, CheckCircle } from "lucide-react";

const steps = [
  {
    step: "01",
    icon: FolderOpen,
    title: "Connect Your Resume Source",
    description: "Link your Google Drive folder, upload a ZIP file, drag & drop individual PDFs, or connect Dropbox, OneDrive, or AWS S3.",
    color: "from-blue-400 to-blue-600",
    highlights: ["Google Drive sync", "ZIP / PDF / DOCX upload", "Dropbox & OneDrive", "Auto-detect new resumes"],
    visual: (
      <div className="bg-surface rounded-xl p-4 space-y-3">
        <div className="flex items-center gap-3 p-3 bg-white rounded-lg border border-border shadow-soft">
          <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
            <FolderOpen className="w-4 h-4 text-blue-600" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-foreground">Google Drive</p>
            <p className="text-[10px] text-muted truncate">/HR/Applications/Q3-2024</p>
          </div>
          <span className="badge-accent text-[9px]">Connected</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {["resume_001.pdf", "resume_002.docx", "resume_003.pdf", "resume_004.pdf", "resume_005.docx", "resume_006.pdf"].map((f) => (
            <div key={f} className="bg-white rounded-lg p-2 border border-border text-center">
              <div className="w-6 h-8 bg-primary-100 rounded mx-auto mb-1 flex items-end justify-center pb-1">
                <div className="w-4 h-0.5 bg-primary-300 rounded" />
              </div>
              <p className="text-[8px] text-muted truncate">{f}</p>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2 text-[10px] text-accent-600 font-medium">
          <CheckCircle className="w-3 h-3" />
          1,247 resumes detected
        </div>
      </div>
    ),
  },
  {
    step: "02",
    icon: Cpu,
    title: "AI Parses & Analyzes Every Resume",
    description: "Our NLP pipeline extracts 40+ structured fields from each resume — skills, experience, education, certifications, projects, and more.",
    color: "from-primary-400 to-primary-600",
    highlights: ["40+ extracted fields", "OCR for scanned PDFs", "spaCy + HuggingFace NER", "ATS score calculation"],
    visual: (
      <div className="bg-surface rounded-xl p-4 space-y-3">
        <div className="flex items-center gap-2 mb-2">
          <div className="w-2 h-2 rounded-full bg-accent-400 animate-pulse" />
          <span className="text-[11px] font-semibold text-foreground">Parsing resume_247.pdf</span>
        </div>
        <div className="space-y-2">
          {[
            { label: "Skills", value: "Python, Django, AWS, Docker, SQL", color: "text-primary-600" },
            { label: "Experience", value: "3.5 years • Senior Backend Dev", color: "text-foreground" },
            { label: "Education", value: "B.Tech CS • IIT Bombay • 2021", color: "text-foreground" },
            { label: "ATS Score", value: "92 / 100", color: "text-accent-600" },
            { label: "Location", value: "Bangalore, India", color: "text-foreground" },
          ].map((item) => (
            <div key={item.label} className="flex items-center gap-2 bg-white rounded-lg px-3 py-2 border border-border">
              <span className="text-[10px] text-muted w-20 shrink-0">{item.label}</span>
              <span className={`text-[11px] font-semibold ${item.color}`}>{item.value}</span>
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    step: "03",
    icon: Trophy,
    title: "AI Ranks & Scores All Candidates",
    description: "Describe your ideal candidate in plain English. AI converts it to weighted criteria and ranks every candidate with an explainable score.",
    color: "from-accent-400 to-accent-600",
    highlights: ["Natural language criteria", "Weighted scoring engine", "Explainable AI scores", "Top 5/10/25% ranking"],
    visual: (
      <div className="bg-surface rounded-xl p-4 space-y-3">
        <div className="bg-white rounded-lg p-3 border border-border mb-2">
          <p className="text-[10px] text-muted mb-1">Recruiter typed:</p>
          <p className="text-[11px] text-foreground font-medium italic">
            &ldquo;Python dev, Django + AWS, 2+ years, Bangalore&rdquo;
          </p>
        </div>
        {[
          { rank: 1, name: "Aisha Reddy", score: 94, top: "Top 5%", color: "text-accent-600 bg-accent-50" },
          { rank: 2, name: "Priya Mehta", score: 91, top: "Top 5%", color: "text-accent-600 bg-accent-50" },
          { rank: 3, name: "Vikram Shah", score: 87, top: "Top 10%", color: "text-primary-600 bg-primary-50" },
          { rank: 4, name: "Rahul Gupta", score: 81, top: "Top 10%", color: "text-primary-600 bg-primary-50" },
        ].map((c) => (
          <div key={c.rank} className="flex items-center gap-3 bg-white rounded-lg px-3 py-2 border border-border">
            <span className="text-xs font-bold text-muted w-4">#{c.rank}</span>
            <div className="w-6 h-6 rounded-full bg-gradient-to-br from-primary-400 to-purple-500 flex items-center justify-center text-white text-[9px] font-bold">
              {c.name.charAt(0)}
            </div>
            <span className="text-[11px] font-semibold text-foreground flex-1">{c.name}</span>
            <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${c.color}`}>{c.top}</span>
            <span className="text-sm font-black text-foreground">{c.score}</span>
          </div>
        ))}
      </div>
    ),
  },
  {
    step: "04",
    icon: Download,
    title: "Shortlist, Export & Take Action",
    description: "Review ranked candidates, compare side-by-side, add recruiter notes, generate interview kits, and export your shortlist in one click.",
    color: "from-purple-400 to-purple-600",
    highlights: ["Side-by-side comparison", "AI interview questions", "CSV / PDF / Excel export", "Bulk email invitations"],
    visual: (
      <div className="bg-surface rounded-xl p-4 space-y-3">
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: "Shortlisted", value: "47", color: "text-accent-600 bg-accent-50" },
            { label: "Reviewing", value: "23", color: "text-primary-600 bg-primary-50" },
            { label: "Rejected", value: "176", color: "text-red-500 bg-red-50" },
          ].map((s) => (
            <div key={s.label} className={`rounded-xl p-3 text-center ${s.color}`}>
              <p className="text-lg font-black">{s.value}</p>
              <p className="text-[10px] font-medium">{s.label}</p>
            </div>
          ))}
        </div>
        <div className="space-y-2">
          {["Export as CSV", "Export as PDF Report", "Send Interview Invites", "Generate Interview Kit"].map((action) => (
            <button key={action} className="w-full flex items-center gap-2 p-2.5 bg-white rounded-lg border border-border text-[11px] font-medium text-muted-foreground hover:text-foreground hover:border-primary-200 transition-colors text-left">
              <ArrowRight className="w-3 h-3 text-primary-400" />
              {action}
            </button>
          ))}
        </div>
      </div>
    ),
  },
];

export default function HowItWorksSection() {
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  const [visible, setVisible] = useState<boolean[]>(new Array(steps.length).fill(false));

  useEffect(() => {
    const observers = refs.current.map((ref, i) => {
      if (!ref) return null;
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setVisible((prev) => {
              const next = [...prev];
              next[i] = true;
              return next;
            });
          }
        },
        { threshold: 0.2 }
      );
      observer.observe(ref);
      return observer;
    });
    return () => observers.forEach((o) => o?.disconnect());
  }, []);

  return (
    <section id="how-it-works" className="section bg-surface">
      <div className="container-xl">
        {/* Header */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-border shadow-soft mb-6">
            <span className="text-sm font-semibold text-foreground">⚡ Simple 4-Step Process</span>
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-foreground mb-5">
            From <span className="gradient-text">1000 Resumes</span> to
            <br />
            <span className="gradient-text-accent">Top Candidates</span> in Minutes
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto text-balance">
            ResumeIQ eliminates manual resume screening with a streamlined 4-step
            AI workflow that works faster than any human recruiter.
          </p>
        </div>

        {/* Steps */}
        <div className="space-y-16">
          {steps.map((step, i) => {
            const Icon = step.icon;
            const isEven = i % 2 === 0;

            return (
              <div
                key={step.step}
                ref={(el) => { refs.current[i] = el; }}
                className={`grid lg:grid-cols-2 gap-10 lg:gap-16 items-center transition-all duration-700 ${
                  visible[i] ? "opacity-100 translate-y-0" : "opacity-0 translate-y-12"
                }`}
              >
                {/* Content */}
                <div className={`flex flex-col gap-6 ${isEven ? "lg:order-1" : "lg:order-2"} max-w-2xl`}>
                  <div className="flex flex-wrap items-center gap-4">
                    <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${step.color} flex items-center justify-center shadow-soft shrink-0`}>
                      <Icon className="w-7 h-7 text-white" />
                    </div>
                    <span className="text-4xl sm:text-5xl font-black text-border">{step.step}</span>
                  </div>

                  <div>
                    <h3 className="text-2xl lg:text-3xl font-black text-foreground mb-4">{step.title}</h3>
                    <p className="text-muted-foreground leading-relaxed text-balance">{step.description}</p>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    {step.highlights.map((h) => (
                      <div key={h} className="flex items-center gap-2">
                        <CheckCircle className="w-4 h-4 text-accent-500 shrink-0" />
                        <span className="text-sm font-medium text-foreground">{h}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Visual */}
                <div className={`${isEven ? "lg:order-2" : "lg:order-1"} w-full`}>
                  <div className="card p-4 shadow-hover overflow-hidden">
                    {step.visual}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
