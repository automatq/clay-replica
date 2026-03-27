"use client";

import { useMemo } from "react";
import { FunctionSquare, AlertCircle } from "lucide-react";
import { useTableStore } from "@/stores/table-store";
import { evaluateFormula } from "@/lib/formula/evaluator";

interface FormulaCellProps {
  config?: string;
  rowId?: string;
  onStartEdit: () => void;
}

export function FormulaCell({ config, rowId, onStartEdit }: FormulaCellProps) {
  const { columns, rows } = useTableStore();

  const result = useMemo(() => {
    if (!config || !rowId) return { value: "", error: undefined };

    let parsed: { formula?: string };
    try {
      parsed = JSON.parse(config);
    } catch {
      return { error: "Invalid config" };
    }

    if (!parsed.formula) return { value: "" };

    const row = rows.find((r) => r.id === rowId);
    if (!row) return { value: "" };

    // Build context: map column names to cell values
    const context: Record<string, string | null> = {};
    for (const col of columns) {
      const cell = row.cells.find((c) => c.columnId === col.id);
      context[col.name] = cell?.value ?? null;
    }

    return evaluateFormula(parsed.formula, context);
  }, [config, rowId, columns, rows]);

  if (result.error) {
    return (
      <div className="flex items-center gap-1.5 px-2 text-sm text-red-500" onClick={onStartEdit}>
        <AlertCircle className="h-3 w-3" />
        <span>#ERR!</span>
      </div>
    );
  }

  if (!result.value) {
    return (
      <div className="flex items-center gap-1.5 px-2 text-sm text-muted-foreground/50" onClick={onStartEdit}>
        <FunctionSquare className="h-3 w-3" />
        <span>No formula</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5 truncate px-2 text-sm" onClick={onStartEdit}>
      <FunctionSquare className="h-3 w-3 shrink-0 text-purple-400" />
      <span className="truncate">{result.value}</span>
    </div>
  );
}
