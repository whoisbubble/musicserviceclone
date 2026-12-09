import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
const index = process.argv.indexOf('--days');
const days = index >= 0 ? Number(process.argv[index + 1]) : 7;
if (!Number.isFinite(days) || days < 1) throw new Error('--days must be at least 1');
const root = path.resolve(
  process.env.PLAYLIST_DATA_DIR || path.join(process.cwd(), 'data'),
  'archives',
);
async function main() {
  const folders = await fs.readdir(root, { withFileTypes: true }).catch(() => []);
  for (const folder of folders) {
    if (!folder.isDirectory() || !/^[a-f0-9-]{36}$/i.test(folder.name)) continue;
    const target = path.resolve(root, folder.name);
    if (path.dirname(target) !== root) throw new Error('Invalid archive path');
    try {
      const job = JSON.parse(await fs.readFile(path.join(target, 'job.json'), 'utf8'));
      if (['ready', 'error'].includes(job.status) && Date.now() - job.updatedAt > days * 86400000) {
        await fs.rm(target, { recursive: true });
        console.log('Removed expired archive', folder.name);
      }
    } catch (error) {
      console.error('Could not inspect archive', folder.name, error);
    }
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
