import { z } from 'zod';

export const userProfileUpdateSchema = z.object({
    githubUsername: z.string().min(1).max(39).regex(/^[a-zA-Z0-9-]+$/, 'Invalid GitHub username format').optional(),
    bio: z.string().max(500).optional(),
    website: z.string().url().max(200).optional(),
    location: z.string().max(100).optional(),
    twitterHandle: z.string().max(50).optional(),
    statusTag: z.string().max(50).optional(),
});
