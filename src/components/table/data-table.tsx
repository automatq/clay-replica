"use client";

import { useMemo, useCallback, useEffect, useRef } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
  type FilterFn,
} from "@tanstack/react-table";
import {
  Type,
  Hash,
  Mail,
  Link,
  Phone,
  Sparkles,
  Bot,
  ChevronDown,
  Plus,
  ArrowUp,
  ArrowDown,
  Calendar,
  CheckSquare,
  DollarSign,
  FunctionSquare,
} from "lucide-react";
import { DndContext, closestCenter, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, horizontalListSortingStrategy } from "@dnd-kit/sortable";
import { useTableStore, type ColumnData, type RowData, type ColumnType, type FilterCondition } from "@/stores/table-store";
import { SortableHeader } from "./sortable-header";
import { CellRenderer } from "./cells/cell-renderer";
import { ColumnHeaderMenu } from "./column-header-menu";
import { AddColumnPopover } from "./add-column-popover";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { Trash2, Copy, CopyPlus } from "lucide-react";
import { useKeyboardNavigation } from "@/hooks/use-keyboard-navigation";
import { cn } from "@/lib/utils";

const typeIcons: Record<string, React.ReactNode> = {
  text: <Type className="h-3.5 w-3.5" />,
  number: <Hash className="h-3.5 w-3.5" />,
  email: <Mail className="h-3.5 w-3.5" />,
  url: <Link className="h-3.5 w-3.5" />,
  phone: <Phone className="h-3.5 w-3.5" />,
  select: <ChevronDown className="h-3.5 w-3.5" />,
  date: <Calendar className="h-3.5 w-3.5" />,
  checkbox: <CheckSquare className="h-3.5 w-3.5" />,
  currency: <DollarSign className="h-3.5 w-3.5" />,
  formula: <FunctionSquare className="h-3.5 w-3.5" />,
  enrichment: <Sparkles className="h-3.5 w-3.5" />,
  ai_agent: <Bot className="h-3.5 w-3.5" />,
};

const multiFilter: FilterFn<RowData> = (row, _columnId, filterValue: { search: string; filters: FilterCondition[] }) => {
  const { search, filters } = filterValue;

  // Check search query - match against any cell value
  if (search) {
    const searchLower = search.toLowerCase();
    const hasMatch = row.original.cells.some(
      (cell) => cell.value && cell.value.toLowerCase().includes(searchLower)
    );
    if (!hasMatch) return false;
  }

  // Check column filters - all must pass (AND logic)
  for (const filter of filters) {
    const cell = row.original.cells.find((c) => c.columnId === filter.columnId);
    const cellValue = cell?.value ?? "";
    const valueLower = cellValue.toLowerCase();
    const filterLower = filter.value.toLowerCase();

    switch (filter.operator) {
      case "contains":
        if (!valueLower.includes(filterLower)) return false;
        break;
      case "equals":
        if (valueLower !== filterLower) return false;
        break;
      case "starts_with":
        if (!valueLower.startsWith(filterLower)) return false;
        break;
      case "is_empty":
        if (cellValue !== "") return false;
        break;
      case "is_not_empty":
        if (cellValue === "") return false;
        break;
    }
  }

  return true;
};

interface DataTableProps {
  onRowClick?: (rowId: string) => void;
}

