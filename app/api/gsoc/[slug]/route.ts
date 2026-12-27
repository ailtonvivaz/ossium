import { NextRequest, NextResponse } from 'next/server';
import { getOrgDetail, invalidateGSoCCache } from '@/lib/gsoc-data-loader';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const { searchParams } = new URL(request.url);

    if (searchParams.get('invalidate') === '1') {
      invalidateGSoCCache();
    }

    if (!slug) {
      return NextResponse.json({ error: 'Missing org slug' }, { status: 400 });
    }

    const detail = getOrgDetail(slug);
    if (!detail) {
      return NextResponse.json({ error: 'Organization not found' }, { status: 404 });
    }

    // Return rich detail (projects included, already cached & fast)
    return NextResponse.json(detail);
  } catch (error) {
    console.error('Failed to load GSoC org detail', error);
    return NextResponse.json({ error: 'Failed to load organization' }, { status: 500 });
  }
}
