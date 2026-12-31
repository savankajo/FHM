import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getHomeFeed } from '@/lib/home-feed';

export const dynamic = 'force-dynamic';

export async function GET() {
  const feed = await getHomeFeed(await getSession());
  return NextResponse.json(feed, { headers: { 'Cache-Control': 'private, no-store' } });
}
