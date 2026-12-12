"use client";

import { useState } from "react";
import { Star, ChevronLeft, ChevronRight, Quote } from "lucide-react";

const testimonials = [
  {
    name: "Priya Sharma",
    role: "Head of Talent Acquisition",
    company: "TechCorp India",
    avatar: "PS",
    color: "from-primary-400 to-primary-600",
    rating: 5,
    text: "ResumeIQ reduced our screening time from 2 weeks to 4 hours. We processed 800 applications for a senior role and had a shortlist of 12 perfectly matched candidates by end of day. The AI explanations helped us justify every decision to leadership.",
    metric: "95% time saved",
    metricLabel: "in screening",
  },
  {
    name: "Rahul Mehta",
    role: "Engineering Recruiter",
    company: "FinTech Startup",
    avatar: "RM",
    color: "from-accent-400 to-accent-600",
    rating: 5,
    text: "The natural language query feature is mind-blowing. I typed 'backend developer with microservices experience who can join within 30 days' and it instantly filtered 1200 resumes to 23 candidates. Every single one was a great fit.",
    metric: "1200 → 23",
    metricLabel: "candidates in seconds",
  },
  {
    name: "Anjali Krishnan",
    role: "HR Director",
    company: "Bangalore Unicorn",
    avatar: "AK",
    color: "from-purple-400 to-purple-600",
    rating: 5,
    text: "We were drowning in resumes from campus placements — 3000 applications in 48 hours. ResumeIQ processed all of them automatically, gave us a ranked list by role fit, and even generated interview questions for each shortlisted candidate.",
    metric: "3000 resumes",
    metricLabel: "processed in 2 hours",
  },
  {
    name: "David Chen",
    role: "Global Talent Lead",
    company: "MNC Technology",
    avatar: "DC",
    color: "from-blue-400 to-blue-600",
    rating: 5,
    text: "The Google Drive integration was seamless. Our hiring managers drop resumes in a shared folder and the platform automatically processes, scores, and notifies us. The ATS compatibility checker also helped us improve our job posting templates.",
    metric: "40+ roles managed",
    metricLabel: "simultaneously",
  },
  {
    name: "Meera Iyer",
    role: "Recruitment Manager",
    company: "EdTech Leader",
    avatar: "MI",
    color: "from-pink-400 to-pink-600",
    rating: 5,
    text: "The candidate comparison feature saves us hours of back-and-forth. We can put 5 finalists side by side and see every dimension — skills, experience, education, project quality — in one view. Our interview-to-hire ratio improved by 60%.",
    metric: "60% better",
    metricLabel: "interview-to-hire ratio",
  },
];

export default function TestimonialsSection() {
  const [active, setActive] = useState(0);

  const prev = () => setActive((a) => (a - 1 + testimonials.length) % testimonials.length);
  const next = () => setActive((a) => (a + 1) % testimonials.length);

  const t = testimonials[active];

  return (
    <section id="testimonials" className="section bg-background">
      <div className="container-xl">
        {/* Header */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-yellow-50 border border-yellow-100 mb-6">
            <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
            <span className="text-sm font-semibold text-yellow-700">Loved by Recruiters Worldwide</span>
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-foreground mb-5">
            What Recruiters Say About{" "}
            <span className="gradient-text">ResumeIQ</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-xl mx-auto">
            Join 500+ talent teams who&apos;ve transformed their hiring with AI-powered screening.
          </p>
        </div>

        {/* Main testimonial */}
        <div className="max-w-4xl mx-auto mb-8">
          <div className="card p-8 lg:p-12 relative overflow-hidden w-full">
            {/* Quote icon */}
            <Quote className="absolute top-6 right-8 w-16 h-16 text-primary-100" />

            <div className="flex flex-col lg:flex-row gap-8 items-start">
              {/* Avatar & info */}
              <div className="flex flex-col items-center gap-3 shrink-0">
                <div className={`w-20 h-20 rounded-2xl bg-gradient-to-br ${t.color} flex items-center justify-center text-white text-2xl font-black shadow-soft`}>
                  {t.avatar}
                </div>
                <div className="text-center">
                  <p className="font-bold text-foreground">{t.name}</p>
                  <p className="text-sm text-muted-foreground">{t.role}</p>
                  <p className="text-xs font-semibold text-primary-500">{t.company}</p>
                </div>
                <div className="flex gap-0.5">
                  {[...Array(t.rating)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>
                {/* Metric */}
                <div className="bg-primary-50 rounded-xl px-4 py-3 text-center border border-primary-100">
                  <p className="text-xl font-black gradient-text">{t.metric}</p>
                  <p className="text-[10px] text-muted-foreground">{t.metricLabel}</p>
                </div>
              </div>

              {/* Text */}
              <div className="flex-1">
                <p className="text-lg lg:text-xl text-foreground leading-relaxed font-medium italic break-words whitespace-normal">
                  &ldquo;{t.text}&rdquo;
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-center gap-4 mb-10">
          <button
            id="testimonial-prev"
            onClick={prev}
            className="w-10 h-10 rounded-full border border-border bg-white flex items-center justify-center hover:border-primary-300 hover:bg-primary-50 transition-all"
            aria-label="Previous testimonial"
          >
            <ChevronLeft className="w-5 h-5 text-foreground" />
          </button>
          <div className="flex gap-2">
            {testimonials.map((_, i) => (
              <button
                key={i}
                onClick={() => setActive(i)}
                className={`rounded-full transition-all duration-300 ${
                  i === active ? "w-8 h-2.5 bg-primary-500" : "w-2.5 h-2.5 bg-border hover:bg-primary-300"
                }`}
                aria-label={`Testimonial ${i + 1}`}
              />
            ))}
          </div>
          <button
            id="testimonial-next"
            onClick={next}
            className="w-10 h-10 rounded-full border border-border bg-white flex items-center justify-center hover:border-primary-300 hover:bg-primary-50 transition-all"
            aria-label="Next testimonial"
          >
            <ChevronRight className="w-5 h-5 text-foreground" />
          </button>
        </div>

        {/* Mini testimonial avatars */}
        <div className="flex items-center justify-center gap-4 flex-wrap">
          {testimonials.map((tm, i) => (
            <button
              key={tm.name}
              onClick={() => setActive(i)}
              className={`flex items-center gap-3 px-4 py-2 rounded-full border transition-all duration-200 ${
                i === active
                  ? "border-primary-300 bg-primary-50 shadow-soft"
                  : "border-border bg-white hover:border-primary-200"
              }`}
            >
              <div className={`w-7 h-7 rounded-full bg-gradient-to-br ${tm.color} flex items-center justify-center text-white text-[10px] font-bold`}>
                {tm.avatar}
              </div>
              <div className="text-left">
                <p className="text-xs font-semibold text-foreground">{tm.name}</p>
                <p className="text-[10px] text-muted">{tm.company}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
