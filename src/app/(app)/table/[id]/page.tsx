"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Loader2, Pencil, Check, X, Trash2, MoreHorizontal } from "lucide-react";
import { useTableStore } from "@/stores/table-store";
import { DataTable } from "@/components/table/data-table";
import { TableToolbar } from "@/components/table/table-toolbar";
import { RecordDetailSheet } from "@/components/table/record-detail-sheet";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";

export default function TablePage() {
  const params = useParams();
  const router = useRouter();
  const tableId = params.id as string;
  const { table, loading, loadTable } = useTableStore();
  const [editingName, setEditingName] = useState(false);
  const [name, setName] = useState("");
  const [editingDesc, setEditingDesc] = useState(false);
  const [description, setDescription] = useState("");
  const [detailRowId, setDetailRowId] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    loadTable(tableId);
  }, [tableId, loadTable]);

  useEffect(() => {
    if (table) {
      setName(table.name);
      setDescription(table.description ?? "");
    }
  }, [table]);

  const saveName = async () => {
    if (!table || !name.trim()) return;
    await fetch(`/api/tables/${table.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim() }),
    });
    setEditingName(false);
  };

  const saveDescription = async () => {
    if (!table) return;
    await fetch(`/api/tables/${table.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ description: description.trim() || null }),
    });
    setEditingDesc(false);
  };

  const handleDelete = async () => {
    if (!table) return;
    setDeleting(true);
    try {
      await fetch(`/api/tables/${table.id}`, { method: "DELETE" });
      router.push("/");
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!table) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-muted-foreground">Table not found</p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      {/* Table header */}
      <div className="flex items-center gap-3 border-b px-4 py-3">
        {editingName ? (
          <div className="flex items-center gap-1">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") saveName();
                if (e.key === "Escape") {
                  setName(table.name);
                  setEditingName(false);
                }
              }}
              className="h-8 w-64 text-lg font-bold"
              autoFocus
            />
            <button onClick={saveName} className="rounded p-1 text-green-600 hover:bg-green-50">
              <Check className="h-4 w-4" />
            </button>
            <button
              onClick={() => { setName(table.name); setEditingName(false); }}
              className="rounded p-1 text-muted-foreground hover:bg-gray-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <button onClick={() => setEditingName(true)} className="group flex items-center gap-2">
            <h1 className="text-lg font-bold">{table.name}</h1>
            <Pencil className="h-3.5 w-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
          </button>
        )}
        {editingDesc ? (
          <div className="flex items-center gap-1">
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") saveDescription();
                if (e.key === "Escape") {
                  setDescription(table.description ?? "");
                  setEditingDesc(false);
                }
              }}
              placeholder="Add a description..."
              className="h-7 w-64 text-sm"
              autoFocus
            />
            <button onClick={saveDescription} className="rounded p-1 text-green-600 hover:bg-green-50">
              <Check className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => { setDescription(table.description ?? ""); setEditingDesc(false); }}
              className="rounded p-1 text-muted-foreground hover:bg-gray-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <button
            onClick={() => setEditingDesc(true)}
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            {table.description || "Add description..."}
          </button>
        )}

        <div className="ml-auto">
          <DropdownMenu>
            <DropdownMenuTrigger>
              <button className="rounded-md p-1.5 hover:bg-gray-100">
                <MoreHorizontal className="h-4 w-4 text-muted-foreground" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() => setDeleteOpen(true)}
                className="text-red-600 focus:text-red-600"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete Table
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <TableToolbar />
      <DataTable onRowClick={(rowId) => setDetailRowId(rowId)} />

      <RecordDetailSheet
        rowId={detailRowId}
        open={!!detailRowId}
        onOpenChange={(open) => { if (!open) setDetailRowId(null); }}
      />

      {/* Delete confirmation */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Table</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete \u201C{table.name}\u201D? This will permanently remove all rows, columns, and enrichment data. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" size="sm" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" size="sm" onClick={handleDelete} disabled={deleting}>
              {deleting ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
