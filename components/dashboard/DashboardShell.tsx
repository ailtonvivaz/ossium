'use client';

import { useState } from 'react';
import Sidenav from './Sidenav';
import Navbar from './Navbar';
import PageTransition from '@/components/ui/PageTransition';
import { useCachedSession } from '@/lib/use-cached-session';

interface DashboardShellProps {
    children: React.ReactNode;
}

export default function DashboardShell({ children }: DashboardShellProps) {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const { data: session, isPending, hasHydrated } = useCachedSession();
    const isAuthenticated = !!session;
    // Avoid Login / lock flash while session cache hydrates or network auth resolves
    const isAuthLoading = !hasHydrated || isPending;

    const handleMenuClick = () => setSidebarOpen((open) => !open);

    return (
        <>
            <Navbar onMenuClick={handleMenuClick} isSidebarOpen={sidebarOpen} />
            <div className="mx-auto max-w-[1559px] w-full flex flex-1 flex-row overflow-hidden relative z-10">
                <Sidenav
                    isOpen={sidebarOpen}
                    onClose={() => setSidebarOpen(false)}
                    isAuthenticated={isAuthenticated}
                    isAuthLoading={isAuthLoading}
                />
                <main className="grow w-full pt-14 overflow-y-auto overflow-x-hidden bg-transparent relative">
                    <PageTransition force>{children}</PageTransition>
                </main>
            </div>
        </>
    );
}
