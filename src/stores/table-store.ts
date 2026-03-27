import { create } from "zustand";

export type ColumnType = "text" | "number" | "email" | "url" | "phone" | "select" | "enrichment" | "ai_agent" | "date" | "checkbox" | "currency" | "formula";

export interface FilterCondition {
  columnId: string;
  operator: "contains" | "equals" | "starts_with" | "is_empty" | "is_not_empty";
  value: string;
}

export interface ColumnData {
  id: string;
  name: string;
  type: ColumnType;
  width: number;
  position: number;
  config: string;
  tableId: string;
}

export interface CellData {
  id: string;
  value: string | null;
  status: string;
  rowId: string;
  columnId: string;
}

export interface RowData {
  id: string;
  position: number;
  tableId: string;
  cells: CellData[];
}

export interface TableData {
  id: string;
  name: string;
  description: string | null;
  workspaceId: string;
}

export type UndoPatch =
  | { type: "cell"; rowId: string; columnId: string; oldValue: string | null; newValue: string | null }
  | { type: "addRow"; rowId: string; tableId: string }
  | { type: "deleteRows"; rows: RowData[] }
  | { type: "addColumn"; columnId: string; tableId: string }
  | { type: "deleteColumn"; column: ColumnData; cells: CellData[] };

interface TableState {
  table: TableData | null;
  columns: ColumnData[];
  rows: RowData[];
  loading: boolean;
  totalRows: number;
  hasMore: boolean;

  // UI state
  selectedCell: { rowId: string; columnId: string } | null;
  editingCell: { rowId: string; columnId: string } | null;
  selectedRows: Set<string>;
  sortColumnId: string | null;
  sortDirection: "asc" | "desc" | null;
  filters: FilterCondition[];
  searchQuery: string;

  // Undo/Redo
  undoStack: UndoPatch[];
  redoStack: UndoPatch[];
  _skipUndo: boolean;

  // Actions
  undo: () => Promise<void>;
  redo: () => Promise<void>;
  loadTable: (tableId: string) => Promise<void>;
  loadMoreRows: () => Promise<void>;
  updateCell: (rowId: string, columnId: string, value: string) => void;
  addRow: () => Promise<void>;
  addColumn: (name: string, type: ColumnType, config?: Record<string, unknown>) => Promise<void>;
  deleteRows: (rowIds: string[]) => Promise<void>;
  deleteColumn: (columnId: string) => Promise<void>;
  updateColumn: (columnId: string, data: Partial<ColumnData>) => Promise<void>;
  setSelectedCell: (cell: { rowId: string; columnId: string } | null) => void;
  setEditingCell: (cell: { rowId: string; columnId: string } | null) => void;
  toggleRowSelection: (rowId: string) => void;
  clearRowSelection: () => void;
  selectAllRows: () => void;
  getCellValue: (rowId: string, columnId: string) => string | null;
  duplicateRow: (rowId: string) => Promise<void>;
  setSort: (columnId: string, direction: "asc" | "desc") => void;
  clearSort: () => void;
  addFilter: (filter: FilterCondition) => void;
  removeFilter: (index: number) => void;
  updateFilter: (index: number, filter: FilterCondition) => void;
  clearFilters: () => void;
  setSearchQuery: (query: string) => void;
  reorderColumns: (activeId: string, overId: string) => void;
}

