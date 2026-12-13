import 'dotenv/config';
import { getSyncStatus, syncPlaylistsInBackground } from '../src/app/lib/playlistDb';
async function main() {
  const watch = process.argv.includes('--watch');
  let first = true;
  let lastReport = '';
  do {
    const status = await syncPlaylistsInBackground({
      force: first && (!watch || process.argv.includes('--full')),
      full: first && process.argv.includes('--full'),
    });
    first = false;
    const report = JSON.stringify(status);
    if (report !== lastReport) console.log(report);
    lastReport = report;
    if (status.error && !watch) {
      process.exitCode = 1;
      break;
    }
    const next = await getSyncStatus();
    if (
      !watch &&
      next.lastCompletedAt &&
      next.nextRunAt &&
      Date.parse(next.nextRunAt) - Date.now() > 60_000
    )
      break;
    await new Promise((resolve) =>
      setTimeout(
        resolve,
        Math.max(2000, Math.min(60_000, Date.parse(next.nextRunAt || '') - Date.now() || 2000)),
      ),
    );
  } while (true);
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
