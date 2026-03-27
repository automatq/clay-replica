import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();
  const { rowId } = body;

  const sourceRow = await prisma.row.findUnique({
    where: { id: rowId },
    include: { cells: true },
  });

  if (!sourceRow) {
    return NextResponse.json({ error: "Row not found" }, { status: 404 });
  }

  // Get next position
  const lastRow = await prisma.row.findFirst({
    where: { tableId: id },
    orderBy: { position: "desc" },
  });
  const nextPosition = (lastRow?.position ?? -1) + 1;

  // Create duplicate row
  const newRow = await prisma.row.create({
    data: { position: nextPosition, tableId: id },
  });

  // Duplicate cells
  await Promise.all(
    sourceRow.cells.map((cell) =>
      prisma.cell.create({
        data: {
          rowId: newRow.id,
          columnId: cell.columnId,
          value: cell.value,
          status: "idle",
        },
      })
    )
  );

  // Return the full row with cells
  const result = await prisma.row.findUnique({
    where: { id: newRow.id },
    include: { cells: true },
  });

  return NextResponse.json(result, { status: 201 });
}
