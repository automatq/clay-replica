import { NextResponse } from "next/server";
import { submitEnrichmentJob } from "@/lib/queue/enrichment-queue";
import { runEnrichmentForColumn } from "@/lib/enrichment/engine";

export async function POST(req: Request) {
  const body = await req.json();
  const { tableId, columnId, rowIds, async: asyncMode } = body;

  if (!tableId || !columnId) {
    return NextResponse.json({ error: "tableId and columnId required" }, { status: 400 });
  }

  // If Redis is available, use background job queue
  if (process.env.REDIS_URL && asyncMode !== false) {
    try {
      const jobId = await submitEnrichmentJob({ tableId, columnId, rowIds });
      return NextResponse.json({ jobId, status: "queued" }, { status: 202 });
    } catch {
      // Fall through to synchronous if queue fails
    }
  }

  // Synchronous fallback (for local dev without Redis)
  try {
    const results = await runEnrichmentForColumn(tableId, columnId, rowIds);
    return NextResponse.json({ results });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Enrichment failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
