import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const tables = await prisma.table.findMany({
    include: { _count: { select: { rows: true, columns: true } } },
    orderBy: { updatedAt: "desc" },
  });
  return NextResponse.json(tables);
}

export async function POST(req: Request) {
  const body = await req.json();

  // Get or create default workspace
  let workspace = await prisma.workspace.findFirst();
  if (!workspace) {
    workspace = await prisma.workspace.create({ data: { name: "My Workspace" } });
  }

  const table = await prisma.table.create({
    data: {
      name: body.name || "Untitled Table",
      description: body.description || null,
      workspaceId: workspace.id,
    },
  });

  // Create default columns
  const defaultColumns = [
    { name: "Name", type: "text", position: 0, width: 200, config: "{}" },
    { name: "Company", type: "text", position: 1, width: 180, config: "{}" },
    { name: "Email", type: "email", position: 2, width: 220, config: "{}" },
  ];

  await Promise.all(
    defaultColumns.map((col) =>
      prisma.column.create({ data: { ...col, tableId: table.id } })
    )
  );

  return NextResponse.json(table, { status: 201 });
}
