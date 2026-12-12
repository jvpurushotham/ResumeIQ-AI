"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Sparkles, LayoutDashboard, Users, FileText, Brain,
  BarChart3, Settings, Bell, Search, ChevronDown,
  FolderOpen, Upload, Star, LogOut, Menu, X,
  Briefcase, Download, SlidersHorizontal
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
  { icon: FileText, label: "Resumes", href: "/dashboard/resumes" },
  { icon: Users, label: "Candidates", href: "/dashboard/candidates" },
  { icon: Brain, label: "AI Screening", href: "/dashboard/screening" },
  { icon: Briefcase, label: "Jobs", href: "/dashboard/jobs" },
  { icon: BarChart3, label: "Analytics", href: "/dashboard/analytics" },
  { icon: FolderOpen, label: "Drive Sync", href: "/dashboard/drive" },
  { icon: Download, label: "Exports", href: "/dashboard/exports" },
  { icon: SlidersHorizontal, label: "Settings", href: "/dashboard/settings" },
];

const notifications = [
  { text: "1,247 resumes processed", time: "2 min ago", type: "success" },
  { text: "New Drive sync complete", time: "15 min ago", type: "info" },
  { text: "Top candidates shortlisted", time: "1 hr ago", type: "success" },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [notifOpen, setNotifOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside className={cn(
        "fixed top-0 left-0 h-full bg-white border-r border-border z-40 flex flex-col transition-all duration-300",
        sidebarOpen ? "w-64" : "w-16"
      )}>
        {/* Logo */}
        <div className="flex items-center gap-3 h-16 px-4 border-b border-border">
          <Link href="/dashboard" className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-xl bg-primary-gradient flex items-center justify-center shadow-soft">
              <Sparkles className="w-4.5 h-4.5 text-white" />
            </div>
            {sidebarOpen && (
              <span className="font-black text-lg text-foreground whitespace-nowrap">
                Resume<span className="gradient-text">IQ</span>
              </span>
            )}
          </Link>
          <button
            className="ml-auto p-1.5 rounded-lg hover:bg-surface transition-colors"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle sidebar"
          >
            {sidebarOpen ? <X className="w-4 h-4 text-muted" /> : <Menu className="w-4 h-4 text-muted" />}
          </button>
        </div>

        {/* Nav items */}
        <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto scrollbar-hide">
          {navItems.map(({ icon: Icon, label, href }) => {
            const active = pathname === href || (href !== "/dashboard" && pathname?.startsWith(href));
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group",
                  active
                    ? "bg-primary-50 text-primary-600 shadow-soft"
                    : "text-muted-foreground hover:bg-surface hover:text-foreground"
                )}
                title={!sidebarOpen ? label : undefined}
              >
                <Icon className={cn("w-5 h-5 shrink-0", active ? "text-primary-500" : "text-muted group-hover:text-foreground")} />
                {sidebarOpen && <span className="whitespace-nowrap">{label}</span>}
                {sidebarOpen && active && (
                  <div className="ml-auto w-1.5 h-1.5 rounded-full bg-primary-500" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* User section */}
        <div className="px-2 py-4 border-t border-border">
          {sidebarOpen ? (
            <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-surface transition-colors cursor-pointer">
              <div className="w-8 h-8 rounded-full bg-primary-gradient flex items-center justify-center text-white text-xs font-bold shrink-0">
                PS
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">Priya Sharma</p>
                <p className="text-xs text-muted truncate">Head of Talent</p>
              </div>
              <Settings className="w-4 h-4 text-muted shrink-0" />
            </div>
          ) : (
            <div className="flex justify-center">
              <div className="w-8 h-8 rounded-full bg-primary-gradient flex items-center justify-center text-white text-xs font-bold">
                PS
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Main */}
      <div className={cn("flex-1 flex flex-col transition-all duration-300", sidebarOpen ? "ml-64" : "ml-16")}>
        {/* Top bar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-border flex items-center px-6 gap-4">
          {/* Search */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
            <input
              type="search"
              placeholder="Search candidates, skills, companies..."
              className="input pl-10 py-2 text-sm bg-surface"
            />
          </div>

          <div className="flex items-center gap-3 ml-auto">
            {/* Upload button */}
            <Link href="/dashboard/resumes" className="btn-primary text-sm py-2 px-4">
              <Upload className="w-4 h-4" />
              Upload Resumes
            </Link>

            {/* Notifications */}
            <div className="relative">
              <button
                id="notifications-btn"
                className="relative w-9 h-9 rounded-lg border border-border bg-white flex items-center justify-center hover:bg-surface transition-colors"
                onClick={() => setNotifOpen(!notifOpen)}
              >
                <Bell className="w-4 h-4 text-muted" />
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-primary-500 text-white text-[9px] font-bold flex items-center justify-center">
                  3
                </span>
              </button>
              {notifOpen && (
                <div className="absolute right-0 top-12 w-80 card shadow-hover p-2 animate-fade-up">
                  <p className="text-xs font-bold text-foreground px-3 py-2">Notifications</p>
                  {notifications.map((n, i) => (
                    <div key={i} className="flex items-start gap-3 px-3 py-2.5 rounded-lg hover:bg-surface transition-colors">
                      <div className={`w-2 h-2 rounded-full mt-1.5 ${n.type === "success" ? "bg-accent-400" : "bg-primary-400"}`} />
                      <div>
                        <p className="text-sm text-foreground font-medium">{n.text}</p>
                        <p className="text-xs text-muted">{n.time}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* User */}
            <button
              id="user-menu-btn"
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-border bg-white hover:bg-surface transition-colors"
              onClick={() => setUserOpen(!userOpen)}
            >
              <div className="w-7 h-7 rounded-full bg-primary-gradient flex items-center justify-center text-white text-[10px] font-bold">
                PS
              </div>
              <span className="text-sm font-semibold text-foreground hidden sm:block">Priya</span>
              <ChevronDown className="w-3.5 h-3.5 text-muted" />
            </button>
            {userOpen && (
              <div className="absolute right-6 top-14 w-48 card shadow-hover p-2 animate-fade-up z-50">
                <Link href="/dashboard/settings" className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-surface text-sm text-foreground transition-colors">
                  <Settings className="w-4 h-4 text-muted" /> Settings
                </Link>
                <Link href="/" className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-red-50 text-sm text-red-500 transition-colors">
                  <LogOut className="w-4 h-4" /> Sign Out
                </Link>
              </div>
            )}
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-6 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
