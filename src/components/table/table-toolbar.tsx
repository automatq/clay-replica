"use client";

import { useState, useRef } from "react";
import { Plus, Trash2, Sparkles, Rows3, Download, Upload, Filter, Search, Undo2, Redo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AddColumnPopover } from "./add-column-popover";
import { EnrichmentConfigDialog } from "./enrichment-config-dialog";
import { Input } from "@/components/ui/input";
import { FilterPanel } from "./filter-panel";
import { useTableStore, type ColumnType } from "@/stores/table-store";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";

export function TableToolbar() {
  const { table, rows, columns, selectedRows, addRow, addColumn, deleteRows, clearRowSelection, updateColumn, loadTable, filters, searchQuery, setSearchQuery, undoStack, redoStack, undo, redo } =
    useTableStore();
  const [enrichDialogOpen, setEnrichDialogOpen] = useState(false);
  const [enrichColumnId, setEnrichColumnId] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [localSearch, setLocalSearch] = useState("");
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSearchChange = (value: string) => {
    setLocalSearch(value);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(() => setSearchQuery(value), 150);
  };

  const handleAddColumn = (name: string, type: ColumnType, config?: Record<string, unknown>) => {
    addColumn(name, type, config);
  };

  const hasSelection = selectedRows.size > 0;

  const enrichmentColumns = columns.filter(
    (c) => c.type === "enrichment" || c.type === "ai_agent"
  );

  const pollJobUntilDone = async (jobId: string, maxAttempts = 120) => {
    for (let i = 0; i < maxAttempts; i++) {
      await new Promise((r) => setTimeout(r, 2000));
      try {
        const res = await fetch(`/api/enrichment/jobs/${jobId}`);
        if (!res.ok) break;
        const status = await res.json();
        if (status.state === "completed" || status.state === "failed") return status;
      } catch { break; }
    }
    return null;
  };

  const handleEnrich = async () => {
    if (enrichmentColumns.length === 0) {
      setEnrichColumnId(null);
      setEnrichDialogOpen(true);
      return;
    }

    if (!table) return;
    const rowIds = hasSelection ? Array.from(selectedRows) : undefined;

    const jobIds: string[] = [];
    for (const col of enrichmentColumns) {
      const config = JSON.parse(col.config);
      if (!config.providerId && !config.waterfall?.length) {
        setEnrichColumnId(col.id);
        setEnrichDialogOpen(true);
        return;
      }

      const res = await fetch("/api/enrichment/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tableId: table.id, columnId: col.id, rowIds }),
      });
      const data = await res.json();

      if (data.jobId) {
        jobIds.push(data.jobId);
      }
    }

    // Poll for async jobs, or just reload if synchronous
    if (jobIds.length > 0) {
      await Promise.all(jobIds.map((id) => pollJobUntilDone(id)));
    }

    await loadTable(table.id);
  };

  const handleExport = () => {
    if (!table) return;
    window.open(`/api/tables/${table.id}/export`, "_blank");
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !table) return;

    setImporting(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch(`/api/tables/${table.id}/import`, {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        await loadTable(table.id);
      }
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <>
      <div className="flex items-center justify-between border-b bg-white px-4 py-2">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <Rows3 className="h-4 w-4" />
            <span>{rows.length} rows</span>
          </div>

          <div className="flex items-center gap-0.5">
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0"
              onClick={undo}
              disabled={undoStack.length === 0}
              title="Undo (Cmd+Z)"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0"
              onClick={redo}
              disabled={redoStack.length === 0}
              title="Redo (Cmd+Shift+Z)"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </Button>
          </div>

          <Button
            variant={filterOpen ? "secondary" : "outline"}
            size="sm"
            className="h-7 gap-1 text-xs"
            onClick={() => setFilterOpen(!filterOpen)}
          >
            <Filter className="h-3.5 w-3.5" />
            Filter
            {filters.length > 0 && (
              <Badge className="ml-1 h-4 min-w-4 rounded-full px-1 text-[10px]">
                {filters.length}
              </Badge>
            )}
          </Button>

          {hasSelection && (
            <div className="ml-2 flex items-center gap-1">
              <span className="text-sm font-medium text-blue-600">
                {selectedRows.size} selected
              </span>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 gap-1 text-red-600 hover:bg-red-50 hover:text-red-700"
                onClick={() => setDeleteConfirmOpen(true)}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </Button>
              <Button variant="ghost" size="sm" className="h-7" onClick={clearRowSelection}>
                Clear
              </Button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground/50" />
            <input
              value={localSearch}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search..."
              className="h-7 w-40 rounded-md border bg-transparent pl-7 pr-2 text-xs outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={handleImport}
          />
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => fileInputRef.current?.click()}
            disabled={importing}
          >
            <Upload className="h-3.5 w-3.5" />
            {importing ? "Importing..." : "Import"}
          </Button>
          <Button variant="outline" size="sm" className="gap-1.5" onClick={handleExport}>
            <Download className="h-3.5 w-3.5" />
            Export
          </Button>
          <Button variant="outline" size="sm" className="gap-1.5" onClick={addRow}>
            <Plus className="h-3.5 w-3.5" />
            Add Row
          </Button>
          <AddColumnPopover onAdd={handleAddColumn}>
            <Button variant="outline" size="sm" className="gap-1.5">
              <Plus className="h-3.5 w-3.5" />
              Add Column
            </Button>
          </AddColumnPopover>
          <Button
            size="sm"
            className="gap-1.5 bg-[#1a1a2e] hover:bg-[#1a1a2e]/90"
            onClick={handleEnrich}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Enrich
          </Button>
        </div>
      </div>

      {filterOpen && <FilterPanel />}

      {/* Delete rows confirmation */}
      <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Rows</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete {selectedRows.size} row{selectedRows.size > 1 ? "s" : ""}? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" size="sm" onClick={() => setDeleteConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => {
                deleteRows(Array.from(selectedRows));
                setDeleteConfirmOpen(false);
              }}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {enrichDialogOpen && (
        <EnrichmentConfigDialog
          open={enrichDialogOpen}
          onOpenChange={setEnrichDialogOpen}
          columnId={enrichColumnId ?? ""}
          onSave={async (config) => {
            if (enrichColumnId) {
              await updateColumn(enrichColumnId, {
                config: JSON.stringify(config),
              } as any);
            } else {
              await addColumn("Enrichment", "enrichment", config);
            }

            if (table) {
              await loadTable(table.id);
              const updatedColumns = useTableStore.getState().columns;
              const enrichCol = updatedColumns.find(
                (c) =>
                  (c.type === "enrichment" || c.type === "ai_agent") &&
                  JSON.parse(c.config).providerId === config.providerId
              );
              if (enrichCol) {
                await fetch("/api/enrichment/run", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ tableId: table.id, columnId: enrichCol.id }),
                });
                await loadTable(table.id);
              }
            }
          }}
        />
      )}
    </>
  );
}
