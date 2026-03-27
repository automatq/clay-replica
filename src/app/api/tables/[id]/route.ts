import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const url = new URL(req.url);
  const skip = parseInt(url.searchParams.get("skip") ?? "0", 10);
  const take = parseInt(url.searchParams.get("take") ?? "500", 10);

  const table = await prisma.table.findUnique({
    where: { id },
    include: {
      columns: { orderBy: { position: "asc" } },
      _count: { select: { rows: true } },
    },
  });

  if (!table) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const rows = await prisma.row.findMany({
    where: { tableId: id },
    orderBy: { position: "asc" },
    include: { cells: true },
    skip,
    take,
  });

  return NextResponse.json({
    ...table,
    rows,
    totalRows: table._count.rows,
    pagination: { skip, take, hasMore: skip + take < table._count.rows },
  });
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();
  const table = await prisma.table.update({
    where: { id },
    data: { name: body.name, description: body.description },
  });
  return NextResponse.json(table);
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await prisma.table.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
