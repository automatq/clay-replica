"use client";

import { useMemo, useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sparkles, ChevronDown, ChevronRight } from "lucide-react";
import { useTableStore } from "@/stores/table-store";
import { CellRenderer } from "./cells/cell-renderer";
import type { ColumnType } from "@/stores/table-store";

interface RecordDetailSheetProps {
  rowId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function EnrichmentDetail({ value }: { value: string }) {
  const [expanded, setExpanded] = useState(false);

  let parsed: { value?: string; providerId?: string; metadata?: Record<string, unknown>; confidence?: number } | null = null;
  try {
    const obj = JSON.parse(value);
    if (obj && typeof obj === "object" && obj.value) {
      parsed = obj;
    }
  } catch {
    // Not JSON
  }

  if (!parsed) return null;

  return (
    <div className="mt-1">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
      >
        {expanded ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
        Enrichment Details
      </button>
      {expanded && (
        <div className="mt-1.5 space-y-1.5 rounded bg-gray-50 p-2 text-xs">
          {parsed.providerId && (
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">Provider:</span>
              <Badge variant="secondary" className="h-4 px-1 text-[10px]">
                {parsed.providerId}
              </Badge>
            </div>
          )}
          {parsed.confidence != null && (
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">Confidence:</span>
              <Badge
                className={`h-4 px-1 text-[10px] ${
                  parsed.confidence >= 0.8
                    ? "bg-green-100 text-green-700"
                    : parsed.confidence >= 0.5
                      ? "bg-yellow-100 text-yellow-700"
                      : "bg-red-100 text-red-700"
                }`}
              >
                {Math.round(parsed.confidence * 100)}%
              </Badge>
            </div>
          )}
          {parsed.metadata && Object.keys(parsed.metadata).length > 0 && (
            <div>
              <span className="text-muted-foreground">Metadata:</span>
              <div className="mt-1 space-y-0.5">
                {Object.entries(parsed.metadata).map(([key, val]) => (
                  <div key={key} className="flex gap-2">
                    <span className="shrink-0 text-muted-foreground">{key}:</span>
                    <span className="break-all">{String(val)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function RecordDetailSheet({ rowId, open, onOpenChange }: RecordDetailSheetProps) {
  const { columns, rows, updateCell, table, loadTable } = useTableStore();

  const row = useMemo(() => rows.find((r) => r.id === rowId), [rows, rowId]);

  if (!row) return null;

  const handleEnrichAll = async () => {
    if (!table) return;
    const enrichmentColumns = columns.filter(
      (c) => c.type === "enrichment" || c.type === "ai_agent"
    );
    for (const col of enrichmentColumns) {
      await fetch("/api/enrichment/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tableId: table.id, columnId: col.id, rowIds: [row.id] }),
      });
    }
    await loadTable(table.id);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-[480px] overflow-y-auto sm:max-w-lg">
        <SheetHeader className="mb-6">
          <div className="flex items-center justify-between">
            <SheetTitle>Record Details</SheetTitle>
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={handleEnrichAll}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Enrich All
            </Button>
          </div>
        </SheetHeader>

        <div className="space-y-4">
          {columns.map((col) => {
            const cell = row.cells.find((c) => c.columnId === col.id);
            const isEnrichment = col.type === "enrichment" || col.type === "ai_agent";
            return (
              <div key={col.id} className="space-y-1">
                <div className="flex items-center gap-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {col.name}
                  </label>
                  <Badge variant="secondary" className="h-4 px-1 text-[10px]">
                    {col.type}
                  </Badge>
                  {cell?.status === "success" && (
                    <Badge className="h-4 bg-green-100 px-1 text-[10px] text-green-700">
                      enriched
                    </Badge>
                  )}
                </div>
                <div className="rounded-md border bg-white p-2">
                  <CellRenderer
                    type={col.type as ColumnType}
                    value={cell?.value ?? null}
                    status={cell?.status}
                    config={col.config}
                    isEditing={false}
                    onSave={(value) => updateCell(row.id, col.id, value)}
                    onStartEdit={() => {}}
                    onCancelEdit={() => {}}
                  />
                </div>
                {isEnrichment && cell?.status === "success" && cell?.value && (
                  <EnrichmentDetail value={cell.value} />
                )}
              </div>
            );
          })}
        </div>
      </SheetContent>
    </Sheet>
  );
}
