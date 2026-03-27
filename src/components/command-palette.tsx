"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Table2, Plus, LayoutTemplate, Settings } from "lucide-react";
import {
  CommandDialog,
  Command,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandSeparator,
} from "@/components/ui/command";

interface TableItem {
  id: string;
  name: string;
}

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const router = useRouter();
  const [tables, setTables] = useState<TableItem[]>([]);

  useEffect(() => {
    if (open) {
      fetch("/api/tables")
        .then((res) => res.json())
        .then((data) => setTables(data))
        .catch(console.error);
    }
  }, [open]);

  const navigate = (path: string) => {
    onOpenChange(false);
    router.push(path);
  };

  const createTable = async () => {
    onOpenChange(false);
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

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <Command>
        <CommandInput placeholder="Search tables and actions..." />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>

          {tables.length > 0 && (
            <CommandGroup heading="Tables">
              {tables.map((table) => (
                <CommandItem
                  key={table.id}
                  onSelect={() => navigate(`/table/${table.id}`)}
                >
                  <Table2 className="mr-2 h-4 w-4 text-muted-foreground" />
                  {table.name}
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          <CommandSeparator />

          <CommandGroup heading="Actions">
            <CommandItem onSelect={createTable}>
              <Plus className="mr-2 h-4 w-4 text-muted-foreground" />
              Create New Table
            </CommandItem>
            <CommandItem onSelect={() => navigate("/templates")}>
              <LayoutTemplate className="mr-2 h-4 w-4 text-muted-foreground" />
              Browse Templates
            </CommandItem>
            <CommandItem onSelect={() => navigate("/settings")}>
              <Settings className="mr-2 h-4 w-4 text-muted-foreground" />
              Settings
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  );
}
