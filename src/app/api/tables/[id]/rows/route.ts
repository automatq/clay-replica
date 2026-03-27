import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: tableId } = await params;

  // Get max position
  const lastRow = await prisma.row.findFirst({
    where: { tableId },
    orderBy: { position: "desc" },
  });
  const position = (lastRow?.position ?? -1) + 1;

  const row = await prisma.row.create({
    data: { tableId, position },
  });

  // Create empty cells for all columns
  const columns = await prisma.column.findMany({ where: { tableId } });
  await Promise.all(
    columns.map((col) =>
      prisma.cell.create({
        data: { rowId: row.id, columnId: col.id, value: null, status: "idle" },
      })
    )
  );

  const fullRow = await prisma.row.findUnique({
    where: { id: row.id },
    include: { cells: true },
  });

  return NextResponse.json(fullRow, { status: 201 });
}

export async function DELETE(req: Request) {
  const body = await req.json();
  const rowIds: string[] = body.rowIds;

  await prisma.cell.deleteMany({ where: { rowId: { in: rowIds } } });
  await prisma.row.deleteMany({ where: { id: { in: rowIds } } });

  return NextResponse.json({ ok: true });
}
