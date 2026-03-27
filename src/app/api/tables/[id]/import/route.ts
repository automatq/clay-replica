import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let current = "";
  let inQuotes = false;
  let row: string[] = [];

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (char === '"' && next === '"') {
        current += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        current += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ",") {
        row.push(current);
        current = "";
      } else if (char === "\n" || (char === "\r" && next === "\n")) {
        row.push(current);
        current = "";
        rows.push(row);
        row = [];
        if (char === "\r") i++;
      } else {
        current += char;
      }
    }
  }

  row.push(current);
  if (row.some((v) => v !== "")) {
    rows.push(row);
  }

  return rows;
}

const BATCH_SIZE = 500;

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const table = await prisma.table.findUnique({
    where: { id },
    include: {
      columns: { orderBy: { position: "asc" } },
      rows: { orderBy: { position: "desc" }, take: 1 },
    },
  });

  if (!table) {
    return NextResponse.json({ error: "Table not found" }, { status: 404 });
  }

  const formData = await req.formData();
  const file = formData.get("file") as File | null;

  if (!file) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  const text = await file.text();
  const parsed = parseCsv(text);

  if (parsed.length < 2) {
    return NextResponse.json({ error: "CSV must have headers and at least one row" }, { status: 400 });
  }

  const [headers, ...dataRows] = parsed;

  // Map CSV headers to existing columns (case-insensitive)
  const columnMap: { csvIndex: number; columnId: string }[] = [];
  for (let i = 0; i < headers.length; i++) {
    const headerLower = headers[i].trim().toLowerCase();
    const match = table.columns.find((c) => c.name.toLowerCase() === headerLower);
    if (match) {
      columnMap.push({ csvIndex: i, columnId: match.id });
    }
  }

  // Create new columns for unmatched headers (batch)
  let nextPosition = table.columns.length;
  const newColumnData: { name: string; csvIndex: number }[] = [];
  for (let i = 0; i < headers.length; i++) {
    const alreadyMapped = columnMap.some((m) => m.csvIndex === i);
    if (!alreadyMapped && headers[i].trim()) {
      newColumnData.push({ name: headers[i].trim(), csvIndex: i });
    }
  }

  for (const nc of newColumnData) {
    const newCol = await prisma.column.create({
      data: {
        name: nc.name,
        type: "text",
        width: 200,
        position: nextPosition++,
        config: "{}",
        tableId: id,
      },
    });
    columnMap.push({ csvIndex: nc.csvIndex, columnId: newCol.id });
  }

  // Get ALL column IDs for this table (for creating empty cells)
  const allColumns = await prisma.column.findMany({
    where: { tableId: id },
    select: { id: true },
  });

  let nextRowPosition = (table.rows[0]?.position ?? -1) + 1;
  let importedCount = 0;

  // Process in batches
  for (let i = 0; i < dataRows.length; i += BATCH_SIZE) {
    const batch = dataRows.slice(i, i + BATCH_SIZE);

    // Create rows in batch
    const rowData = batch.map((_, idx) => ({
      position: nextRowPosition + idx,
      tableId: id,
    }));
    await prisma.row.createMany({ data: rowData });

    // Fetch the created rows to get their IDs
    const createdRows = await prisma.row.findMany({
      where: {
        tableId: id,
        position: { gte: nextRowPosition, lt: nextRowPosition + batch.length },
      },
      orderBy: { position: "asc" },
    });

    // Create all cells in batch
    const cellData: { rowId: string; columnId: string; value: string | null; status: string }[] = [];
    for (let j = 0; j < createdRows.length; j++) {
      const row = createdRows[j];
      const dataRow = batch[j];

      for (const col of allColumns) {
        const mapping = columnMap.find((m) => m.columnId === col.id);
        const value = mapping ? (dataRow[mapping.csvIndex]?.trim() || null) : null;
        cellData.push({ rowId: row.id, columnId: col.id, value, status: "idle" });
      }
    }

    await prisma.cell.createMany({ data: cellData, skipDuplicates: true });

    nextRowPosition += batch.length;
    importedCount += batch.length;
  }

  return NextResponse.json({ imported: importedCount }, { status: 200 });
}
