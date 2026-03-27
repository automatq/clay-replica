import { Queue, Worker, Job } from "bullmq";
import { redisConnection } from "./connection";
import { runEnrichmentForColumn } from "@/lib/enrichment/engine";

const QUEUE_NAME = "enrichment";

// Queue for submitting jobs
export const enrichmentQueue = new Queue(QUEUE_NAME, {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: "exponential", delay: 2000 },
    removeOnComplete: { count: 1000 },
    removeOnFail: { count: 500 },
  },
});

export interface EnrichmentJobData {
  tableId: string;
  columnId: string;
  rowIds?: string[];
}

export interface EnrichmentJobResult {
  processed: number;
  succeeded: number;
  failed: number;
}

// Submit an enrichment job - returns immediately
export async function submitEnrichmentJob(data: EnrichmentJobData): Promise<string> {
  const job = await enrichmentQueue.add("enrich-column", data, {
    priority: data.rowIds ? 1 : 2, // Selected rows get higher priority
  });
  return job.id!;
}

// Get job status
export async function getJobStatus(jobId: string) {
  const job = await Job.fromId(enrichmentQueue, jobId);
  if (!job) return null;

  const state = await job.getState();
  return {
    id: job.id,
    state,
    progress: job.progress,
    data: job.data as EnrichmentJobData,
    result: job.returnvalue as EnrichmentJobResult | null,
    failedReason: job.failedReason,
  };
}

// Worker - processes enrichment jobs in the background
let worker: Worker | null = null;

export function startEnrichmentWorker() {
  if (worker) return worker;

  worker = new Worker<EnrichmentJobData, EnrichmentJobResult>(
    QUEUE_NAME,
    async (job) => {
      const { tableId, columnId, rowIds } = job.data;

      await job.updateProgress(0);

      const results = await runEnrichmentForColumn(tableId, columnId, rowIds);

      const succeeded = results.filter((r) => r.status === "success").length;
      const failed = results.filter((r) => r.status === "error").length;

      await job.updateProgress(100);

      return { processed: results.length, succeeded, failed };
    },
    {
      connection: redisConnection,
      concurrency: 3, // Process up to 3 enrichment jobs in parallel
      limiter: {
        max: 10,
        duration: 1000, // Max 10 jobs per second
      },
    }
  );

  worker.on("completed", (job) => {
    console.log(`Enrichment job ${job.id} completed:`, job.returnvalue);
  });

  worker.on("failed", (job, err) => {
    console.error(`Enrichment job ${job?.id} failed:`, err.message);
  });

  return worker;
}
