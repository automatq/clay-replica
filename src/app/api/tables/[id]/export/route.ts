import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const table = await prisma.table.findUnique({
    where: { id },
    include: {
      columns: { orderBy: { position: "asc" } },
      rows: {
        orderBy: { position: "asc" },
        include: { cells: true },
      },
    },
  });

  if (!table) {
    return NextResponse.json({ error: "Table not found" }, { status: 404 });
  }

  // Build CSV
  const headers = table.columns.map((col) => col.name);
  const escapeCsv = (val: string) => {
    if (val.includes(",") || val.includes('"') || val.includes("\n")) {
      return `"${val.replace(/"/g, '""')}"`;
    }
    return val;
  };

  const lines = [headers.map(escapeCsv).join(",")];

  for (const row of table.rows) {
    const values = table.columns.map((col) => {
      const cell = row.cells.find((c) => c.columnId === col.id);
      return escapeCsv(cell?.value ?? "");
    });
    lines.push(values.join(","));
  }

  const csv = lines.join("\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv",
      "Content-Disposition": `attachment; filename="${table.name}.csv"`,
    },
  });
}
