"use client";

import { useState } from "react";
import {
  Type,
  Hash,
  Mail,
  Link,
  Phone,
  List,
  Sparkles,
  Bot,
  X,
  Calendar,
  CheckSquare,
  DollarSign,
  FunctionSquare,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import type { ColumnType } from "@/stores/table-store";

const columnTypes: { type: ColumnType; label: string; icon: React.ReactNode }[] = [
  { type: "text", label: "Text", icon: <Type className="h-4 w-4" /> },
  { type: "number", label: "Number", icon: <Hash className="h-4 w-4" /> },
  { type: "email", label: "Email", icon: <Mail className="h-4 w-4" /> },
  { type: "url", label: "URL", icon: <Link className="h-4 w-4" /> },
  { type: "phone", label: "Phone", icon: <Phone className="h-4 w-4" /> },
  { type: "select", label: "Select", icon: <List className="h-4 w-4" /> },
  { type: "date", label: "Date", icon: <Calendar className="h-4 w-4" /> },
  { type: "checkbox", label: "Checkbox", icon: <CheckSquare className="h-4 w-4" /> },
  { type: "currency", label: "Currency", icon: <DollarSign className="h-4 w-4" /> },
  { type: "formula", label: "Formula", icon: <FunctionSquare className="h-4 w-4" /> },
  { type: "enrichment", label: "Enrichment", icon: <Sparkles className="h-4 w-4" /> },
  { type: "ai_agent", label: "AI Agent", icon: <Bot className="h-4 w-4" /> },
];

interface AddColumnPopoverProps {
  onAdd: (name: string, type: ColumnType, config?: Record<string, unknown>) => void;
  children: React.ReactNode;
}

export function AddColumnPopover({ onAdd, children }: AddColumnPopoverProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [selectedType, setSelectedType] = useState<ColumnType>("text");
  const [selectOptions, setSelectOptions] = useState<string[]>([]);
  const [newOption, setNewOption] = useState("");
  const [currencyCode, setCurrencyCode] = useState("USD");
  const [formulaExpr, setFormulaExpr] = useState("");

  const handleAdd = () => {
    if (!name.trim()) return;
    let config: Record<string, unknown> | undefined;
    if (selectedType === "select" && selectOptions.length > 0) {
      config = { options: selectOptions };
    } else if (selectedType === "currency") {
      config = { currency: currencyCode };
    } else if (selectedType === "formula" && formulaExpr.trim()) {
      config = { formula: formulaExpr.trim() };
    }
    onAdd(name.trim(), selectedType, config);
    setName("");
    setSelectedType("text");
    setSelectOptions([]);
    setNewOption("");
    setCurrencyCode("USD");
    setFormulaExpr("");
    setOpen(false);
  };

  const addOption = () => {
    const trimmed = newOption.trim();
    if (trimmed && !selectOptions.includes(trimmed)) {
      setSelectOptions((prev) => [...prev, trimmed]);
      setNewOption("");
    }
  };

  const removeOption = (option: string) => {
    setSelectOptions((prev) => prev.filter((o) => o !== option));
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger render={children as React.ReactElement}></PopoverTrigger>
      <PopoverContent className="w-72" align="start">
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">
              Column Name
            </label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Phone Number"
              onKeyDown={(e) => {
                if (e.key === "Enter") handleAdd();
              }}
              autoFocus
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">
              Type
            </label>
            <div className="grid grid-cols-2 gap-1">
              {columnTypes.map((ct) => (
                <button
                  key={ct.type}
                  onClick={() => {
                    setSelectedType(ct.type);
                    if (ct.type !== "select") setSelectOptions([]);
                  }}
                  className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors ${
                    selectedType === ct.type
                      ? "bg-[#C6F135]/20 font-medium text-foreground ring-1 ring-[#C6F135]"
                      : "hover:bg-accent text-muted-foreground"
                  }`}
                >
                  {ct.icon}
                  {ct.label}
                </button>
              ))}
            </div>
          </div>

          {/* Select options editor */}
          {selectedType === "select" && (
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">
                Options
              </label>
              <div className="space-y-1.5">
                {selectOptions.map((option) => (
                  <div key={option} className="flex items-center gap-1.5">
                    <span className="flex-1 rounded bg-gray-100 px-2 py-1 text-sm">{option}</span>
                    <button
                      onClick={() => removeOption(option)}
                      className="rounded p-0.5 text-muted-foreground hover:bg-gray-100 hover:text-foreground"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
                <div className="flex gap-1">
                  <Input
                    value={newOption}
                    onChange={(e) => setNewOption(e.target.value)}
                    placeholder="Add option..."
                    className="h-7 text-sm"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addOption();
                      }
                    }}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 px-2"
                    onClick={addOption}
                    disabled={!newOption.trim()}
                  >
                    Add
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Currency config */}
          {selectedType === "currency" && (
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">
                Currency
              </label>
              <select
                value={currencyCode}
                onChange={(e) => setCurrencyCode(e.target.value)}
                className="h-7 w-full rounded-md border bg-transparent px-2 text-sm"
              >
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (\u20AC)</option>
                <option value="GBP">GBP (\u00A3)</option>
                <option value="JPY">JPY (\u00A5)</option>
                <option value="CAD">CAD ($)</option>
                <option value="AUD">AUD ($)</option>
              </select>
            </div>
          )}

          {/* Formula config */}
          {selectedType === "formula" && (
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">
                Formula
              </label>
              <input
                value={formulaExpr}
                onChange={(e) => setFormulaExpr(e.target.value)}
                placeholder='CONCAT({Name}, " at ", {Company})'
                className="h-7 w-full rounded-md border bg-transparent px-2 text-xs font-mono"
              />
              <p className="mt-1 text-[10px] text-muted-foreground">
                Use {"{ColumnName}"} to reference columns. Functions: CONCAT, IF, UPPER, LOWER, LEN, ROUND
              </p>
            </div>
          )}

          <Button onClick={handleAdd} size="sm" className="w-full" disabled={!name.trim()}>
            Add Column
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
