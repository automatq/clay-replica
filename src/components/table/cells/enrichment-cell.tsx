"use client";

import { Loader2, AlertCircle, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface EnrichmentCellProps {
  value: string | null;
  status: string;
  onStartEdit: () => void;
}

function getDisplayValue(value: string): string {
  try {
    const parsed = JSON.parse(value);
    if (parsed && typeof parsed === "object" && parsed.value) {
      return parsed.value;
    }
  } catch {
    // Not JSON, return as-is
  }
  return value;
}

export function EnrichmentCell({ value, status, onStartEdit }: EnrichmentCellProps) {
  if (status === "loading") {
    return (
      <div className="flex items-center gap-2 px-2 text-sm text-muted-foreground">
        <Loader2 className="h-3 w-3 animate-spin" />
        <span>Enriching...</span>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="flex items-center gap-2 px-2 text-sm text-red-500">
        <AlertCircle className="h-3 w-3" />
        <span>Failed</span>
      </div>
    );
  }

  if (value) {
    const displayValue = getDisplayValue(value);
    return (
      <div className="flex items-center gap-1.5 truncate px-2 text-sm" onDoubleClick={onStartEdit}>
        <Badge variant="secondary" className="h-4 shrink-0 px-1 text-[10px] font-normal">
          <Sparkles className="mr-0.5 h-2.5 w-2.5" />
          enriched
        </Badge>
        <span className="truncate">{displayValue}</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5 px-2 text-sm text-muted-foreground/50">
      <Sparkles className="h-3 w-3" />
      <span>Not enriched</span>
    </div>
  );
}
