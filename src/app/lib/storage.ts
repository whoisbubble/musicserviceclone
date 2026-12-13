import fs from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';

// A Windows reader or antivirus scanner may briefly prevent replacement.
export async function retryFileOperation<T>(action: () => Promise<T>) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await action();
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (!['EPERM', 'EACCES', 'EBUSY'].includes(code || '') || attempt >= 8) throw error;
      await sleep(Math.min(25 * 2 ** attempt, 1000));
    }
  }
}
export function publishFile(temp: string, target: string, rename = fs.rename) {
  return retryFileOperation(() => rename(temp, target));
}

export async function writeJsonAtomic(target: string, data: unknown) {
  const temp = `${target}.${randomUUID()}.tmp`;
  try {
    await fs.writeFile(temp, JSON.stringify(data), { flag: 'wx' });
    await publishFile(temp, target);
  } finally {
    await fs.unlink(temp).catch(() => undefined);
  }
}
