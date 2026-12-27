'use client';

import { Lock, PanelLeftOpen, PanelRightOpen, X } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import NavLinks from './NavLinks';
import UserProfileCard from './UserProfileCard';

interface SidenavProps {
  isOpen: boolean;
  onClose: () => void;
  isAuthenticated?: boolean;
  /** True while session cache hydrates or auth request is in flight */
  isAuthLoading?: boolean;
}

function AuthProfileSkeleton({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <div
      className={`w-full flex items-center gap-3 px-2 py-2 rounded-lg animate-pulse ${
        collapsed ? 'justify-center' : 'justify-start'
      }`}
      aria-hidden
      aria-busy="true"
    >
      <div className="relative shrink-0 w-8 h-8 bg-neutral-800/60 rounded-lg" />
      {!collapsed && (
        <div className="flex-1 min-w-0 space-y-2">
          <div className="h-3.5 bg-neutral-800/60 rounded w-2/3" />
          <div className="h-3 bg-neutral-800/50 rounded w-1/2" />
        </div>
      )}
    </div>
  );
}

function AuthFooter({
  collapsed,
  isAuthenticated,
  isAuthLoading,
}: {
  collapsed: boolean;
  isAuthenticated: boolean;
  isAuthLoading: boolean;
}) {
  if (isAuthLoading) {
    return <AuthProfileSkeleton collapsed={collapsed} />;
  }

  if (isAuthenticated) {
    return <UserProfileCard collapsed={collapsed} />;
  }

  // Collapsed desktop: icon-only login affordance
  if (collapsed) {
    return (
      <Link
        href="/auth"
        className="flex items-center justify-center p-2 rounded-lg bg-white text-black hover:bg-neutral-200 transition"
        title="Login"
        aria-label="Login"
      >
        <Lock size={16} className="shrink-0" />
      </Link>
    );
  }

  return (
    <Link
      href="/auth"
      className="flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium rounded transition duration-300 bg-white text-black hover:bg-neutral-200"
    >
      <Lock size={16} className="shrink-0" />
      <span>Login</span>
    </Link>
  );
}

export default function Sidenav({
  isOpen,
  onClose,
  isAuthenticated = false,
  isAuthLoading = false,
}: SidenavProps) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-[#0E0F10]/80 z-30 md:hidden"
          onClick={onClose}
        />
      )}

      {/* Mobile Sidebar */}
      <aside
        className={`md:hidden fixed inset-y-0 left-0 w-64 sm:w-72 flex flex-col border-r border-neutral-800/50 bg-[#0E0F10]/50 backdrop-blur-sm z-40 transform transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <button
          type="button"
          onClick={onClose}
          className="bg-[#0E0F10]/80 absolute top-4 right-4 p-1.5 flex items-center justify-center text-white hover:bg-[#0E0F10]/80 rounded-md transition"
          aria-label="Close menu"
        >
          <X size={20} />
        </button>

        <div className="flex h-full flex-col justify-between">
          <nav className="w-full grow overflow-y-auto scrollbar-custom" role="navigation" aria-label="Sidebar">
            <div className="px-4">
              <NavLinks
                isOpen={true}
                collapsed={false}
                isAuthenticated={isAuthenticated}
                isAuthLoading={isAuthLoading}
              />
            </div>
          </nav>

          <div className="w-full px-4 pt-4 pb-4 mt-auto flex flex-col justify-center gap-3 border-t border-neutral-800/50 sticky bottom-0 bg-[#0E0F10]/80 z-50">
            <AuthFooter
              collapsed={false}
              isAuthenticated={isAuthenticated}
              isAuthLoading={isAuthLoading}
            />
          </div>
        </div>
      </aside>

      <aside
        className={`hidden md:flex flex-col pt-4 shrink-0 transition-all duration-300 ease-in-out border-r border-neutral-800/50 bg-[#0E0F10]/95 backdrop-blur-sm relative overflow-visible ${collapsed ? 'w-16' : 'w-64'} `}
      >
        <div className="absolute top-0 right-0 w-[0.05rem] h-full bg-[#0E0F10]/80" />

        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          className="absolute top-3 right-3 z-20 p-1.5 cursor-pointer rounded-md text-neutral-400 hover:text-neutral-200 hover:bg-white/[0.05] transition"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
        >
          {collapsed ? (
            <PanelLeftOpen className="w-5 h-5" />
          ) : (
            <PanelRightOpen className="w-5 h-5" />
          )}
        </button>

        <div className="flex h-full flex-col justify-between overflow-x-visible">
          <nav className="w-full grow overflow-y-auto scrollbar-custom" role="navigation" aria-label="Sidebar">
            <div className="px-4">
              <NavLinks
                isOpen={true}
                collapsed={collapsed}
                isAuthenticated={isAuthenticated}
                isAuthLoading={isAuthLoading}
              />
            </div>
          </nav>

          <div className="w-full px-3 pt-4 pb-6 mt-auto flex flex-col justify-center gap-3 border-t border-neutral-800/40 overflow-visible sticky bottom-0 bg-[#0E0F10]/80 z-50">
            <AuthFooter
              collapsed={collapsed}
              isAuthenticated={isAuthenticated}
              isAuthLoading={isAuthLoading}
            />
          </div>
        </div>
      </aside>
    </>
  );
}