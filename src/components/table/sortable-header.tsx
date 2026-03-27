"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { cn } from "@/lib/utils";

interface SortableHeaderProps {
  id: string;
  children: React.ReactNode;
  style?: React.CSSProperties;
  className?: string;
}

export function SortableHeader({ id, children, style, className }: SortableHeaderProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });

  const combinedStyle: React.CSSProperties = {
    ...style,
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 20 : undefined,
    cursor: "grab",
  };

  return (
    <th
      ref={setNodeRef}
      style={combinedStyle}
      className={cn(className, isDragging && "bg-blue-50")}
      {...attributes}
      {...listeners}
    >
      {children}
    </th>
  );
}
