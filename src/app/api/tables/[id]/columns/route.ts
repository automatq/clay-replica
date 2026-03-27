import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: tableId } = await params;
  const body = await req.json();

  // Get max position
  const lastCol = await prisma.column.findFirst({
    where: { tableId },
    orderBy: { position: "desc" },
  });
  const position = (lastCol?.position ?? -1) + 1;

  const column = await prisma.column.create({
    data: {
      name: body.name || "New Column",
      type: body.type || "text",
      width: body.width || 200,
      position,
      config: body.config ? JSON.stringify(body.config) : "{}",
      tableId,
    },
  });

  // Create cells for all existing rows (batch)
  const rows = await prisma.row.findMany({ where: { tableId }, select: { id: true } });
  if (rows.length > 0) {
    await prisma.cell.createMany({
      data: rows.map((row) => ({
        rowId: row.id,
        columnId: column.id,
        value: null,
        status: "idle",
      })),
      skipDuplicates: true,
    });
  }

  return NextResponse.json(column, { status: 201 });
}
