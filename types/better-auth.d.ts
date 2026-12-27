import type { Session, User } from 'better-auth/types';

// Extend Better Auth user type to include custom fields
declare module 'better-auth/types' {
  interface User {
    avatarUrl?: string | null;
    isPremium?: boolean;
    premiumExpiresAt?: Date | null;
    premiumPlanType?: string | null;
    githubUsername?: string | null;
    emailProductUpdates?: boolean;
  }

  interface Session {
    user: User & {
      avatarUrl?: string | null;
      isPremium?: boolean;
      premiumExpiresAt?: Date | null;
      premiumPlanType?: string | null;
      githubUsername?: string | null;
      emailProductUpdates?: boolean;
    };
  }
}

export { };
