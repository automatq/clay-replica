import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: tableId } = await params;
  const body = await req.json();
  const { column, cells } = body;

  await prisma.column.create({
    data: {
      id: column.id,
      name: column.name,
      type: column.type,
      width: column.width,
      position: column.position,
      config: column.config || "{}",
      tableId,
    },
  });

  if (cells?.length > 0) {
    await prisma.cell.createMany({
      data: cells.map((cell: { id: string; value: string | null; status: string; rowId: string }) => ({
        id: cell.id,
        value: cell.value,
        status: cell.status || "idle",
        rowId: cell.rowId,
        columnId: column.id,
      })),
      skipDuplicates: true,
    });
  }

  return NextResponse.json({ restored: true }, { status: 201 });
}
