'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { useState, type ReactNode } from 'react';

export function QueryProvider({ children }: { children: ReactNode }) {
    const [queryClient] = useState(
        () =>
            new QueryClient({
                defaultOptions: {
                    queries: {
                        // Stale time: Data is considered fresh for 3 minutes
                        staleTime: 3 * 60 * 1000,
                        // Cache time: Data stays in cache for 5 minutes after becoming unused
                        gcTime: 5 * 60 * 1000,
                        // Retry failed requests once
                        retry: 1,
                        // Refetch on window focus for critical data
                        refetchOnWindowFocus: true,
                        // Don't refetch on mount if data is still fresh
                        refetchOnMount: false,
                    },
                    mutations: {
                        // Retry mutations once on failure
                        retry: 1,
                    },
                },
            })
    );

    return (
        <QueryClientProvider client={queryClient}>
            {children}
            {process.env.NODE_ENV === 'development' && (
                <ReactQueryDevtools initialIsOpen={false} />
            )}
        </QueryClientProvider>
    );
}
