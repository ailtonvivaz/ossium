'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { useSession } from '@/lib/auth-client';

interface SessionContextValue {
  data: ReturnType<typeof useSession>['data'];
  isPending: boolean;
  error: ReturnType<typeof useSession>['error'];
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const { data, isPending, error } = useSession();

  return (
    <SessionContext.Provider value={{ data, isPending, error }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSessionContext() {
  const ctx = useContext(SessionContext);
  if (!ctx) {
    throw new Error('useSessionContext must be used within a SessionProvider');
  }
  return ctx;
}
