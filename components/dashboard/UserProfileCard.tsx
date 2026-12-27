'use client';

import { authClient } from '@/lib/auth-client';
import { datasite } from '@/lib/datasite';
import { useCachedSession } from '@/lib/use-cached-session';
import clsx from 'clsx';
import { LogOut, User, UserCircle, X } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

interface ExtendedUser {
    id: string;
    name: string;
    email: string;
    image?: string | null;
    githubUsername?: string | null;
    emailVerified: boolean;
    createdAt: Date;
    updatedAt: Date;
}

interface UserProfileCardProps {
    collapsed?: boolean;
}

export default function UserProfileCard({ collapsed = false }: UserProfileCardProps) {
    const [showDropdown, setShowDropdown] = useState(false);
    const [signingOut, setSigningOut] = useState(false);
    const [avatarError, setAvatarError] = useState(false);
    const [mounted, setMounted] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const { data: session, isPending } = useCachedSession();

    const user = session?.user as ExtendedUser | undefined;
    const githubUsername = user?.githubUsername ?? null;


    // Handle hydration
    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (!session && !isPending) {
            setShowDropdown(false);
        }
    }, [session, isPending]);

    useEffect(() => {
        if (user?.id) {
            setAvatarError(false);
        }
    }, [user?.id]);


    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setShowDropdown(false);
            }
        }

        if (showDropdown) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [showDropdown]);

    const handleSignOut = async () => {
        try {
            setSigningOut(true);
            setShowDropdown(false);
            await authClient.signOut();
            datasite.track("sign_out");
            window.location.href = '/auth';
        } catch (error) {
            console.error('Sign out error:', error);
            window.location.href = '/auth';
        } finally {
            setSigningOut(false);
        }
    };

    // Skeleton while auth resolves (parent Sidenav also gates Login behind isAuthLoading)
    if (isPending || !mounted) {
        return (
            <div
                className={clsx(
                    'w-full flex items-center gap-3 px-2 py-2 rounded-lg animate-pulse',
                    collapsed ? 'justify-center' : 'justify-start'
                )}
                aria-busy="true"
                aria-label="Loading account"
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

    if (!user) return null;

    return (
        <div className="relative overflow-visible" ref={dropdownRef}>
            <button
                type="button"
                onClick={() => setShowDropdown(!showDropdown)}
                className={clsx(
                    'w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all duration-300 cursor-pointer',
                    'bg-neutral-900/50 hover:bg-neutral-900/90 border border-neutral-800/50',
                    collapsed ? 'justify-center' : 'justify-start'
                )}
            >
                <div className="relative shrink-0 w-8 h-8">
                    {user.image && !avatarError ? (
                        <Image
                            src={user.image || ''}
                            alt={user.name || 'User'}
                            width={32}
                            height={32}
                            className="rounded object-cover w-8 h-8"
                            unoptimized
                            onError={() => setAvatarError(true)}
                        />
                    ) : (
                        <div className="w-8 h-8 rounded bg-neutral-800 flex items-center justify-center">
                            <User size={16} className="text-neutral-400" />
                        </div>
                    )}
                </div>
                {!collapsed && (
                    <div className="flex-1 min-w-0 text-left">
                        <div className="text-sm font-medium text-white truncate flex items-center gap-1">
                            {user.name || 'User'}
                        </div>
                        <div className="text-xs text-neutral-400 truncate">
                            {user.email}
                        </div>
                    </div>
                )}
            </button>

            {showDropdown && (
                <div className={clsx(
                    'absolute bottom-full mb-2 w-58 bg-black/95 backdrop-blur-sm border border-neutral-800/50 rounded-lg shadow-xl',
                    'animate-in fade-in slide-in-from-bottom-2 duration-200',
                    collapsed ? 'left-26' : 'right-0'
                )}
                    style={{ zIndex: 999 }}>
                    <div className="p-4 space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="text-sm font-medium text-white">Account</h3>
                            <button
                                onClick={() => setShowDropdown(false)}
                                className="p-1 hover:bg-neutral-800/50 rounded transition"
                            >
                                <X size={14} className="text-neutral-400" />
                            </button>
                        </div>

                        {githubUsername ? (
                            <Link
                                href={`/u/${githubUsername}`}
                                onClick={() => setShowDropdown(false)}
                                className={clsx(
                                    'w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium rounded transition duration-300',
                                    'bg-neutral-800/50 hover:bg-neutral-800 text-white border border-neutral-700/50'
                                )}
                            >
                                <UserCircle size={16} />
                                <span>View Profile</span>
                            </Link>
                        ) : null}

                        <button
                            type="button"
                            onClick={handleSignOut}
                            disabled={signingOut}
                            className={clsx(
                                'w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium rounded transition duration-300 cursor-pointer',
                                'bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20',
                                'disabled:opacity-50 disabled:cursor-not-allowed'
                            )}
                        >
                            {signingOut ? (
                                <>
                                    <div className="animate-spin h-4 w-4 border-2 border-red-400 border-t-transparent rounded-full" />
                                    <span>Signing out…</span>
                                </>
                            ) : (
                                <>
                                    <LogOut size={16} />
                                    <span>Sign Out</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

