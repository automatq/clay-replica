import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json();

  const workspace = await prisma.workspace.update({
    where: { id },
    data: { name: body.name },
  });

  return NextResponse.json(workspace);
}