export function DataTable({ onRowClick }: DataTableProps) {
  useKeyboardNavigation();

  const {
    columns: tableColumns,
    rows,
    selectedCell,
    editingCell,
    selectedRows,
    setSelectedCell,
    setEditingCell,
    updateCell,
    updateColumn,
    deleteColumn,
    toggleRowSelection,
    selectAllRows,
    clearRowSelection,
    addColumn,
    addRow,
    deleteRows,
    duplicateRow,
    sortColumnId,
    sortDirection,
    setSort,
    filters,
    searchQuery,
    hasMore,
    loadMoreRows,
    totalRows,
    reorderColumns,
  } = useTableStore();

  const columns = useMemo<ColumnDef<RowData>[]>(() => {
    const cols: ColumnDef<RowData>[] = [
      // Row number + checkbox column
      {
        id: "_select",
        size: 60,
        header: () => (
          <div className="flex items-center justify-center">
            <input
              type="checkbox"
              checked={selectedRows.size > 0 && selectedRows.size === rows.length}
              onChange={() => {
                if (selectedRows.size === rows.length) clearRowSelection();
                else selectAllRows();
              }}
              className="h-3.5 w-3.5 rounded border-gray-300"
            />
          </div>
        ),
        cell: ({ row }) => (
          <div className="flex items-center justify-center gap-2">
            <input
              type="checkbox"
              checked={selectedRows.has(row.original.id)}
              onChange={() => toggleRowSelection(row.original.id)}
              className="h-3.5 w-3.5 rounded border-gray-300"
            />
            <span className="text-xs text-muted-foreground">{row.index + 1}</span>
          </div>
        ),
      },
    ];

    // Data columns
    for (const col of tableColumns) {
      cols.push({
        id: col.id,
        size: col.width,
        accessorFn: (row) => row.cells.find((c) => c.columnId === col.id)?.value ?? "",
        header: () => (
          <ColumnHeaderMenu
            column={col}
            onRename={(name) => updateColumn(col.id, { name })}
            onDelete={() => deleteColumn(col.id)}
            onSort={(direction) => setSort(col.id, direction)}
            onUpdateConfig={(config) => updateColumn(col.id, { config })}
          >
            <button className="flex w-full items-center gap-1.5 px-2 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground">
              <span className="shrink-0 text-muted-foreground/60">{typeIcons[col.type]}</span>
              <span className="truncate">{col.name}</span>
              {sortColumnId === col.id && sortDirection === "asc" && (
                <ArrowUp className="h-3 w-3 shrink-0 text-blue-500" />
              )}
              {sortColumnId === col.id && sortDirection === "desc" && (
                <ArrowDown className="h-3 w-3 shrink-0 text-blue-500" />
              )}
            </button>
          </ColumnHeaderMenu>
        ),
        cell: ({ row }) => {
          const cell = row.original.cells.find((c) => c.columnId === col.id);
          const isSelected =
            selectedCell?.rowId === row.original.id &&
            selectedCell?.columnId === col.id;
          const isEditing =
            editingCell?.rowId === row.original.id &&
            editingCell?.columnId === col.id;

          return (
            <div
              className={cn(
                "flex h-full items-center",
                isSelected && "ring-2 ring-inset ring-blue-500 rounded-sm"
              )}
              onClick={() =>
                setSelectedCell({ rowId: row.original.id, columnId: col.id })
              }
              onDoubleClick={() =>
                setEditingCell({ rowId: row.original.id, columnId: col.id })
              }
              onKeyDown={(e) => {
                if (e.key === "Enter" && isSelected && !isEditing) {
                  setEditingCell({ rowId: row.original.id, columnId: col.id });
                }
                if (e.key === "Escape" && isEditing) {
                  setEditingCell(null);
                }
              }}
              tabIndex={0}
            >
              <CellRenderer
                type={col.type as ColumnType}
                value={cell?.value ?? null}
                status={cell?.status}
                config={col.config}
                rowId={row.original.id}
                isEditing={isEditing}
                onSave={(value) => {
                  updateCell(row.original.id, col.id, value);
                  setEditingCell(null);
                }}
                onStartEdit={() =>
                  setEditingCell({ rowId: row.original.id, columnId: col.id })
                }
                onCancelEdit={() => setEditingCell(null)}
              />
            </div>
          );
        },
      });
    }

    return cols;
  }, [
    tableColumns,
    selectedCell,
    editingCell,
    selectedRows,
    rows.length,
    setSelectedCell,
    setEditingCell,
    updateCell,
    updateColumn,
    deleteColumn,
    toggleRowSelection,
    selectAllRows,
    clearRowSelection,
    deleteRows,
    duplicateRow,
    sortColumnId,
    sortDirection,
    setSort,
  ]);

  const sorting: SortingState = sortColumnId && sortDirection
    ? [{ id: sortColumnId, desc: sortDirection === "desc" }]
    : [];

  const globalFilter = { search: searchQuery, filters };

  const table = useReactTable({
    data: rows,
    columns,
    state: { sorting, globalFilter },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    globalFilterFn: multiFilter,
    getRowId: (row) => row.id,
    manualSorting: false,
    enableColumnResizing: true,
    columnResizeMode: "onChange",
  });

  // Debounced column width persistence
  const resizeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const columnSizing = table.getState().columnSizing;
  useEffect(() => {
    if (Object.keys(columnSizing).length === 0) return;
    if (resizeTimerRef.current) clearTimeout(resizeTimerRef.current);
    resizeTimerRef.current = setTimeout(() => {
      for (const [colId, width] of Object.entries(columnSizing)) {
        if (colId !== "_select") {
          updateColumn(colId, { width: Math.round(width) });
        }
      }
    }, 300);
    return () => { if (resizeTimerRef.current) clearTimeout(resizeTimerRef.current); };
  }, [columnSizing, updateColumn]);

  // Scroll selected cell into view on keyboard navigation
  useEffect(() => {
    if (selectedCell) {
      const el = document.querySelector(`[data-cell-id="${selectedCell.rowId}-${selectedCell.columnId}"]`);
      el?.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }, [selectedCell]);

  const columnIds = tableColumns.map((c) => c.id);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      if (over && active.id !== over.id) {
        reorderColumns(active.id as string, over.id as string);
      }
    },
    [reorderColumns]
  );

  const handleAddColumn = useCallback(
    (name: string, type: ColumnType, config?: Record<string, unknown>) => {
      addColumn(name, type, config);
    },
    [addColumn]
  );

  return (
    <div className="flex-1 overflow-auto">
      <table className="w-full border-collapse">
        <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <thead className="sticky top-0 z-10 bg-gray-50">
            <SortableContext items={columnIds} strategy={horizontalListSortingStrategy}>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => {
                    const isDataColumn = header.id !== "_select";
                    const headerContent = (
                      <>
                        {header.isPlaceholder
                          ? null
                          : flexRender(header.column.columnDef.header, header.getContext())}
                        {header.column.getCanResize() && isDataColumn && (
                          <div
                            onMouseDown={header.getResizeHandler()}
                            onTouchStart={header.getResizeHandler()}
                            className={cn(
                              "absolute right-0 top-0 h-full w-1 cursor-col-resize select-none touch-none bg-transparent hover:bg-blue-400",
                              header.column.getIsResizing() && "bg-blue-500"
                            )}
                          />
                        )}
                      </>
                    );

                    if (isDataColumn) {
                      return (
                        <SortableHeader
                          key={header.id}
                          id={header.id}
                          style={{ width: header.getSize() }}
                          className="relative h-9 border-b border-r bg-gray-50 text-left font-normal last:border-r-0"
                        >
                          {headerContent}
                        </SortableHeader>
                      );
                    }

                    return (
                      <th
                        key={header.id}
                        style={{ width: header.getSize() }}
                        className="relative h-9 border-b border-r bg-gray-50 text-left font-normal last:border-r-0"
                      >
                        {headerContent}
                      </th>
                    );
                  })}
                  <th className="h-9 w-10 border-b bg-gray-50">
                    <AddColumnPopover onAdd={handleAddColumn}>
                      <button className="flex h-full w-full items-center justify-center text-muted-foreground/50 hover:text-muted-foreground">
                        <Plus className="h-4 w-4" />
                      </button>
                    </AddColumnPopover>
                  </th>
                </tr>
              ))}
            </SortableContext>
          </thead>
        </DndContext>
        <tbody>
          {table.getRowModel().rows.map((row) => {
            const rowEl = (
              <tr
                key={row.id}
                className={cn(
                  "group cursor-pointer border-b transition-colors hover:bg-blue-50/30",
                  selectedRows.has(row.original.id) && "bg-blue-50/50"
                )}
                onDoubleClick={() => onRowClick?.(row.original.id)}
              >
                {row.getVisibleCells().map((cell) => (
                  <td
                    key={cell.id}
                    data-cell-id={`${row.original.id}-${cell.column.id}`}
                    style={{ width: cell.column.getSize() }}
                    className="h-9 border-r px-0 last:border-r-0"
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
                <td className="h-9 w-10" />
              </tr>
            );

            return (
              <ContextMenu key={row.id}>
                <ContextMenuTrigger render={rowEl} />
                <ContextMenuContent>
                  <ContextMenuItem
                    onClick={() => {
                      const rowData = tableColumns.map((col) => {
                        const cell = row.original.cells.find((c) => c.columnId === col.id);
                        return cell?.value ?? "";
                      });
                      navigator.clipboard.writeText(rowData.join("\t"));
                    }}
                  >
                    <Copy className="mr-2 h-4 w-4" />
                    Copy Row
                  </ContextMenuItem>
                  <ContextMenuItem onClick={() => duplicateRow(row.original.id)}>
                    <CopyPlus className="mr-2 h-4 w-4" />
                    Duplicate Row
                  </ContextMenuItem>
                  <ContextMenuSeparator />
                  <ContextMenuItem
                    onClick={() => deleteRows([row.original.id])}
                    className="text-red-600 focus:text-red-600"
                  >
                    <Trash2 className="mr-2 h-4 w-4" />
                    Delete Row
                  </ContextMenuItem>
                </ContextMenuContent>
              </ContextMenu>
            );
          })}
        </tbody>
      </table>

      {/* Load more rows */}
      {hasMore && (
        <button
          onClick={loadMoreRows}
          className="flex h-9 w-full items-center justify-center gap-2 border-b px-4 text-sm font-medium text-blue-600 transition-colors hover:bg-blue-50"
        >
          Load more rows... (Showing {rows.length} of {totalRows})
        </button>
      )}

      {/* Add row button at bottom */}
      <button
        onClick={addRow}
        className="flex h-9 w-full items-center gap-2 border-b px-4 text-sm text-muted-foreground/50 transition-colors hover:bg-gray-50 hover:text-muted-foreground"
      >
        <Plus className="h-3.5 w-3.5" />
        New row
      </button>
    </div>
  );
}
