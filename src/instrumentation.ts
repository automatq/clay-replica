export async function register() {
  // Only start worker on the server side
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { initWorker } = await import("@/lib/queue/init-worker");
    initWorker();
  }
}
