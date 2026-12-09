import { NextRequest } from 'next/server';
import { archiveGet, archivePost } from '@/app/lib/archiveJobs';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;
export const GET = archiveGet;
export function POST(request: NextRequest) {
  return archivePost(request, 'collection');
}
