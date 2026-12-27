'use client';

import { useEffect, useState } from 'react';
import { useSessionContext } from '@/lib/session-context';

const STORAGE_KEY = 'ossium:session';
const LAST_PROVIDER_KEY = 'ossium:lastSignInProvider';
const PENDING_PROVIDER_KEY = 'ossium:pendingSignInProvider';

type Provider = 'google' | 'github' | 'discord' | 'microsoft';
const ALL_PROVIDERS: Provider[] = ['google', 'github', 'discord', 'microsoft'];

type SessionData = ReturnType<typeof useSessionContext>['data'];

/** Persist last sign-in provider only after a real session exists. */
function commitPendingSignInProvider() {
    try {
        const pending = sessionStorage.getItem(PENDING_PROVIDER_KEY);
        if (ALL_PROVIDERS.includes(pending as Provider)) {
            localStorage.setItem(LAST_PROVIDER_KEY, pending!);
            sessionStorage.removeItem(PENDING_PROVIDER_KEY);
        }
    } catch {
        /* ignore */
    }
}

export function useCachedSession() {
    const session = useSessionContext();
    const [cachedSession, setCachedSession] = useState<SessionData | null>(null);
    const [hasHydrated, setHasHydrated] = useState(false);

    useEffect(() => {
        setHasHydrated(true);
        try {
            const cached = localStorage.getItem(STORAGE_KEY);
            if (cached) setCachedSession(JSON.parse(cached));
        } catch (err) {
            console.warn('[auth] Failed to read cache', err);
        }
    }, []);

    // Update cache when session changes
    useEffect(() => {
        if (!hasHydrated) return;

        if (session.data) {
            setCachedSession(session.data);
            commitPendingSignInProvider();
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(session.data));
            } catch (err) {
                console.warn('[auth] Failed to write cache', err);
            }
        } else if (!session.isPending) {
            setCachedSession(null);
            localStorage.removeItem(STORAGE_KEY);
        }
    }, [session.data, session.isPending, hasHydrated]);

    return {
        data: session.data ?? cachedSession,
        isPending: session.isPending && !cachedSession,
        error: session.error,
        fromCache: !session.data && !!cachedSession,
        hasHydrated,
    };
}