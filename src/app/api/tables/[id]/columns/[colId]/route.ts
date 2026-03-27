import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string; colId: string }> }
) {
  const { colId } = await params;
  const body = await req.json();

  const column = await prisma.column.update({
    where: { id: colId },
    data: {
      ...(body.name !== undefined && { name: body.name }),
      ...(body.type !== undefined && { type: body.type }),
      ...(body.width !== undefined && { width: body.width }),
      ...(body.position !== undefined && { position: body.position }),
      ...(body.config !== undefined && { config: JSON.stringify(body.config) }),
    },
  });

  return NextResponse.json(column);
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string; colId: string }> }
) {
  const { colId } = await params;
  await prisma.cell.deleteMany({ where: { columnId: colId } });
  await prisma.column.delete({ where: { id: colId } });
  return NextResponse.json({ ok: true });
}
