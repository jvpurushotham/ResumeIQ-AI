import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";
import { AuthProvider } from "@/context/AuthContext";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["300", "400", "500", "600", "700", "800", "900"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "ResumeIQ AI – Intelligent Resume Screening & Candidate Ranking Platform",
  description:
    "Screen 1000+ resumes in minutes using AI. Automate resume parsing, candidate scoring, ranking, and shortlisting with ResumeIQ AI — the enterprise-grade AI-powered recruitment platform.",
  keywords: [
    "AI resume screening",
    "candidate ranking",
    "resume parser",
    "HR automation",
    "ATS",
    "applicant tracking",
    "recruitment AI",
    "resume scoring",
  ],
  authors: [{ name: "ResumeIQ AI" }],
  openGraph: {
    title: "ResumeIQ AI – AI-Powered Resume Screening Platform",
    description: "Screen 1000+ resumes in minutes using AI.",
    type: "website",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "ResumeIQ AI",
    description: "Screen 1000+ resumes in minutes using AI.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#6366F1",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans antialiased bg-background text-foreground">
        <AuthProvider>
          {children}
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: "white",
                border: "1px solid #E2E8F0",
                borderRadius: "12px",
                fontFamily: "Inter, sans-serif",
              },
            }}
          />
        </AuthProvider>
      </body>
    </html>
  );
}
