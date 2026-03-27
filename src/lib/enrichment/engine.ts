import { prisma } from "@/lib/prisma";
import { getProvider } from "./registry";
import type { EnrichmentConfig, WaterfallProvider, EnrichmentProvider } from "./types";

const CONCURRENCY = parseInt(process.env.ENRICHMENT_CONCURRENCY ?? "20", 10);

export async function runEnrichmentForColumn(
  tableId: string,
  columnId: string,
  rowIds?: string[]
) {
  const column = await prisma.column.findUnique({ where: { id: columnId } });
  if (!column) throw new Error("Column not found");

  const config: EnrichmentConfig = JSON.parse(column.config);
  const isWaterfall = config.waterfall && config.waterfall.length > 0;

  if (!isWaterfall && !config.providerId) throw new Error("No provider configured");

  // Pre-resolve providers outside the loop
  let singleProvider: EnrichmentProvider | undefined;
  let waterfallProviders: { provider: EnrichmentProvider; inputMapping: Record<string, string> }[] = [];

  if (isWaterfall) {
    for (const entry of config.waterfall!) {
      const p = getProvider(entry.providerId);
      if (p) waterfallProviders.push({ provider: p, inputMapping: entry.inputMapping });
    }
    if (waterfallProviders.length === 0) throw new Error("No valid waterfall providers");
  } else {
    singleProvider = getProvider(config.providerId!);
    if (!singleProvider) throw new Error(`Provider ${config.providerId} not found`);
  }

  // Get rows
  const whereClause = rowIds ? { id: { in: rowIds }, tableId } : { tableId };
  const rows = await prisma.row.findMany({
    where: whereClause,
    include: { cells: true },
  });

  const results: { rowId: string; value: string | null; status: string }[] = [];

  for (let i = 0; i < rows.length; i += CONCURRENCY) {
    const batch = rows.slice(i, i + CONCURRENCY);

    // Batch mark cells as loading
    await prisma.cell.updateMany({
      where: {
        rowId: { in: batch.map((r) => r.id) },
        columnId,
      },
      data: { status: "loading" },
    });

    // Also create cells that don't exist yet
    const existingCells = await prisma.cell.findMany({
      where: {
        rowId: { in: batch.map((r) => r.id) },
        columnId,
      },
      select: { rowId: true },
    });
    const existingRowIds = new Set(existingCells.map((c) => c.rowId));
    const missingRows = batch.filter((r) => !existingRowIds.has(r.id));
    if (missingRows.length > 0) {
      await prisma.cell.createMany({
        data: missingRows.map((r) => ({
          rowId: r.id,
          columnId,
          status: "loading",
          value: null,
        })),
        skipDuplicates: true,
      });
    }

    // Run enrichment for each row in batch
    const batchResults = await Promise.allSettled(
      batch.map(async (row) => {
        if (isWaterfall) {
          return runWaterfall(row, waterfallProviders);
        } else {
          return runSingleProvider(row, singleProvider!, config.inputMapping ?? {});
        }
      })
    );

    // Batch update results using a transaction
    await prisma.$transaction(
      batchResults.map((result, idx) => {
        const row = batch[idx];
        if (result.status === "fulfilled" && result.value.value) {
          const cellValue = result.value.metadata
            ? JSON.stringify({
                value: result.value.value,
                providerId: result.value.providerId,
                metadata: result.value.metadata,
                confidence: result.value.confidence,
              })
            : result.value.value;

          results.push({ rowId: row.id, value: cellValue, status: "success" });
          return prisma.cell.update({
            where: { rowId_columnId: { rowId: row.id, columnId } },
            data: { value: cellValue, status: "success" },
          });
        } else {
          results.push({ rowId: row.id, value: null, status: "error" });
          return prisma.cell.update({
            where: { rowId_columnId: { rowId: row.id, columnId } },
            data: { status: "error" },
          });
        }
      })
    );
  }

  return results;
}

async function runSingleProvider(
  row: { id: string; cells: { columnId: string; value: string | null }[] },
  provider: EnrichmentProvider,
  inputMapping: Record<string, string>
) {
  const inputValues: Record<string, string> = {};
  for (const [inputKey, sourceColumnId] of Object.entries(inputMapping)) {
    const cell = row.cells.find((c) => c.columnId === sourceColumnId);
    inputValues[inputKey] = cell?.value ?? "";
  }

  const result = await provider.run(inputValues);
  return {
    value: result.value,
    providerId: provider.id,
    metadata: result.metadata,
    confidence: result.confidence,
  };
}

async function runWaterfall(
  row: { id: string; cells: { columnId: string; value: string | null }[] },
  providers: { provider: EnrichmentProvider; inputMapping: Record<string, string> }[]
) {
  for (const { provider, inputMapping } of providers) {
    const inputValues: Record<string, string> = {};
    for (const [inputKey, sourceColumnId] of Object.entries(inputMapping)) {
      const cell = row.cells.find((c) => c.columnId === sourceColumnId);
      inputValues[inputKey] = cell?.value ?? "";
    }

    try {
      const result = await provider.run(inputValues);
      if (result.value) {
        return {
          value: result.value,
          providerId: provider.id,
          metadata: result.metadata,
          confidence: result.confidence,
        };
      }
    } catch {
      continue;
    }
  }

  throw new Error("All waterfall providers failed");
}
