"use client";
import { Settings, User, Bell, Shield, Key } from "lucide-react";

export default function SettingsPage() {
  return (
    <div className="space-y-6 animate-fade-up">
      <div><h1 className="text-2xl font-black text-foreground flex items-center gap-2"><Settings className="w-7 h-7 text-primary-500" />Settings</h1>
      <p className="text-muted-foreground text-sm mt-1">Manage your account, notifications, and API access.</p></div>
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-2">
          {[
            { icon: User, label: "Profile", active: true },
            { icon: Bell, label: "Notifications" },
            { icon: Shield, label: "Security" },
            { icon: Key, label: "API Keys" },
          ].map(({ icon: Icon, label, active }) => (
            <button key={label} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${active ? "bg-primary-50 text-primary-600 border border-primary-100" : "text-muted-foreground hover:bg-surface"}`}>
              <Icon className="w-4 h-4" />{label}
            </button>
          ))}
        </div>
        <div className="lg:col-span-2 card p-6">
          <h3 className="font-bold text-foreground mb-6">Profile Settings</h3>
          <div className="space-y-4">
            {[
              { label: "Full Name", value: "Priya Sharma", type: "text" },
              { label: "Email", value: "priya@company.com", type: "email" },
              { label: "Company", value: "TechCorp India", type: "text" },
              { label: "Role", value: "Head of Talent", type: "text" },
            ].map((f) => (
              <div key={f.label}>
                <label className="block text-sm font-semibold text-foreground mb-2">{f.label}</label>
                <input type={f.type} className="input" defaultValue={f.value} />
              </div>
            ))}
            <button className="btn-primary mt-2">Save Changes</button>
          </div>
        </div>
      </div>
    </div>
  );
}
