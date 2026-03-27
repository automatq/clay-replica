import { startEnrichmentWorker } from "./enrichment-queue";

let initialized = false;

export function initWorker() {
  if (initialized || !process.env.REDIS_URL) return;
  initialized = true;

  console.log("[Worker] Starting enrichment worker...");
  startEnrichmentWorker();
  console.log("[Worker] Enrichment worker started.");
}
