
import { NextResponse } from 'next/server';
import { getAggregatedOrgs, invalidateGSoCCache } from '@/lib/gsoc-data-loader';

// Optimized: delegates to cached loader (parses JSONs at most every 10min, O(1) after)
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    // Allow cache bust for dev: ?invalidate=1
    if (searchParams.get('invalidate') === '1') {
      invalidateGSoCCache();
    }

    const orgs = getAggregatedOrgs();
    return NextResponse.json(orgs);
  } catch (error) {
    console.error('Failed to load GSoC data', error);
    return NextResponse.json({ error: 'Failed to load GSoC data' }, { status: 500 });
  }
}
