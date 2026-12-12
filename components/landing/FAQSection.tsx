"use client";

import { useState } from "react";
import { ChevronDown, HelpCircle } from "lucide-react";
import { cn } from "@/lib/utils";

const faqs = [
  {
    q: "How does ResumeIQ AI parse resumes?",
    a: "ResumeIQ uses a multi-layer parsing pipeline: PyMuPDF/pdfplumber for text extraction, Tesseract OCR for scanned documents, spaCy for Named Entity Recognition, and HuggingFace models for skill and role classification. We extract 40+ structured fields from every resume regardless of format or layout.",
  },
  {
    q: "How accurate is the AI scoring?",
    a: "Our scoring engine achieves 94%+ correlation with expert recruiter judgments in blind tests. Each score is fully explainable — you can see exactly why a candidate received their score (+20 for Python match, -5 for missing AWS, etc.). Recruiters can also adjust weights and re-rank at any time.",
  },
  {
    q: "Does it work with all resume formats?",
    a: "Yes. ResumeIQ handles PDF, DOCX, DOC, and even image-based scanned resumes via OCR. It also works with LinkedIn PDFs, custom templates, and ATS-exported files. If a resume is readable by humans, our AI can parse it.",
  },
  {
    q: "How does Google Drive integration work?",
    a: "You connect your Google account and select a Drive folder. ResumeIQ monitors that folder in real-time — whenever a new resume is added (manually or via Google Forms), it's automatically fetched, parsed, scored, and added to your ranked candidate list. No manual uploads needed.",
  },
  {
    q: "Is candidate data kept secure and private?",
    a: "Absolutely. All files are encrypted at rest (AES-256) and in transit (TLS 1.3). We're GDPR-compliant and support data deletion requests. Resume data is never shared across companies, and you can delete all candidate data at any time. We also offer single-tenant deployment for enterprise customers.",
  },
  {
    q: "Can multiple recruiters collaborate?",
    a: "Yes. ResumeIQ supports role-based access control with Recruiter, HR Manager, and Admin roles. Multiple team members can view candidates, add notes, change statuses, and see the full audit trail of who did what and when.",
  },
  {
    q: "How many resumes can it process?",
    a: "Our free plan supports up to 500 resumes/month. Pro plans handle 5,000+ and Enterprise plans are unlimited with dedicated infrastructure. Processing happens in the background using Redis queues and parallel workers — you see live progress updates via WebSocket.",
  },
  {
    q: "Do I need an OpenAI API key?",
    a: "You can start using ResumeIQ without your own API key — our platform handles AI costs within your subscription. If you prefer to bring your own OpenAI key for full control and cost visibility, that's also supported on Pro and Enterprise plans.",
  },
  {
    q: "Can I integrate ResumeIQ with our existing ATS?",
    a: "Yes. ResumeIQ exposes a full REST API that can integrate with Greenhouse, Lever, Workday, SAP SuccessFactors, and any custom HRMS. We also support webhook notifications when candidates are shortlisted or status changes occur.",
  },
  {
    q: "What makes ResumeIQ different from other ATS tools?",
    a: "Traditional ATS tools are passive — they store resumes. ResumeIQ is active — it reads, understands, ranks, and explains. The key differentiators are: natural language screening (no manual filter setup), explainable AI scores, real-time semantic search, AI-generated interview kits, and skill gap analysis for each candidate.",
  },
];

function FAQItem({ faq, index }: { faq: typeof faqs[0]; index: number }) {
  const [open, setOpen] = useState(false);

  return (
    <div className={`border border-border rounded-xl overflow-hidden transition-all duration-200 ${open ? "shadow-soft" : ""}`}>
      <button
        id={`faq-item-${index}`}
        className="w-full flex items-center justify-between gap-4 px-6 py-5 text-left bg-white hover:bg-surface transition-colors"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
      >
        <span className="font-semibold text-foreground leading-snug break-words">{faq.q}</span>
        <ChevronDown
          className={cn("w-5 h-5 text-muted shrink-0 transition-transform duration-300", open && "rotate-180 text-primary-500")}
        />
      </button>
      {open && (
        <div className="px-6 pb-5 bg-white border-t border-border animate-fade-up">
          <p className="text-muted-foreground leading-relaxed pt-4">{faq.a}</p>
        </div>
      )}
    </div>
  );
}

export default function FAQSection() {
  return (
    <section id="faq" className="section bg-surface">
      <div className="container-xl">
        {/* Header */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-border shadow-soft mb-6">
            <HelpCircle className="w-4 h-4 text-primary-500" />
            <span className="text-sm font-semibold text-foreground">Frequently Asked Questions</span>
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-foreground mb-5">
            Got Questions? <span className="gradient-text">We&apos;ve Got Answers</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-xl mx-auto">
            Everything you need to know about ResumeIQ AI. Can&apos;t find your answer?{" "}
            <a href="mailto:hello@resumeiq.ai" className="text-primary-500 font-semibold hover:underline">
              Contact us
            </a>
            .
          </p>
        </div>

        <div className="max-w-3xl mx-auto space-y-3">
          {faqs.map((faq, i) => (
            <FAQItem key={i} faq={faq} index={i} />
          ))}
        </div>

        {/* CTA */}
        <div className="text-center mt-12">
          <p className="text-muted-foreground mb-4">Still have questions?</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <a href="mailto:hello@resumeiq.ai" className="btn-secondary text-sm px-6 py-3">
              Email Us
            </a>
            <a href="/signup" className="btn-primary text-sm px-6 py-3">
              Start Free Trial
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
