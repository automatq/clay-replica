"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Table2, ArrowRight, Trash2, MoreHorizontal } from "lucide-react";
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

interface TableItem {
  id: string;
  name: string;
  description: string | null;
  _count: { rows: number; columns: number };
  updatedAt: string;
}

export default function DashboardPage() {
  const router = useRouter();
  const [tables, setTables] = useState<TableItem[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<TableItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetch("/api/tables")
      .then((res) => res.json())
      .then(setTables)
      .catch(console.error);
  }, []);

  const createTable = async () => {
    const res = await fetch("/api/tables", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Untitled Table" }),
    });
    if (res.ok) {
      const table = await res.json();
      router.push(`/table/${table.id}`);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await fetch(`/api/tables/${deleteTarget.id}`, { method: "DELETE" });
      setTables((prev) => prev.filter((t) => t.id !== deleteTarget.id));
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Welcome to Clay</h1>
        <p className="mt-1 text-muted-foreground">
          Build targeted lead lists and enrich your data with 75+ providers.
        </p>
      </div>

      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Your Tables</h2>
        <Button onClick={createTable} size="sm" className="gap-2">
          <Plus className="h-4 w-4" />
          New Table
        </Button>
      </div>

      {tables.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed py-16">
          <Table2 className="mb-4 h-12 w-12 text-muted-foreground/50" />
          <h3 className="mb-1 text-lg font-medium">No tables yet</h3>
          <p className="mb-4 text-sm text-muted-foreground">
            Create your first table to start enriching data.
          </p>
          <Button onClick={createTable} className="gap-2">
            <Plus className="h-4 w-4" />
            Create Table
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tables.map((table) => (
            <div
              key={table.id}
              className="group relative flex flex-col rounded-lg border bg-white p-5 transition-all hover:border-[#C6F135] hover:shadow-md"
            >
              <div className="absolute right-3 top-3 opacity-0 transition-opacity group-hover:opacity-100">
                <DropdownMenu>
                  <DropdownMenuTrigger>
                    <button
                      className="rounded-md p-1 hover:bg-gray-100"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <MoreHorizontal className="h-4 w-4 text-muted-foreground" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteTarget(table);
                      }}
                      className="text-red-600 focus:text-red-600"
                    >
                      <Trash2 className="mr-2 h-4 w-4" />
                      Delete Table
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              <button
                onClick={() => router.push(`/table/${table.id}`)}
                className="flex flex-1 flex-col text-left"
              >
                <div className="mb-3 flex items-center gap-2">
                  <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#C6F135]/20">
                    <Table2 className="h-5 w-5 text-[#1a1a2e]" />
                  </div>
                  <h3 className="font-semibold">{table.name}</h3>
                </div>
                {table.description && (
                  <p className="mb-3 text-sm text-muted-foreground line-clamp-2">
                    {table.description}
                  </p>
                )}
                <div className="mt-auto flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    {table._count?.rows ?? 0} rows \u00B7 {table._count?.columns ?? 0} columns
                  </span>
                  <ArrowRight className="h-4 w-4 opacity-0 transition-opacity group-hover:opacity-100" />
                </div>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Delete confirmation dialog */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Table</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete \u201C{deleteTarget?.name}\u201D? This will permanently remove all rows, columns, and enrichment data. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" size="sm" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={confirmDelete}
              disabled={deleting}
            >
              {deleting ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
