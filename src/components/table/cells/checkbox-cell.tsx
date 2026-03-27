"use client";

interface CheckboxCellProps {
  value: string | null;
  isEditing: boolean;
  onSave: (value: string) => void;
  onStartEdit: () => void;
  onCancelEdit: () => void;
}

export function CheckboxCell({ value, onSave }: CheckboxCellProps) {
  const checked = value === "true";

  return (
    <div className="flex h-full items-center justify-center">
      <input
        type="checkbox"
        checked={checked}
        onChange={() => onSave(checked ? "false" : "true")}
        onClick={(e) => e.stopPropagation()}
        className="h-4 w-4 rounded border-gray-300 accent-[#C6F135]"
      />
    </div>
  );
}
