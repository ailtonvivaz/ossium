import { createAuthClient } from "better-auth/react";

if (!process.env.NEXT_PUBLIC_APP_URL) {
  throw new Error("NEXT_PUBLIC_APP_URL not set");
}

// In the browser, talk to the SAME origin the page was served from
// (http://localhost:3000 locally, https://dev.ossium.in via Cloudflare tunnel).
// Pinning baseURL to NEXT_PUBLIC_APP_URL makes cross-origin requests and dies
// on CORS whenever you open the app through a different host.
const baseURL =
  typeof window !== "undefined"
    ? window.location.origin
    : process.env.NEXT_PUBLIC_APP_URL;

export const authClient = createAuthClient({ baseURL });

export const { signIn, signOut, useSession } = authClient;
