"use client";

import { useState, useEffect } from "react";
import { Settings, Save, Key, Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";

const enrichmentProviders = [
  { name: "Company Info", id: "company-info" },
  { name: "Email Finder", id: "email-finder" },
  { name: "Phone Finder", id: "phone-finder" },
  { name: "LinkedIn Lookup", id: "linkedin-lookup" },
  { name: "Job Changes", id: "job-changes" },
  { name: "AI Research Agent", id: "ai-research" },
];

const preferences = [
  { label: "Compact row height", description: "Use smaller row heights in table views" },
  { label: "Show row numbers", description: "Display row numbers in the first column" },
  { label: "Auto-save changes", description: "Automatically save cell edits" },
];

export default function SettingsPage() {
  const [workspaceName, setWorkspaceName] = useState("");
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [displayName, setDisplayName] = useState("User");

  useEffect(() => {
    fetch("/api/workspaces")
      .then((res) => res.json())
      .then((data) => {
        if (data.length > 0) {
          setWorkspaceName(data[0].name);
          setWorkspaceId(data[0].id);
        }
      })
      .catch(console.error);
  }, []);

  const saveWorkspace = async () => {
    if (!workspaceId) return;
    setSaving(true);
    try {
      await fetch(`/api/workspaces/${workspaceId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: workspaceName }),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="mt-1 text-muted-foreground">Manage your workspace and preferences.</p>
      </div>

      {/* Workspace */}
      <section className="mb-8">
        <h2 className="mb-4 text-lg font-semibold">Workspace</h2>
        <div className="space-y-4 rounded-lg border bg-white p-5">
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Workspace Name</label>
            <div className="flex gap-2">
              <Input
                value={workspaceName}
                onChange={(e) => setWorkspaceName(e.target.value)}
                placeholder="My Workspace"
              />
              <Button onClick={saveWorkspace} disabled={saving} className="gap-2">
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {saved ? "Saved!" : "Save"}
              </Button>
            </div>
          </div>
        </div>
      </section>

      <Separator className="mb-8" />

      {/* Account */}
      <section className="mb-8">
        <h2 className="mb-4 text-lg font-semibold">Account</h2>
        <div className="space-y-4 rounded-lg border bg-white p-5">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-500 text-sm font-medium text-white">
              {displayName.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 space-y-1.5">
              <label className="text-sm font-medium">Display Name</label>
              <Input
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your name"
              />
            </div>
          </div>
        </div>
      </section>

      <Separator className="mb-8" />

      {/* API Keys */}
      <section className="mb-8">
        <div className="mb-4 flex items-center gap-2">
          <h2 className="text-lg font-semibold">API Keys</h2>
          <Badge variant="secondary" className="text-[10px]">Demo</Badge>
        </div>
        <div className="space-y-3 rounded-lg border bg-white p-5">
          <p className="text-sm text-muted-foreground">
            Configure API keys for enrichment providers. In this demo, all providers use mock data.
          </p>
          <div className="space-y-3">
            {enrichmentProviders.map((provider) => (
              <div key={provider.id} className="flex items-center gap-3">
                <label className="w-36 text-sm font-medium">{provider.name}</label>
                <div className="relative flex-1">
                  <Input
                    type="password"
                    value="sk-demo-xxxxxxxxxxxx"
                    disabled
                    className="pr-10 font-mono text-xs"
                  />
                  <Key className="absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground/40" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Separator className="mb-8" />

      {/* Preferences */}
      <section className="mb-8">
        <div className="mb-4 flex items-center gap-2">
          <h2 className="text-lg font-semibold">Preferences</h2>
          <Badge variant="secondary" className="text-[10px]">Coming Soon</Badge>
        </div>
        <div className="space-y-1 rounded-lg border bg-white p-5">
          {preferences.map((pref) => (
            <div key={pref.label} className="flex items-center justify-between py-3">
              <div>
                <p className="text-sm font-medium">{pref.label}</p>
                <p className="text-xs text-muted-foreground">{pref.description}</p>
              </div>
              <div className="flex h-6 w-10 items-center rounded-full bg-gray-200 px-0.5">
                <div className="h-5 w-5 rounded-full bg-white shadow-sm" />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
