import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PUT(req: Request) {
  const body = await req.json();
  const { rowId, columnId, value } = body;

  const cell = await prisma.cell.upsert({
    where: { rowId_columnId: { rowId, columnId } },
    update: { value },
    create: { rowId, columnId, value, status: "idle" },
  });

  return NextResponse.json(cell);
}
