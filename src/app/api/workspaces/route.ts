import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const workspaces = await prisma.workspace.findMany({
    include: { _count: { select: { tables: true } } },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(workspaces);
}

export async function POST(req: Request) {
  const body = await req.json();
  const workspace = await prisma.workspace.create({
    data: { name: body.name || "New Workspace" },
  });
  return NextResponse.json(workspace, { status: 201 });
}
