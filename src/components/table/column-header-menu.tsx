"use client";

import { useState } from "react";
import { Pencil, Trash2, ArrowUp, ArrowDown, List, X, FunctionSquare } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormulaEditorDialog } from "./formula-editor-dialog";
import type { ColumnData } from "@/stores/table-store";

interface ColumnHeaderMenuProps {
  column: ColumnData;
  onRename: (name: string) => void;
  onDelete: () => void;
  onSort?: (direction: "asc" | "desc") => void;
  onUpdateConfig?: (config: string) => void;
  children: React.ReactNode;
}

export function ColumnHeaderMenu({
  column,
  onRename,
  onDelete,
  onSort,
  onUpdateConfig,
  children,
}: ColumnHeaderMenuProps) {
  const [renameOpen, setRenameOpen] = useState(false);
  const [newName, setNewName] = useState(column.name);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [formulaOpen, setFormulaOpen] = useState(false);
  const [options, setOptions] = useState<string[]>([]);
  const [newOption, setNewOption] = useState("");

  const openOptionsEditor = () => {
    const parsed = column.config ? JSON.parse(column.config) : {};
    setOptions(parsed.options ?? []);
    setNewOption("");
    setOptionsOpen(true);
  };

  const addOption = () => {
    const trimmed = newOption.trim();
    if (trimmed && !options.includes(trimmed)) {
      setOptions((prev) => [...prev, trimmed]);
      setNewOption("");
    }
  };

  const removeOption = (option: string) => {
    setOptions((prev) => prev.filter((o) => o !== option));
  };

  const saveOptions = () => {
    const parsed = column.config ? JSON.parse(column.config) : {};
    parsed.options = options;
    onUpdateConfig?.(JSON.stringify(parsed));
    setOptionsOpen(false);
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger render={children as React.ReactElement}></DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-48">
          <DropdownMenuItem onClick={() => onSort?.("asc")}>
            <ArrowUp className="mr-2 h-4 w-4" />
            Sort A → Z
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onSort?.("desc")}>
            <ArrowDown className="mr-2 h-4 w-4" />
            Sort Z → A
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => {
              setNewName(column.name);
              setRenameOpen(true);
            }}
          >
            <Pencil className="mr-2 h-4 w-4" />
            Rename
          </DropdownMenuItem>
          {column.type === "select" && (
            <DropdownMenuItem onClick={openOptionsEditor}>
              <List className="mr-2 h-4 w-4" />
              Edit Options
            </DropdownMenuItem>
          )}
          {column.type === "formula" && (
            <DropdownMenuItem onClick={() => setFormulaOpen(true)}>
              <FunctionSquare className="mr-2 h-4 w-4" />
              Edit Formula
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => setDeleteConfirmOpen(true)}
            className="text-red-600 focus:text-red-600"
          >
            <Trash2 className="mr-2 h-4 w-4" />
            Delete Column
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Rename dialog */}
      <Dialog open={renameOpen} onOpenChange={setRenameOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Rename Column</DialogTitle>
          </DialogHeader>
          <Input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                onRename(newName);
                setRenameOpen(false);
              }
            }}
            autoFocus
          />
          <DialogFooter>
            <Button
              size="sm"
              onClick={() => {
                onRename(newName);
                setRenameOpen(false);
              }}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Select options editor dialog */}
      <Dialog open={optionsOpen} onOpenChange={setOptionsOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Edit Select Options</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            {options.map((option) => (
              <div key={option} className="flex items-center gap-2">
                <span className="flex-1 rounded bg-gray-100 px-2 py-1.5 text-sm">{option}</span>
                <button
                  onClick={() => removeOption(option)}
                  className="rounded p-1 text-muted-foreground hover:bg-gray-100 hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            <div className="flex gap-2">
              <Input
                value={newOption}
                onChange={(e) => setNewOption(e.target.value)}
                placeholder="New option..."
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addOption();
                  }
                }}
              />
              <Button variant="outline" size="sm" onClick={addOption} disabled={!newOption.trim()}>
                Add
              </Button>
            </div>
          </div>
          <DialogFooter>
            <Button size="sm" onClick={saveOptions}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete column confirmation */}
      <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Column</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete the \u201C{column.name}\u201D column and all its data? This action cannot be undone.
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
                onDelete();
                setDeleteConfirmOpen(false);
              }}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Formula editor dialog */}
      {column.type === "formula" && (
        <FormulaEditorDialog
          open={formulaOpen}
          onOpenChange={setFormulaOpen}
          columnId={column.id}
          currentFormula={(() => { try { return JSON.parse(column.config)?.formula ?? ""; } catch { return ""; } })()}
          onSave={(formula) => {
            const parsed = column.config ? JSON.parse(column.config) : {};
            parsed.formula = formula;
            onUpdateConfig?.(JSON.stringify(parsed));
          }}
        />
      )}
    </>
  );
}
