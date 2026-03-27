"use client";

import { useState, useRef, useEffect } from "react";
import { Calendar } from "lucide-react";

interface DateCellProps {
  value: string | null;
  isEditing: boolean;
  onSave: (value: string) => void;
  onStartEdit: () => void;
  onCancelEdit: () => void;
}

export function DateCell({ value, isEditing, onSave, onCancelEdit }: DateCellProps) {
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isEditing) {
      // Convert ISO string to YYYY-MM-DD for input
      const dateStr = value ? value.substring(0, 10) : "";
      setDraft(dateStr);
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [isEditing, value]);

  if (isEditing) {
    return (
      <input
        ref={inputRef}
        type="date"
        value={draft}
        onChange={(e) => {
          setDraft(e.target.value);
          if (e.target.value) {
            onSave(new Date(e.target.value).toISOString());
          }
        }}
        onBlur={() => {
          if (draft) onSave(new Date(draft).toISOString());
          else onCancelEdit();
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") onCancelEdit();
          e.stopPropagation();
        }}
        className="h-full w-full border-0 bg-transparent px-2 text-sm outline-none focus:ring-0"
      />
    );
  }

  if (!value) {
    return (
      <span className="px-2 text-sm text-muted-foreground/40">Empty</span>
    );
  }

  return (
    <div className="flex items-center gap-1.5 truncate px-2 text-sm">
      <Calendar className="h-3 w-3 text-muted-foreground/50" />
      {new Date(value).toLocaleDateString()}
    </div>
  );
}
