export async function register() {
  if (
    process.env.NEXT_RUNTIME === 'nodejs' &&
    process.env.NEXT_PHASE !== 'phase-production-build'
  ) {
    const { runArchiveQueue } = await import('./app/lib/archiveQueue');
    // Resume interrupted work without blocking the server startup.
    void runArchiveQueue().catch(() => console.error('Could not resume archive queue'));
  }
}
