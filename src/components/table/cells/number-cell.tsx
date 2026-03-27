"use client";

import { useState, useRef, useEffect } from "react";

interface NumberCellProps {
  value: string | null;
  isEditing: boolean;
  onSave: (value: string) => void;
  onStartEdit: () => void;
  onCancelEdit: () => void;
}

export function NumberCell({ value, isEditing, onSave, onStartEdit, onCancelEdit }: NumberCellProps) {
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
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => onSave(draft)}
        onKeyDown={(e) => {
          if (e.key === "Enter") onSave(draft);
          if (e.key === "Escape") onCancelEdit();
          e.stopPropagation();
        }}
        className="h-full w-full border-0 bg-transparent px-2 text-right text-sm outline-none focus:ring-0"
      />
    );
  }

  return (
    <div className="truncate px-2 text-right text-sm tabular-nums" onDoubleClick={onStartEdit}>
      {value != null && value !== "" ? (
        Number(value).toLocaleString()
      ) : (
        <span className="text-muted-foreground/40">Empty</span>
      )}
    </div>
  );
}
