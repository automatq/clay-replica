"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Table2,
  Plus,
  LayoutTemplate,
  ChevronLeft,
  Home,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

interface TableItem {
  id: string;
  name: string;
}

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [tables, setTables] = useState<TableItem[]>([]);
  const [collapsed, setCollapsed] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TableItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetch("/api/tables")
      .then((res) => res.json())
      .then((data) => setTables(data))
      .catch(console.error);
  }, [pathname]);

  const createTable = async () => {
    const res = await fetch("/api/tables", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Untitled Table" }),
    });
    if (res.ok) {
      const table = await res.json();
      setTables((prev) => [...prev, table]);
      router.push(`/table/${table.id}`);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await fetch(`/api/tables/${deleteTarget.id}`, { method: "DELETE" });
      setTables((prev) => prev.filter((t) => t.id !== deleteTarget.id));
      if (pathname === `/table/${deleteTarget.id}`) {
        router.push("/");
      }
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  if (collapsed) {
    return (
      <div className="flex w-12 flex-col items-center border-r bg-gray-50/50 py-3">
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8"
          onClick={() => setCollapsed(false)}
        >
          <ChevronLeft className="h-4 w-4 rotate-180" />
        </Button>
      </div>
    );
  }

  return (
    <>
      <div className="flex w-60 flex-col border-r bg-gray-50/50">
        <div className="flex items-center justify-between px-3 py-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Tables
          </span>
          <div className="flex gap-1">
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={createTable}>
              <Plus className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => setCollapsed(true)}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        <ScrollArea className="flex-1 px-2">
          <nav className="flex flex-col gap-0.5">
            <Link
              href="/"
              className={cn(
                "flex items-center gap-2 rounded-md px-2 py-1.5 text-sm font-medium transition-colors hover:bg-accent",
                pathname === "/" && "bg-accent"
              )}
            >
              <Home className="h-4 w-4 text-muted-foreground" />
              Dashboard
            </Link>
            <Link
              href="/templates"
              className={cn(
                "flex items-center gap-2 rounded-md px-2 py-1.5 text-sm font-medium transition-colors hover:bg-accent",
                pathname === "/templates" && "bg-accent"
              )}
            >
              <LayoutTemplate className="h-4 w-4 text-muted-foreground" />
              Templates
            </Link>

            <div className="my-2 border-t" />

            {tables.map((table) => (
              <ContextMenu key={table.id}>
                <ContextMenuTrigger>
                  <Link
                    href={`/table/${table.id}`}
                    className={cn(
                      "flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-accent",
                      pathname === `/table/${table.id}` &&
                        "bg-[#C6F135]/20 font-medium text-foreground"
                    )}
                  >
                    <Table2 className="h-4 w-4 text-muted-foreground" />
                    <span className="truncate">{table.name}</span>
                  </Link>
                </ContextMenuTrigger>
                <ContextMenuContent>
                  <ContextMenuItem
                    onClick={() => setDeleteTarget(table)}
                    className="text-red-600 focus:text-red-600"
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete Table
                  </ContextMenuItem>
                </ContextMenuContent>
              </ContextMenu>
            ))}

            {tables.length === 0 && (
              <p className="px-2 py-4 text-center text-xs text-muted-foreground">
                No tables yet. Create one to get started.
              </p>
            )}
          </nav>
        </ScrollArea>
      </div>

      {/* Delete confirmation */}
      <Dialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null); }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Table</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete \u201C{deleteTarget?.name}\u201D? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" size="sm" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="destructive" size="sm" onClick={confirmDelete} disabled={deleting}>
              {deleting ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
