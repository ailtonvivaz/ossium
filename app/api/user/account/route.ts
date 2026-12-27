import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { db } from '@/lib/db';
import { account } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

export async function GET() {
  try {
    const session = await getSession();
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get all of the user's accounts to find all providers
    const accounts = await db
      .select()
      .from(account)
      .where(eq(account.userId, session.user.id));

    // Return both the primary provider (first one) and all providers
    const providers = accounts.map(acc => acc.providerId);
    const primaryProvider = accounts[0]?.providerId || null;

    return NextResponse.json({
      provider: primaryProvider,
      providers: providers,
      hasGithub: providers.includes('github'),
      hasGoogle: providers.includes('google'),
    });
  } catch (error) {
    console.error('Error fetching account:', error);
    return NextResponse.json({ error: 'Failed to fetch account' }, { status: 500 });
  }
}

