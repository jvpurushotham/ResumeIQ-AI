"use client";

import {
  FolderOpen,
  Brain,
  BarChart3,
  Sliders,
  Download,
  ShieldCheck,
  Zap,
  Search,
  FileText,
  Star,
  ArrowRight,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

const features = [
  {
    icon: FolderOpen,
    title: "Google Drive Integration",
    description: "Connect your Google Drive folder. ResumeIQ automatically syncs and processes every resume as it arrives — no manual uploads.",
    color: "from-blue-400 to-blue-600",
    bg: "bg-blue-50",
    badge: "Auto-Sync",
    stats: "1-click connect",
  },
  {
    icon: Brain,
    title: "AI Candidate Ranking",
    description: "GPT-4 powered ranking engine evaluates each candidate holistically — skills, experience, education, projects, and culture fit.",
    color: "from-primary-400 to-primary-600",
    bg: "bg-primary-50",
    badge: "GPT-4",
    stats: "10x faster",
  },
  {
    icon: FileText,
    title: "Smart Resume Parsing",
    description: "Extract 40+ structured fields from any PDF, DOCX, or scanned resume using NLP, OCR, and Named Entity Recognition.",
    color: "from-accent-400 to-accent-600",
    bg: "bg-accent-50",
    badge: "40+ fields",
    stats: "99% accuracy",
  },
  {
    icon: Sliders,
    title: "Custom Screening Criteria",
    description: "Just describe your ideal candidate in plain English. AI converts it into weighted scoring parameters — no manual filter setup.",
    color: "from-purple-400 to-purple-600",
    bg: "bg-purple-50",
    badge: "Natural Language",
    stats: "< 5 seconds",
  },
  {
    icon: BarChart3,
    title: "Analytics Dashboard",
    description: "Interactive charts for skill distribution, experience levels, location heatmaps, hiring funnel, and candidate quality metrics.",
    color: "from-pink-400 to-pink-600",
    bg: "bg-pink-50",
    badge: "Real-time",
    stats: "15+ chart types",
  },
  {
    icon: Download,
    title: "Export Shortlisted Candidates",
    description: "Download ranked shortlists as CSV, Excel, or PDF. Send interview invitations in bulk with customized email templates.",
    color: "from-orange-400 to-orange-500",
    bg: "bg-orange-50",
    badge: "Multi-format",
    stats: "1-click export",
  },
  {
    icon: ShieldCheck,
    title: "ATS Compatibility Checker",
    description: "Evaluate each resume's ATS score based on formatting, sections, keywords, fonts, and readability — with actionable suggestions.",
    color: "from-teal-400 to-teal-600",
    bg: "bg-teal-50",
    badge: "ATS Score",
    stats: "Industry standard",
  },
  {
    icon: Zap,
    title: "Bulk Resume Processing",
    description: "Process 10,000+ resumes simultaneously using background job queues, Redis caching, and real-time WebSocket progress updates.",
    color: "from-yellow-400 to-yellow-600",
    bg: "bg-yellow-50",
    badge: "10K+ resumes",
    stats: "Sub-minute",
  },
  {
    icon: Search,
    title: "Natural Language Search",
    description: "Ask questions like \"Show candidates with Kubernetes but no AWS\" or \"Find IIT graduates with ML experience\" — AI finds them instantly.",
    color: "from-indigo-400 to-indigo-600",
    bg: "bg-indigo-50",
    badge: "Semantic Search",
    stats: "FAISS powered",
  },
];

function FeatureCard({ feature, index }: { feature: typeof features[0]; index: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setVisible(true); },
      { threshold: 0.1 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  const Icon = feature.icon;

  return (
    <div
      ref={ref}
      className={`card p-6 group cursor-pointer transition-all duration-500 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}
      style={{ transitionDelay: `${(index % 3) * 100}ms` }}
    >
      <div className="flex items-start justify-between mb-4">
        <div className={`feature-icon bg-gradient-to-br ${feature.color}`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className="badge-primary text-[10px]">{feature.badge}</span>
          <span className="text-[10px] text-muted font-medium">{feature.stats}</span>
        </div>
      </div>

      <h3 className="font-bold text-foreground text-lg mb-2 group-hover:text-primary-600 transition-colors">
        {feature.title}
      </h3>
      <p className="text-sm text-muted-foreground leading-relaxed">
        {feature.description}
      </p>

      <div className="mt-4 flex items-center gap-2 text-primary-500 text-sm font-medium opacity-0 group-hover:opacity-100 transition-all duration-200 translate-x-0 group-hover:translate-x-1">
        Learn more <ArrowRight className="w-4 h-4" />
      </div>
    </div>
  );
}

export default function FeaturesSection() {
  const [activeCategory, setActiveCategory] = useState("All");
  const categories = ["All", "AI", "Parsing", "Analytics", "Integration"];

  return (
    <section id="features" className="section bg-background">
      <div className="container-xl">
        {/* Header */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary-50 border border-primary-100 mb-6">
            <Star className="w-4 h-4 text-primary-500" />
            <span className="text-sm font-semibold text-primary-600">Everything You Need</span>
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-foreground mb-5">
            Powerful Features Built for{" "}
            <span className="gradient-text">Modern Recruiters</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto text-balance">
            From resume ingestion to final shortlist — ResumeIQ automates every step
            of your hiring workflow with enterprise-grade AI.
          </p>
        </div>

        {/* Category filter */}
        <div className="flex items-center justify-center gap-2 mb-12 flex-wrap">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-5 py-2 rounded-full text-sm font-semibold transition-all duration-200 ${
                activeCategory === cat
                  ? "bg-primary-500 text-white shadow-soft"
                  : "bg-surface text-muted-foreground hover:bg-primary-50 hover:text-primary-600"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Feature grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, i) => (
            <FeatureCard key={feature.title} feature={feature} index={i} />
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="mt-16 text-center">
          <div className="inline-flex flex-col sm:flex-row items-center gap-4 p-6 card bg-gradient-to-r from-primary-50 via-white to-accent-50">
            <div className="text-left">
              <p className="font-bold text-foreground">Ready to automate your hiring?</p>
              <p className="text-sm text-muted-foreground">Join 500+ companies already using ResumeIQ</p>
            </div>
            <a href="/signup" className="btn-primary shrink-0">
              <Zap className="w-4 h-4" />
              Get Started Free
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
