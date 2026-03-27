import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getTemplate } from "@/lib/templates";
import { getProvider } from "@/lib/enrichment/registry";

export async function POST(req: Request) {
  const body = await req.json();
  const { templateId } = body;

  const template = getTemplate(templateId);
  if (!template) {
    return NextResponse.json({ error: "Template not found" }, { status: 404 });
  }

  let workspace = await prisma.workspace.findFirst();
  if (!workspace) {
    workspace = await prisma.workspace.create({ data: { name: "My Workspace" } });
  }

  const table = await prisma.table.create({
    data: {
      name: template.name,
      description: template.description,
      workspaceId: workspace.id,
    },
  });

  // Create columns
  const columns = await Promise.all(
    template.columns.map((col, i) =>
      prisma.column.create({
        data: {
          name: col.name,
          type: col.type,
          width: col.width ?? 200,
          position: i,
          config: col.config ? JSON.stringify(col.config) : "{}",
          tableId: table.id,
        },
      })
    )
  );

  // Auto-map enrichment columns: match provider inputFields to other columns by name
  for (let i = 0; i < columns.length; i++) {
    const templateCol = template.columns[i];
    if (
      (templateCol.type === "enrichment" || templateCol.type === "ai_agent") &&
      templateCol.config?.providerId
    ) {
      const provider = getProvider(templateCol.config.providerId as string);
      if (!provider) continue;

      const inputMapping: Record<string, string> = {};
      for (const field of provider.inputFields) {
        // Try to match field key or label to column names (case-insensitive)
        const fieldKeyLower = field.key.toLowerCase();
        const fieldLabelLower = field.label.toLowerCase();

        const match = columns.find((col, colIdx) => {
          // Don't map to other enrichment/ai_agent columns
          if (template.columns[colIdx].type === "enrichment" || template.columns[colIdx].type === "ai_agent") {
            return false;
          }
          const colNameLower = col.name.toLowerCase();
          return (
            colNameLower === fieldKeyLower ||
            colNameLower === fieldLabelLower ||
            colNameLower.includes(fieldKeyLower) ||
            fieldKeyLower.includes(colNameLower)
          );
        });

        if (match) {
          inputMapping[field.key] = match.id;
        }
      }

      // Update the column config with the auto-mapped inputs
      const config = { ...templateCol.config, inputMapping };
      await prisma.column.update({
        where: { id: columns[i].id },
        data: { config: JSON.stringify(config) },
      });
    }
  }

  // Create sample rows if provided
  if (template.sampleData) {
    for (let i = 0; i < template.sampleData.length; i++) {
      const rowData = template.sampleData[i];
      const row = await prisma.row.create({
        data: { position: i, tableId: table.id },
      });

      await Promise.all(
        columns.map((col) => {
          const value = rowData[col.name] ?? null;
          return prisma.cell.create({
            data: { rowId: row.id, columnId: col.id, value, status: "idle" },
          });
        })
      );
    }
  }

  return NextResponse.json(table, { status: 201 });
}
