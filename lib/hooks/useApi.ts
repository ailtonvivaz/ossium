import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

// Query Keys
export const queryKeys = {
    userProfile: ['user', 'profile'] as const,
    userAccount: ['user', 'account'] as const,
    userPRsValidation: (filter: string, userId?: string) =>
        ['user', 'prs-validation', filter, userId] as const,
    contributors: (limit: number, search: string) =>
        ['contributors', limit, search] as const,
    dashboardActivity: ['dashboard', 'activity'] as const,
    dashboardPRs: ['dashboard', 'prs'] as const,
    dashboardIssues: ['dashboard', 'issues'] as const,
    isAdmin: ['user', 'isAdmin'] as const,
};

// Types
interface UserProfile {
    user: {
        id: string;
        name: string;
        email: string;
        emailVerified: boolean;
        image: string | null;
        createdAt: string;
        updatedAt: string;
        githubUsername: string | null;
        githubConnected: boolean;
        lastGithubSync: string | null;
        bio: string | null;
        website: string | null;
        location: string | null;
        twitterHandle: string | null;
        isPremium: boolean;
        premiumExpiresAt: string | null;
        bannerUrl: string | null;
        statusTag?: string | null;
    };
    stats: {
        contributionScore: number;
        totalPRs: number;
        mergedPRs: number;
        totalIssues: number;
        closedIssues: number;
        lastSyncedAt: string;
    } | null;
}

interface AccountProvider {
    provider: string | null;
    providers: string[];
    hasGithub: boolean;
    hasGoogle: boolean;
}

// User Profile Query
export function useUserProfile(githubUsername?: string) {
    return useQuery({
        queryKey: githubUsername
            ? [...queryKeys.userProfile, githubUsername]
            : queryKeys.userProfile,
        queryFn: async () => {
            const url = githubUsername
                ? `/api/user/profile?githubUsername=${encodeURIComponent(githubUsername)}`
                : '/api/user/profile';
            const response = await fetch(url);
            if (!response.ok) {
                throw new Error('Failed to fetch user profile');
            }
            return response.json() as Promise<UserProfile>;
        },
        staleTime: 3 * 60 * 1000, // 3 minutes
    });
}

// User Account Provider Query
export function useAccountProvider() {
    return useQuery({
        queryKey: queryKeys.userAccount,
        queryFn: async () => {
            const response = await fetch('/api/user/account');
            if (!response.ok) {
                throw new Error('Failed to fetch account provider');
            }
            return response.json() as Promise<AccountProvider>;
        },
        staleTime: 10 * 60 * 1000, // 10 minutes - rarely changes
    });
}

// PRs Validation Query
export function usePRsValidation(filter: 'all' | 'valid' | 'invalid' = 'all', userId?: string) {
    return useQuery({
        queryKey: queryKeys.userPRsValidation(filter, userId),
        queryFn: async () => {
            const params = new URLSearchParams({ filter });
            if (userId) params.append('userId', userId);
            const response = await fetch(`/api/user/prs-validation?${params}`);
            if (!response.ok) {
                throw new Error('Failed to fetch PRs validation');
            }
            return response.json();
        },
        staleTime: 2 * 60 * 1000, // 2 minutes
    });
}

// Contributors Query
export function useContributors(limit: number = 50, search: string = '') {
    return useQuery({
        queryKey: queryKeys.contributors(limit, search),
        queryFn: async () => {
            const params = new URLSearchParams({
                limit: limit.toString(),
                ...(search && { search })
            });
            const response = await fetch(`/api/contributors?${params}`);
            if (!response.ok) {
                throw new Error('Failed to fetch contributors');
            }
            return response.json();
        },
        staleTime: 5 * 60 * 1000, // 5 minutes
    });
}

// Admin Status Query
export function useIsAdmin() {
    return useQuery({
        queryKey: queryKeys.isAdmin,
        queryFn: async () => {
            const response = await fetch('/api/user/is-admin');
            if (!response.ok) {
                throw new Error('Failed to check admin status');
            }
            return response.json();
        },
        staleTime: 10 * 60 * 1000, // 10 minutes
    });
}

// Update Profile Mutation
export function useUpdateProfile() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (data: {
            bio?: string;
            website?: string;
            location?: string;
            twitterHandle?: string;
            statusTag?: string;
        }) => {
            const response = await fetch('/api/user/profile', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || 'Failed to update profile');
            }
            return response.json();
        },
        onSuccess: () => {
            // Invalidate and refetch user profile
            queryClient.invalidateQueries({ queryKey: queryKeys.userProfile });
        },
    });
}

// Sync GitHub Data Mutation
export function useSyncGithub() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async () => {
            const response = await fetch('/api/user/sync', {
                method: 'POST',
            });
            if (!response.ok) {
                const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
                throw new Error(errorData.error || `Sync failed with status ${response.status}`);
            }
            return response.json();
        },
        onSuccess: () => {
            // Invalidate related queries
            queryClient.invalidateQueries({ queryKey: queryKeys.userProfile });
            queryClient.invalidateQueries({ queryKey: ['user', 'prs-validation'] });
            queryClient.invalidateQueries({ queryKey: queryKeys.dashboardActivity });
        },
    });
}

// Toggle PR Validation Mutation (Admin only)
export function useTogglePRValidation() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ prId, isValid }: { prId: string; isValid: boolean }) => {
            const response = await fetch('/api/user/prs-validation', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prId, isValid: !isValid }),
            });
            if (!response.ok) {
                throw new Error('Failed to update PR validation');
            }
            return response.json();
        },
        onSuccess: () => {
            // Invalidate PRs validation queries
            queryClient.invalidateQueries({ queryKey: ['user', 'prs-validation'] });
            queryClient.invalidateQueries({ queryKey: queryKeys.userProfile });
        },
    });
}