export const useTableStore = create<TableState>((set, get) => ({
  table: null,
  columns: [],
  rows: [],
  loading: false,
  totalRows: 0,
  hasMore: false,
  selectedCell: null,
  editingCell: null,
  selectedRows: new Set(),
  sortColumnId: null,
  sortDirection: null,
  filters: [],
  searchQuery: "",
  undoStack: [],
  redoStack: [],
  _skipUndo: false,

  undo: async () => {
    const { undoStack, table } = get();
    if (undoStack.length === 0 || !table) return;

    const patch = undoStack[undoStack.length - 1];
    set((s) => ({ undoStack: s.undoStack.slice(0, -1), _skipUndo: true }));

    try {
      switch (patch.type) {
        case "cell": {
          get().updateCell(patch.rowId, patch.columnId, patch.oldValue ?? "");
          break;
        }
        case "addRow": {
          await fetch(`/api/tables/${patch.tableId}/rows`, {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ rowIds: [patch.rowId] }),
          });
          set((s) => ({ rows: s.rows.filter((r) => r.id !== patch.rowId) }));
          break;
        }
        case "deleteRows": {
          await fetch(`/api/tables/${table.id}/rows/restore`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ rows: patch.rows }),
          });
          await get().loadTable(table.id);
          break;
        }
        case "addColumn": {
          await fetch(`/api/tables/${patch.tableId}/columns/${patch.columnId}`, { method: "DELETE" });
          set((s) => ({
            columns: s.columns.filter((c) => c.id !== patch.columnId),
            rows: s.rows.map((r) => ({ ...r, cells: r.cells.filter((c) => c.columnId !== patch.columnId) })),
          }));
          break;
        }
        case "deleteColumn": {
          await fetch(`/api/tables/${table.id}/columns/restore`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ column: patch.column, cells: patch.cells }),
          });
          await get().loadTable(table.id);
          break;
        }
      }
      set((s) => ({ redoStack: [...s.redoStack, patch] }));
    } finally {
      set({ _skipUndo: false });
    }
  },

  redo: async () => {
    const { redoStack, table } = get();
    if (redoStack.length === 0 || !table) return;

    const patch = redoStack[redoStack.length - 1];
    set((s) => ({ redoStack: s.redoStack.slice(0, -1), _skipUndo: true }));

    try {
      switch (patch.type) {
        case "cell": {
          get().updateCell(patch.rowId, patch.columnId, patch.newValue ?? "");
          break;
        }
        case "addRow": {
          // Re-add by creating a new row (can't restore exact ID easily)
          await get().addRow();
          break;
        }
        case "deleteRows": {
          const rowIds = patch.rows.map((r) => r.id);
          await fetch(`/api/tables/${table.id}/rows`, {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ rowIds }),
          });
          set((s) => ({ rows: s.rows.filter((r) => !rowIds.includes(r.id)) }));
          break;
        }
        case "addColumn": {
          await get().loadTable(table.id);
          break;
        }
        case "deleteColumn": {
          await fetch(`/api/tables/${table.id}/columns/${patch.column.id}`, { method: "DELETE" });
          set((s) => ({
            columns: s.columns.filter((c) => c.id !== patch.column.id),
            rows: s.rows.map((r) => ({ ...r, cells: r.cells.filter((c) => c.columnId !== patch.column.id) })),
          }));
          break;
        }
      }
      set((s) => ({ undoStack: [...s.undoStack.slice(-49), patch] }));
    } finally {
      set({ _skipUndo: false });
    }
  },

  loadTable: async (tableId: string) => {
    set({ loading: true });
    try {
      const res = await fetch(`/api/tables/${tableId}`);
      if (!res.ok) throw new Error("Failed to load table");
      const data = await res.json();
      set({
        table: { id: data.id, name: data.name, description: data.description, workspaceId: data.workspaceId },
        columns: data.columns,
        rows: data.rows,
        totalRows: data.totalRows ?? data.rows.length,
        hasMore: data.pagination?.hasMore ?? false,
        loading: false,
        sortColumnId: null,
        sortDirection: null,
        filters: [],
        searchQuery: "",
      });
    } catch {
      set({ loading: false });
    }
  },

  loadMoreRows: async () => {
    const { table, rows, hasMore } = get();
    if (!table || !hasMore) return;

    const res = await fetch(`/api/tables/${table.id}?skip=${rows.length}&take=500`);
    if (!res.ok) return;
    const data = await res.json();
    set((state) => ({
      rows: [...state.rows, ...data.rows],
      hasMore: data.pagination?.hasMore ?? false,
    }));
  },

  updateCell: (rowId, columnId, value) => {
    // Push undo patch
    if (!get()._skipUndo) {
      const oldValue = get().getCellValue(rowId, columnId);
      set((s) => ({
        undoStack: [...s.undoStack.slice(-49), { type: "cell" as const, rowId, columnId, oldValue, newValue: value }],
        redoStack: [],
      }));
    }
    // Optimistic update
    set((state) => ({
      rows: state.rows.map((row) =>
        row.id === rowId
          ? {
              ...row,
              cells: row.cells.map((cell) =>
                cell.columnId === columnId ? { ...cell, value } : cell
              ),
            }
          : row
      ),
    }));

    // Persist
    fetch(`/api/tables/${get().table?.id}/cells`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rowId, columnId, value }),
    }).catch(console.error);
  },

  addRow: async () => {
    const tableId = get().table?.id;
    if (!tableId) return;

    const res = await fetch(`/api/tables/${tableId}/rows`, { method: "POST" });
    if (res.ok) {
      const row = await res.json();
      set((state) => ({ rows: [...state.rows, row] }));
      if (!get()._skipUndo) {
        set((s) => ({
          undoStack: [...s.undoStack.slice(-49), { type: "addRow" as const, rowId: row.id, tableId }],
          redoStack: [],
        }));
      }
    }
  },

  addColumn: async (name, type, config) => {
    const tableId = get().table?.id;
    if (!tableId) return;

    const res = await fetch(`/api/tables/${tableId}/columns`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, type, config }),
    });

    if (res.ok) {
      const newCol = await res.json();
      // Reload the full table to get cells
      await get().loadTable(tableId);
      if (!get()._skipUndo) {
        set((s) => ({
          undoStack: [...s.undoStack.slice(-49), { type: "addColumn" as const, columnId: newCol.id, tableId }],
          redoStack: [],
        }));
      }
    }
  },

  deleteRows: async (rowIds) => {
    const tableId = get().table?.id;
    if (!tableId) return;

    // Capture rows for undo before removing
    if (!get()._skipUndo) {
      const deletedRows = get().rows.filter((r) => rowIds.includes(r.id));
      set((s) => ({
        undoStack: [...s.undoStack.slice(-49), { type: "deleteRows" as const, rows: deletedRows }],
        redoStack: [],
      }));
    }

    set((state) => ({
      rows: state.rows.filter((r) => !rowIds.includes(r.id)),
      selectedRows: new Set(),
    }));

    await fetch(`/api/tables/${tableId}/rows`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rowIds }),
    });
  },

  deleteColumn: async (columnId) => {
    const tableId = get().table?.id;
    if (!tableId) return;

    // Capture for undo
    if (!get()._skipUndo) {
      const column = get().columns.find((c) => c.id === columnId);
      const cells = get().rows.flatMap((r) => r.cells.filter((c) => c.columnId === columnId));
      if (column) {
        set((s) => ({
          undoStack: [...s.undoStack.slice(-49), { type: "deleteColumn" as const, column, cells }],
          redoStack: [],
        }));
      }
    }

    set((state) => ({
      columns: state.columns.filter((c) => c.id !== columnId),
      rows: state.rows.map((r) => ({
        ...r,
        cells: r.cells.filter((c) => c.columnId !== columnId),
      })),
    }));

    await fetch(`/api/tables/${tableId}/columns/${columnId}`, { method: "DELETE" });
  },

  updateColumn: async (columnId, data) => {
    const tableId = get().table?.id;
    if (!tableId) return;

    set((state) => ({
      columns: state.columns.map((c) =>
        c.id === columnId ? { ...c, ...data } : c
      ),
    }));

    await fetch(`/api/tables/${tableId}/columns/${columnId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  },

  setSelectedCell: (cell) => set({ selectedCell: cell, editingCell: null }),
  setEditingCell: (cell) => set({ editingCell: cell }),

  toggleRowSelection: (rowId) => {
    set((state) => {
      const next = new Set(state.selectedRows);
      if (next.has(rowId)) next.delete(rowId);
      else next.add(rowId);
      return { selectedRows: next };
    });
  },

  clearRowSelection: () => set({ selectedRows: new Set() }),
  selectAllRows: () => {
    set((state) => ({
      selectedRows: new Set(state.rows.map((r) => r.id)),
    }));
  },

  getCellValue: (rowId, columnId) => {
    const row = get().rows.find((r) => r.id === rowId);
    const cell = row?.cells.find((c) => c.columnId === columnId);
    return cell?.value ?? null;
  },

  duplicateRow: async (rowId) => {
    const tableId = get().table?.id;
    if (!tableId) return;

    const res = await fetch(`/api/tables/${tableId}/rows/duplicate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rowId }),
    });

    if (res.ok) {
      const newRow = await res.json();
      set((state) => ({ rows: [...state.rows, newRow] }));
    }
  },

  setSort: (columnId, direction) => set({ sortColumnId: columnId, sortDirection: direction }),
  clearSort: () => set({ sortColumnId: null, sortDirection: null }),

  addFilter: (filter) => set((state) => ({ filters: [...state.filters, filter] })),
  removeFilter: (index) => set((state) => ({ filters: state.filters.filter((_, i) => i !== index) })),
  updateFilter: (index, filter) => set((state) => ({
    filters: state.filters.map((f, i) => (i === index ? filter : f)),
  })),
  clearFilters: () => set({ filters: [] }),
  setSearchQuery: (query) => set({ searchQuery: query }),

  reorderColumns: (activeId, overId) => {
    const { columns, table } = get();
    if (!table) return;
    const oldIndex = columns.findIndex((c) => c.id === activeId);
    const newIndex = columns.findIndex((c) => c.id === overId);
    if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) return;

    const reordered = [...columns];
    const [removed] = reordered.splice(oldIndex, 1);
    reordered.splice(newIndex, 0, removed);
    const updated = reordered.map((col, i) => ({ ...col, position: i }));
    set({ columns: updated });

    // Persist changed positions
    for (const col of updated) {
      const original = columns.find((c) => c.id === col.id);
      if (original && original.position !== col.position) {
        fetch(`/api/tables/${table.id}/columns/${col.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ position: col.position }),
        }).catch(console.error);
      }
    }
  },
}));
