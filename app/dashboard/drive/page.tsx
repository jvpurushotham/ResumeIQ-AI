"use client";
import { FolderOpen, RefreshCw, CheckCircle2 } from "lucide-react";

export default function DrivePage() {
  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h1 className="text-2xl font-black text-foreground flex items-center gap-2"><FolderOpen className="w-7 h-7 text-primary-500" />Google Drive Sync</h1>
        <p className="text-muted-foreground text-sm mt-1">Auto-sync resumes from your Google Drive folders.</p>
      </div>
      <div className="grid md:grid-cols-2 gap-6">
        <div className="card p-6">
          <h3 className="font-bold text-foreground mb-4">Connected Folders</h3>
          <div className="space-y-3">
            {[
              { name: "HR/Applications/Q3-2024", files: 1247, synced: "2 min ago", status: "Active" },
              { name: "HR/Applications/Backend-Roles", files: 834, synced: "15 min ago", status: "Active" },
              { name: "Campus-Hiring/2024", files: 567, synced: "1 hour ago", status: "Paused" },
            ].map((folder) => (
              <div key={folder.name} className="flex items-center gap-4 p-4 rounded-xl bg-surface">
                <FolderOpen className="w-8 h-8 text-blue-400 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">{folder.name}</p>
                  <p className="text-xs text-muted">{folder.files} files • Last synced {folder.synced}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${folder.status === "Active" ? "bg-accent-50 text-accent-700" : "bg-orange-50 text-orange-600"}`}>{folder.status}</span>
                  <button className="p-1.5 rounded-lg hover:bg-white transition-colors"><RefreshCw className="w-3.5 h-3.5 text-primary-400" /></button>
                </div>
              </div>
            ))}
          </div>
          <button className="btn-primary w-full justify-center mt-4"><FolderOpen className="w-4 h-4" />Connect New Folder</button>
        </div>
        <div className="card p-6">
          <h3 className="font-bold text-foreground mb-4">Sync Activity</h3>
          <div className="space-y-3">
            {[
              { text: "47 new resumes synced from Q3-2024", time: "2 min ago", type: "success" },
              { text: "Sync completed for Backend-Roles", time: "15 min ago", type: "success" },
              { text: "12 resumes processed", time: "30 min ago", type: "info" },
              { text: "Auto-sync triggered", time: "1 hr ago", type: "info" },
            ].map((log, i) => (
              <div key={i} className="flex items-start gap-3 p-3 rounded-xl hover:bg-surface transition-colors">
                <CheckCircle2 className={`w-4 h-4 mt-0.5 ${log.type === "success" ? "text-accent-500" : "text-primary-400"}`} />
                <div>
                  <p className="text-sm text-foreground">{log.text}</p>
                  <p className="text-xs text-muted">{log.time}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
