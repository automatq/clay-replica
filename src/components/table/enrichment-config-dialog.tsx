"use client";

import { useState, useEffect } from "react";
import {
  Building2,
  Mail,
  Phone,
  Link2,
  Briefcase,
  Bot,
  ArrowUp,
  ArrowDown,
  X,
  Plus,
  Layers,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useTableStore } from "@/stores/table-store";

const iconMap: Record<string, React.ReactNode> = {
  Building2: <Building2 className="h-5 w-5" />,
  Mail: <Mail className="h-5 w-5" />,
  Phone: <Phone className="h-5 w-5" />,
  Linkedin: <Link2 className="h-5 w-5" />,
  Briefcase: <Briefcase className="h-5 w-5" />,
  Bot: <Bot className="h-5 w-5" />,
};

interface ProviderInfo {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: string;
  inputFields: { key: string; label: string; required: boolean }[];
}

interface WaterfallEntry {
  providerId: string;
  inputMapping: Record<string, string>;
}

interface EnrichmentConfigDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  columnId: string;
  currentConfig?: { providerId?: string; inputMapping?: Record<string, string>; waterfall?: WaterfallEntry[] };
  onSave: (config: Record<string, unknown>) => void;
}

export function EnrichmentConfigDialog({
  open,
  onOpenChange,
  columnId,
  currentConfig,
  onSave,
}: EnrichmentConfigDialogProps) {
  const { columns } = useTableStore();
  const [providers, setProviders] = useState<ProviderInfo[]>([]);
  const [waterfallMode, setWaterfallMode] = useState(!!currentConfig?.waterfall?.length);
  const [selectedProvider, setSelectedProvider] = useState(currentConfig?.providerId ?? "");
  const [inputMapping, setInputMapping] = useState<Record<string, string>>(
    currentConfig?.inputMapping ?? {}
  );
  const [waterfallEntries, setWaterfallEntries] = useState<WaterfallEntry[]>(
    currentConfig?.waterfall ?? []
  );

  useEffect(() => {
    fetch("/api/enrichment")
      .then((r) => r.json())
      .then(setProviders)
      .catch(console.error);
  }, []);

  useEffect(() => {
    if (currentConfig?.providerId) setSelectedProvider(currentConfig.providerId);
    if (currentConfig?.inputMapping) setInputMapping(currentConfig.inputMapping);
    if (currentConfig?.waterfall?.length) {
      setWaterfallMode(true);
      setWaterfallEntries(currentConfig.waterfall);
    }
  }, [currentConfig]);

  const provider = providers.find((p) => p.id === selectedProvider);
  const otherColumns = columns.filter(
    (c) => c.id !== columnId && c.type !== "enrichment" && c.type !== "ai_agent"
  );

  const addWaterfallEntry = (providerId: string) => {
    setWaterfallEntries((prev) => [...prev, { providerId, inputMapping: {} }]);
  };

  const removeWaterfallEntry = (index: number) => {
    setWaterfallEntries((prev) => prev.filter((_, i) => i !== index));
  };

  const moveWaterfallEntry = (index: number, direction: "up" | "down") => {
    setWaterfallEntries((prev) => {
      const next = [...prev];
      const target = direction === "up" ? index - 1 : index + 1;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const updateWaterfallMapping = (index: number, key: string, value: string) => {
    setWaterfallEntries((prev) =>
      prev.map((entry, i) =>
        i === index
          ? { ...entry, inputMapping: { ...entry.inputMapping, [key]: value } }
          : entry
      )
    );
  };

  const handleSave = () => {
    if (waterfallMode && waterfallEntries.length > 0) {
      onSave({ waterfall: waterfallEntries });
    } else if (selectedProvider) {
      onSave({ providerId: selectedProvider, inputMapping });
    }
    onOpenChange(false);
  };

  const canSave = waterfallMode ? waterfallEntries.length > 0 : !!selectedProvider;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Configure Enrichment</DialogTitle>
        </DialogHeader>

        {/* Mode toggle */}
        <div className="flex items-center gap-3 rounded-lg border bg-gray-50 p-3">
          <button
            onClick={() => setWaterfallMode(false)}
            className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              !waterfallMode ? "bg-white shadow-sm" : "text-muted-foreground"
            }`}
          >
            Single Provider
          </button>
          <button
            onClick={() => setWaterfallMode(true)}
            className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              waterfallMode ? "bg-white shadow-sm" : "text-muted-foreground"
            }`}
          >
            <span className="flex items-center justify-center gap-1.5">
              <Layers className="h-3.5 w-3.5" />
              Waterfall
            </span>
          </button>
        </div>

        {waterfallMode && (
          <p className="text-xs text-muted-foreground">
            Try multiple providers in order. The first one that returns data wins.
          </p>
        )}

        <div className="space-y-4">
          {!waterfallMode ? (
            <>
              {/* Single provider mode */}
              <div>
                <label className="mb-2 block text-sm font-medium">Provider</label>
                <div className="grid grid-cols-2 gap-2">
                  {providers.map((p) => (
                    <button
                      key={p.id}
                      onClick={() => {
                        setSelectedProvider(p.id);
                        setInputMapping({});
                      }}
                      className={`flex items-center gap-3 rounded-lg border p-3 text-left transition-colors ${
                        selectedProvider === p.id
                          ? "border-[#C6F135] bg-[#C6F135]/10"
                          : "hover:bg-accent"
                      }`}
                    >
                      <div className="text-muted-foreground">
                        {iconMap[p.icon] ?? <Building2 className="h-5 w-5" />}
                      </div>
                      <div>
                        <div className="text-sm font-medium">{p.name}</div>
                        <div className="text-xs text-muted-foreground">{p.description}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {provider && (
                <div>
                  <label className="mb-2 block text-sm font-medium">Input Mapping</label>
                  <div className="space-y-2">
                    {provider.inputFields.map((field) => (
                      <div key={field.key} className="flex items-center gap-3">
                        <label className="w-32 text-sm">
                          {field.label}
                          {field.required && <span className="text-red-500">*</span>}
                        </label>
                        <Select
                          value={inputMapping[field.key] ?? ""}
                          onValueChange={(val) =>
                            setInputMapping((prev) => ({ ...prev, [field.key]: val ?? "" }))
                          }
                        >
                          <SelectTrigger className="flex-1">
                            <SelectValue placeholder="Select column..." />
                          </SelectTrigger>
                          <SelectContent>
                            {otherColumns.map((col) => (
                              <SelectItem key={col.id} value={col.id}>
                                {col.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              {/* Waterfall mode */}
              <div className="space-y-3">
                {waterfallEntries.map((entry, index) => {
                  const entryProvider = providers.find((p) => p.id === entry.providerId);
                  return (
                    <div key={index} className="rounded-lg border p-3">
                      <div className="mb-2 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary" className="text-[10px]">
                            #{index + 1}
                          </Badge>
                          <span className="text-sm font-medium">
                            {entryProvider?.name ?? entry.providerId}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => moveWaterfallEntry(index, "up")}
                            disabled={index === 0}
                            className="rounded p-0.5 text-muted-foreground hover:bg-gray-100 disabled:opacity-30"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => moveWaterfallEntry(index, "down")}
                            disabled={index === waterfallEntries.length - 1}
                            className="rounded p-0.5 text-muted-foreground hover:bg-gray-100 disabled:opacity-30"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => removeWaterfallEntry(index)}
                            className="rounded p-0.5 text-red-500 hover:bg-red-50"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      {entryProvider && (
                        <div className="space-y-1.5">
                          {entryProvider.inputFields.map((field) => (
                            <div key={field.key} className="flex items-center gap-2">
                              <label className="w-28 text-xs text-muted-foreground">
                                {field.label}
                              </label>
                              <Select
                                value={entry.inputMapping[field.key] ?? ""}
                                onValueChange={(val) =>
                                  updateWaterfallMapping(index, field.key, val ?? "")
                                }
                              >
                                <SelectTrigger className="h-7 flex-1 text-xs">
                                  <SelectValue placeholder="Column..." />
                                </SelectTrigger>
                                <SelectContent>
                                  {otherColumns.map((col) => (
                                    <SelectItem key={col.id} value={col.id}>
                                      {col.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Add provider to waterfall */}
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                    Add Provider
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {providers
                      .filter((p) => !waterfallEntries.some((e) => e.providerId === p.id))
                      .map((p) => (
                        <button
                          key={p.id}
                          onClick={() => addWaterfallEntry(p.id)}
                          className="flex items-center gap-1.5 rounded-md border p-2 text-left text-xs transition-colors hover:bg-accent"
                        >
                          <Plus className="h-3 w-3 text-muted-foreground" />
                          {p.name}
                        </button>
                      ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={!canSave}>
            Save & Run
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
