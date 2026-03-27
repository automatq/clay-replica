import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: tableId } = await params;
  const body = await req.json();
  const { rows } = body;

  for (const row of rows) {
    await prisma.row.create({
      data: { id: row.id, position: row.position, tableId },
    });

    if (row.cells?.length > 0) {
      await prisma.cell.createMany({
        data: row.cells.map((cell: { id: string; value: string | null; status: string; columnId: string }) => ({
          id: cell.id,
          value: cell.value,
          status: cell.status || "idle",
          rowId: row.id,
          columnId: cell.columnId,
        })),
        skipDuplicates: true,
      });
    }
  }

  return NextResponse.json({ restored: rows.length }, { status: 201 });
}
