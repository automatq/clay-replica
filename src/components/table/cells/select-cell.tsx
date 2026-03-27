"use client";

import { useRef, useEffect } from "react";

const optionColors = [
  "bg-blue-100 text-blue-700",
  "bg-green-100 text-green-700",
  "bg-purple-100 text-purple-700",
  "bg-orange-100 text-orange-700",
  "bg-pink-100 text-pink-700",
  "bg-yellow-100 text-yellow-700",
  "bg-cyan-100 text-cyan-700",
  "bg-red-100 text-red-700",
];

function getOptionColor(option: string, options: string[]) {
  const index = options.indexOf(option);
  return optionColors[index % optionColors.length];
}

interface SelectCellProps {
  value: string | null;
  options: string[];
  isEditing: boolean;
  onSave: (value: string) => void;
  onStartEdit: () => void;
  onCancelEdit: () => void;
}

export function SelectCell({
  value,
  options,
  isEditing,
  onSave,
  onCancelEdit,
}: SelectCellProps) {
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isEditing) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        onCancelEdit();
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancelEdit();
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isEditing, onCancelEdit]);

  if (isEditing) {
    return (
      <div ref={dropdownRef} className="relative w-full">
        {value && (
          <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${getOptionColor(value, options)}`}>
            {value}
          </span>
        )}
        <div className="absolute left-0 top-full z-50 mt-1 min-w-[160px] rounded-md border bg-white p-1 shadow-md">
          {options.map((option) => (
            <button
              key={option}
              className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-gray-100"
              onClick={() => onSave(option)}
            >
              <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${getOptionColor(option, options)}`}>
                {option}
              </span>
            </button>
          ))}
          {value && (
            <button
              className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-xs text-muted-foreground hover:bg-gray-100"
              onClick={() => onSave("")}
            >
              Clear
            </button>
          )}
        </div>
      </div>
    );
  }

  if (!value) {
    return (
      <span className="px-2 text-sm text-muted-foreground/50">Empty</span>
    );
  }

  return (
    <span className={`mx-1 inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${getOptionColor(value, options)}`}>
      {value}
    </span>
  );
}
