"use client";

import { useEffect } from "react";
import { useTableStore } from "@/stores/table-store";

export function useKeyboardNavigation() {
  const {
    columns,
    rows,
    selectedCell,
    editingCell,
    setSelectedCell,
    setEditingCell,
    getCellValue,
    updateCell,
  } = useTableStore();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Undo/Redo - works in all states
      if ((e.metaKey || e.ctrlKey) && e.key === "z" && !e.shiftKey) {
        e.preventDefault();
        useTableStore.getState().undo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "z" && e.shiftKey) {
        e.preventDefault();
        useTableStore.getState().redo();
        return;
      }

      // Don't interfere when editing
      if (editingCell) {
        if (e.key === "Escape") {
          setEditingCell(null);
        }
        return;
      }

      if (!selectedCell) return;

      const rowIndex = rows.findIndex((r) => r.id === selectedCell.rowId);
      const colIndex = columns.findIndex((c) => c.id === selectedCell.columnId);
      if (rowIndex === -1 || colIndex === -1) return;

      switch (e.key) {
        case "ArrowUp": {
          e.preventDefault();
          if (rowIndex > 0) {
            setSelectedCell({ rowId: rows[rowIndex - 1].id, columnId: selectedCell.columnId });
          }
          break;
        }
        case "ArrowDown": {
          e.preventDefault();
          if (rowIndex < rows.length - 1) {
            setSelectedCell({ rowId: rows[rowIndex + 1].id, columnId: selectedCell.columnId });
          }
          break;
        }
        case "ArrowLeft": {
          e.preventDefault();
          if (colIndex > 0) {
            setSelectedCell({ rowId: selectedCell.rowId, columnId: columns[colIndex - 1].id });
          }
          break;
        }
        case "ArrowRight": {
          e.preventDefault();
          if (colIndex < columns.length - 1) {
            setSelectedCell({ rowId: selectedCell.rowId, columnId: columns[colIndex + 1].id });
          }
          break;
        }
        case "Tab": {
          e.preventDefault();
          if (e.shiftKey) {
            // Move left, wrap to previous row
            if (colIndex > 0) {
              setSelectedCell({ rowId: selectedCell.rowId, columnId: columns[colIndex - 1].id });
            } else if (rowIndex > 0) {
              setSelectedCell({ rowId: rows[rowIndex - 1].id, columnId: columns[columns.length - 1].id });
            }
          } else {
            // Move right, wrap to next row
            if (colIndex < columns.length - 1) {
              setSelectedCell({ rowId: selectedCell.rowId, columnId: columns[colIndex + 1].id });
            } else if (rowIndex < rows.length - 1) {
              setSelectedCell({ rowId: rows[rowIndex + 1].id, columnId: columns[0].id });
            }
          }
          break;
        }
        case "Enter": {
          e.preventDefault();
          setEditingCell(selectedCell);
          break;
        }
        case "c": {
          if (e.metaKey || e.ctrlKey) {
            e.preventDefault();
            const value = getCellValue(selectedCell.rowId, selectedCell.columnId);
            if (value) navigator.clipboard.writeText(value);
          }
          break;
        }
        case "v": {
          if (e.metaKey || e.ctrlKey) {
            e.preventDefault();
            navigator.clipboard.readText().then((text) => {
              if (text) updateCell(selectedCell.rowId, selectedCell.columnId, text);
            });
          }
          break;
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [selectedCell, editingCell, columns, rows, setSelectedCell, setEditingCell, getCellValue, updateCell]);
}
