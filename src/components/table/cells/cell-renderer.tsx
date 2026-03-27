"use client";

import { TextCell } from "./text-cell";
import { EmailCell } from "./email-cell";
import { UrlCell } from "./url-cell";
import { NumberCell } from "./number-cell";
import { PhoneCell } from "./phone-cell";
import { EnrichmentCell } from "./enrichment-cell";
import { SelectCell } from "./select-cell";
import { DateCell } from "./date-cell";
import { CheckboxCell } from "./checkbox-cell";
import { CurrencyCell } from "./currency-cell";
import { FormulaCell } from "./formula-cell";
import type { ColumnType } from "@/stores/table-store";

interface CellRendererProps {
  type: ColumnType;
  value: string | null;
  status?: string;
  config?: string;
  rowId?: string;
  isEditing: boolean;
  onSave: (value: string) => void;
  onStartEdit: () => void;
  onCancelEdit: () => void;
}

export function CellRenderer({
  type,
  value,
  status,
  config,
  rowId,
  isEditing,
  onSave,
  onStartEdit,
  onCancelEdit,
}: CellRendererProps) {
  switch (type) {
    case "email":
      return <EmailCell value={value} isEditing={isEditing} onSave={onSave} onStartEdit={onStartEdit} onCancelEdit={onCancelEdit} />;
    case "url":
      return <UrlCell value={value} isEditing={isEditing} onSave={onSave} onStartEdit={onStartEdit} onCancelEdit={onCancelEdit} />;
    case "number":
      return <NumberCell value={value} isEditing={isEditing} onSave={onSave} onStartEdit={onStartEdit} onCancelEdit={onCancelEdit} />;
    case "phone":
      return <PhoneCell value={value} isEditing={isEditing} onSave={onSave} onStartEdit={onStartEdit} onCancelEdit={onCancelEdit} />;
    case "enrichment":
    case "ai_agent":
      return <EnrichmentCell value={value} status={status ?? "idle"} onStartEdit={onStartEdit} />;
    case "select": {
      const parsed = config ? JSON.parse(config) : {};
      const options: string[] = parsed.options ?? [];
      return <SelectCell value={value} options={options} isEditing={isEditing} onSave={onSave} onStartEdit={onStartEdit} onCancelEdit={onCancelEdit} />;
    }
    case "date":
      return <DateCell value={value} isEditing={isEditing} onSave={onSave} onStartEdit={onStartEdit} onCancelEdit={onCancelEdit} />;
    case "checkbox":
      return <CheckboxCell value={value} isEditing={isEditing} onSave={onSave} onStartEdit={onStartEdit} onCancelEdit={onCancelEdit} />;
    case "currency": {
      const parsedCurrency = config ? JSON.parse(config) : {};
      return <CurrencyCell value={value} currency={parsedCurrency.currency ?? "USD"} isEditing={isEditing} onSave={onSave} onStartEdit={onStartEdit} onCancelEdit={onCancelEdit} />;
    }
    case "formula":
      return <FormulaCell config={config} rowId={rowId} onStartEdit={onStartEdit} />;
    case "text":
    default:
      return <TextCell value={value} isEditing={isEditing} onSave={onSave} onStartEdit={onStartEdit} onCancelEdit={onCancelEdit} />;
  }
}
