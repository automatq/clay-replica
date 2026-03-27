"use client";

import { useState, useMemo } from "react";
import { FunctionSquare } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useTableStore } from "@/stores/table-store";
import { evaluateFormula } from "@/lib/formula/evaluator";

interface FormulaEditorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  columnId: string;
  currentFormula: string;
  onSave: (formula: string) => void;
}

const FUNCTIONS = [
  { name: "CONCAT", desc: "Join values", example: 'CONCAT({Name}, " at ", {Company})' },
  { name: "IF", desc: "Conditional", example: 'IF({Score} > 80, "Hot", "Warm")' },
  { name: "UPPER", desc: "Uppercase", example: "UPPER({Name})" },
  { name: "LOWER", desc: "Lowercase", example: "LOWER({Email})" },
  { name: "LEN", desc: "String length", example: "LEN({Name})" },
  { name: "TRIM", desc: "Remove whitespace", example: "TRIM({Name})" },
  { name: "ROUND", desc: "Round number", example: "ROUND({Score}, 2)" },
  { name: "ABS", desc: "Absolute value", example: "ABS({Score})" },
  { name: "MIN", desc: "Minimum", example: "MIN({A}, {B})" },
  { name: "MAX", desc: "Maximum", example: "MAX({A}, {B})" },
  { name: "CONTAINS", desc: "Text search", example: 'CONTAINS({Title}, "VP")' },
  { name: "REPLACE", desc: "Replace text", example: 'REPLACE({Name}, "Mr.", "")' },
];

export function FormulaEditorDialog({
  open,
  onOpenChange,
  columnId,
  currentFormula,
  onSave,
}: FormulaEditorDialogProps) {
  const { columns, rows } = useTableStore();
  const [formula, setFormula] = useState(currentFormula);

  const otherColumns = columns.filter(
    (c) => c.id !== columnId && c.type !== "formula"
  );

  // Live preview using first row
  const preview = useMemo(() => {
    if (!formula.trim() || rows.length === 0) return null;
    const row = rows[0];
    const context: Record<string, string | null> = {};
    for (const col of columns) {
      const cell = row.cells.find((c) => c.columnId === col.id);
      context[col.name] = cell?.value ?? null;
    }
    return evaluateFormula(formula, context);
  }, [formula, rows, columns]);

  const insertColumn = (name: string) => {
    setFormula((prev) => prev + `{${name}}`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FunctionSquare className="h-5 w-5" />
            Edit Formula
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Formula input */}
          <div>
            <label className="mb-1 block text-sm font-medium">Expression</label>
            <textarea
              value={formula}
              onChange={(e) => setFormula(e.target.value)}
              placeholder='CONCAT({Name}, " at ", {Company})'
              className="h-20 w-full rounded-md border bg-transparent px-3 py-2 font-mono text-sm outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {/* Live preview */}
          {preview && (
            <div className="rounded-md border bg-gray-50 p-3">
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Preview (Row 1)</label>
              {preview.error ? (
                <span className="text-sm text-red-500">#ERR! {preview.error}</span>
              ) : (
                <span className="text-sm font-medium">{preview.value}</span>
              )}
            </div>
          )}

          {/* Available columns */}
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">
              Click to insert column reference
            </label>
            <div className="flex flex-wrap gap-1">
              {otherColumns.map((col) => (
                <button
                  key={col.id}
                  onClick={() => insertColumn(col.name)}
                  className="rounded bg-blue-100 px-2 py-0.5 text-xs text-blue-700 hover:bg-blue-200"
                >
                  {"{" + col.name + "}"}
                </button>
              ))}
            </div>
          </div>

          {/* Function reference */}
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">Functions</label>
            <div className="grid grid-cols-2 gap-1">
              {FUNCTIONS.map((fn) => (
                <button
                  key={fn.name}
                  onClick={() => setFormula((prev) => prev + fn.name + "(")}
                  className="flex items-center gap-1.5 rounded px-2 py-1 text-left text-xs hover:bg-gray-100"
                >
                  <Badge variant="secondary" className="h-4 px-1 text-[9px] font-mono">
                    {fn.name}
                  </Badge>
                  <span className="text-muted-foreground">{fn.desc}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              onSave(formula);
              onOpenChange(false);
            }}
          >
            Save Formula
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
