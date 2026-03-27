"use client";

import { useState, useRef, useEffect } from "react";
import { DollarSign } from "lucide-react";

interface CurrencyCellProps {
  value: string | null;
  currency: string;
  isEditing: boolean;
  onSave: (value: string) => void;
  onStartEdit: () => void;
  onCancelEdit: () => void;
}

export function CurrencyCell({ value, currency, isEditing, onSave, onCancelEdit }: CurrencyCellProps) {
  const [draft, setDraft] = useState(value ?? "");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing) {
      setDraft(value ?? "");
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [isEditing, value]);

  if (isEditing) {
    return (
      <input
        ref={inputRef}
        type="number"
        step="0.01"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => onSave(draft)}
        onKeyDown={(e) => {
          if (e.key === "Enter") onSave(draft);
          if (e.key === "Escape") onCancelEdit();
          e.stopPropagation();
        }}
        className="h-full w-full border-0 bg-transparent px-2 text-right text-sm tabular-nums outline-none focus:ring-0"
      />
    );
  }

  if (!value) {
    return <span className="px-2 text-sm text-muted-foreground/40">Empty</span>;
  }

  const num = parseFloat(value);
  if (isNaN(num)) {
    return <span className="px-2 text-sm text-muted-foreground/40">{value}</span>;
  }

  const formatted = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency || "USD",
  }).format(num);

  return (
    <div className="flex items-center justify-end truncate px-2 text-sm tabular-nums">
      {formatted}
    </div>
  );
}
