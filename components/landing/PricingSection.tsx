"use client";

import { Check, Zap, Shield, Building2 } from "lucide-react";

const plans = [
  {
    name: "Starter",
    icon: Zap,
    price: "Free",
    period: "",
    description: "Perfect for individual recruiters and small teams trying AI screening.",
    color: "from-blue-400 to-blue-600",
    popular: false,
    features: [
      "Up to 500 resumes/month",
      "Basic resume parsing (20 fields)",
      "AI screening assistant",
      "Basic ranking & scoring",
      "CSV export",
      "Email support",
      "1 active job pipeline",
      "Google Drive integration",
    ],
    cta: "Get Started Free",
    ctaStyle: "btn-secondary w-full justify-center",
  },
  {
    name: "Professional",
    icon: Shield,
    price: "$49",
    period: "/month",
    description: "For growing teams that need full AI power, analytics, and integrations.",
    color: "from-primary-400 to-primary-600",
    popular: true,
    features: [
      "Up to 5,000 resumes/month",
      "Full parsing (40+ fields)",
      "GPT-4 AI evaluation",
      "Weighted scoring engine",
      "Advanced analytics dashboard",
      "CSV, Excel & PDF export",
      "10 active job pipelines",
      "Candidate comparison",
      "AI interview kit generator",
      "Skill gap detection",
      "ATS compatibility checker",
      "Priority support",
    ],
    cta: "Start 14-Day Free Trial",
    ctaStyle: "btn-primary w-full justify-center",
  },
  {
    name: "Enterprise",
    icon: Building2,
    price: "Custom",
    period: "",
    description: "Unlimited scale, dedicated infrastructure, SSO, and custom integrations.",
    color: "from-purple-400 to-purple-600",
    popular: false,
    features: [
      "Unlimited resumes",
      "Dedicated AI infrastructure",
      "Custom scoring models",
      "HRMS/ATS REST API",
      "SSO & SAML integration",
      "Custom roles & permissions",
      "Unlimited job pipelines",
      "White-label option",
      "Dedicated account manager",
      "SLA guarantee (99.9%)",
      "On-premise deployment option",
      "24/7 premium support",
    ],
    cta: "Contact Sales",
    ctaStyle: "btn-accent w-full justify-center",
  },
];

export default function PricingSection() {
  return (
    <section id="pricing" className="section bg-background">
      <div className="container-xl">
        {/* Header */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary-50 border border-primary-100 mb-6">
            <span className="text-sm font-semibold text-primary-600">Simple, Transparent Pricing</span>
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-foreground mb-5">
            Start Free, <span className="gradient-text">Scale as You Grow</span>
          </h2>
          <p className="text-lg text-muted-foreground max-w-xl mx-auto">
            No hidden fees. No long-term contracts. Upgrade or downgrade anytime.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 items-start max-w-5xl mx-auto">
          {plans.map((plan) => {
            const Icon = plan.icon;
            return (
              <div
                key={plan.name}
                id={`pricing-${plan.name.toLowerCase()}`}
                className={`relative card p-8 flex flex-col gap-6 transition-all duration-300 w-full ${
                  plan.popular
                    ? "border-primary-300 shadow-hover ring-2 ring-primary-200 lg:scale-105"
                    : ""
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                    <span className="px-4 py-1.5 rounded-full text-xs font-bold text-white bg-primary-gradient shadow-soft">
                      ⭐ Most Popular
                    </span>
                  </div>
                )}

                {/* Icon & Name */}
                <div>
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${plan.color} flex items-center justify-center mb-4 shadow-soft`}>
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <h3 className="text-xl font-black text-foreground mb-1">{plan.name}</h3>
                  <p className="text-sm text-muted-foreground leading-snug">{plan.description}</p>
                </div>

                {/* Price */}
                <div className="flex items-end gap-1">
                  <span className="text-4xl font-black text-foreground">{plan.price}</span>
                  {plan.period && <span className="text-muted-foreground mb-1">{plan.period}</span>}
                </div>

                {/* CTA */}
                <a href="/signup" className={plan.ctaStyle}>
                  {plan.cta}
                </a>

                {/* Features */}
                <div className="space-y-3 pt-2 border-t border-border">
                  {plan.features.map((feature) => (
                    <div key={feature} className="flex items-start gap-3">
                      <Check className="w-4 h-4 text-accent-500 mt-0.5 shrink-0" />
                      <span className="text-sm text-muted-foreground">{feature}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Trust badges */}
        <div className="mt-16 flex flex-wrap items-center justify-center gap-6 text-sm text-muted-foreground">
          {[
            "✅ No credit card required",
            "🔒 SOC 2 compliant",
            "⚡ Setup in 5 minutes",
            "🔄 Cancel anytime",
            "💳 Secure payments via Stripe",
          ].map((badge) => (
            <span key={badge} className="flex items-center gap-1 font-medium">{badge}</span>
          ))}
        </div>
      </div>
    </section>
  );
}
