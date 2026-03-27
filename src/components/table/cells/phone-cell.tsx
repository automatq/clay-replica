"use client";

import { useState, useRef, useEffect } from "react";
import { Phone } from "lucide-react";

interface PhoneCellProps {
  value: string | null;
  isEditing: boolean;
  onSave: (value: string) => void;
  onStartEdit: () => void;
  onCancelEdit: () => void;
}

export function PhoneCell({ value, isEditing, onSave, onStartEdit, onCancelEdit }: PhoneCellProps) {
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
        type="tel"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => onSave(draft)}
        onKeyDown={(e) => {
          if (e.key === "Enter") onSave(draft);
          if (e.key === "Escape") onCancelEdit();
          e.stopPropagation();
        }}
        className="h-full w-full border-0 bg-transparent px-2 text-sm outline-none focus:ring-0"
      />
    );
  }

  return (
    <div className="flex items-center gap-1.5 truncate px-2 text-sm" onDoubleClick={onStartEdit}>
      {value ? (
        <>
          <Phone className="h-3 w-3 shrink-0 text-muted-foreground" />
          <span>{value}</span>
        </>
      ) : (
        <span className="text-muted-foreground/40">Empty</span>
      )}
    </div>
  );
}
