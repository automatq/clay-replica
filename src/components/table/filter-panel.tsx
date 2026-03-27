"use client";

import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTableStore, type FilterCondition } from "@/stores/table-store";

const operators = [
  { value: "contains", label: "Contains" },
  { value: "equals", label: "Equals" },
  { value: "starts_with", label: "Starts with" },
  { value: "is_empty", label: "Is empty" },
  { value: "is_not_empty", label: "Is not empty" },
] as const;

export function FilterPanel() {
  const { columns, filters, addFilter, removeFilter, updateFilter, clearFilters } =
    useTableStore();

  const dataColumns = columns.filter(
    (c) => c.type !== "enrichment" && c.type !== "ai_agent"
  );

  return (
    <div className="border-b bg-gray-50/50 px-4 py-2">
      <div className="space-y-2">
        {filters.map((filter, index) => (
          <div key={index} className="flex items-center gap-2">
            <Select
              value={filter.columnId}
              onValueChange={(val) =>
                updateFilter(index, { ...filter, columnId: val ?? filter.columnId })
              }
            >
              <SelectTrigger className="h-7 w-36 text-xs">
                <SelectValue placeholder="Column" />
              </SelectTrigger>
              <SelectContent>
                {dataColumns.map((col) => (
                  <SelectItem key={col.id} value={col.id}>
                    {col.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={filter.operator}
              onValueChange={(val) =>
                updateFilter(index, {
                  ...filter,
                  operator: (val ?? filter.operator) as FilterCondition["operator"],
                })
              }
            >
              <SelectTrigger className="h-7 w-32 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {operators.map((op) => (
                  <SelectItem key={op.value} value={op.value}>
                    {op.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {filter.operator !== "is_empty" && filter.operator !== "is_not_empty" && (
              <Input
                value={filter.value}
                onChange={(e) => updateFilter(index, { ...filter, value: e.target.value })}
                placeholder="Value..."
                className="h-7 w-40 text-xs"
              />
            )}

            <button
              onClick={() => removeFilter(index)}
              className="rounded p-1 text-muted-foreground hover:bg-gray-200 hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-7 gap-1 text-xs"
            onClick={() =>
              addFilter({
                columnId: dataColumns[0]?.id ?? "",
                operator: "contains",
                value: "",
              })
            }
          >
            <Plus className="h-3 w-3" />
            Add Filter
          </Button>
          {filters.length > 0 && (
            <button
              onClick={clearFilters}
              className="text-xs text-muted-foreground hover:text-foreground"
            >
              Clear all
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
