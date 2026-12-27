'use client';

import { signIn } from "@/lib/auth-client";
import { clearAuthAttempt, datasite, markAuthAttempt } from "@/lib/datasite";
import { useCachedSession } from '@/lib/use-cached-session';
import type { SocialProvider } from '@/lib/auth';
import Image from 'next/image';
import { useRouter } from "next/navigation";
import { useEffect, useState } from 'react';

const LAST_PROVIDER_KEY = 'ossium:lastSignInProvider';
const PENDING_PROVIDER_KEY = 'ossium:pendingSignInProvider';

type Provider = SocialProvider;

const PROVIDER_LABELS: Record<Provider, string> = {
  google: 'Continue with Google',
  github: 'Continue with GitHub',
  discord: 'Continue with Discord',
  microsoft: 'Continue with Microsoft',
};

const ALL_PROVIDERS: Provider[] = ['google', 'github', 'discord', 'microsoft'];

/**
 * "Last used" only reflects a completed sign-in, not a cancelled OAuth click.
 * Flow: click → sessionStorage pending → after redirect + session, commit to last used.
 */
export function commitPendingSignInProvider() {
  if (typeof window === 'undefined') return;
  try {
    const pending = sessionStorage.getItem(PENDING_PROVIDER_KEY);
    if (pending && pending in PROVIDER_LABELS) {
      localStorage.setItem(LAST_PROVIDER_KEY, pending);
      sessionStorage.removeItem(PENDING_PROVIDER_KEY);
    }
  } catch {
    /* ignore */
  }
}

export default function Signin({ providers: availableProviders = ALL_PROVIDERS }: { providers?: Provider[] }) {
  const [loading, setLoading] = useState<Provider | null>(null);
  const { data: session, isPending } = useCachedSession();
  const router = useRouter();
  const [lastProvider, setLastProvider] = useState<Provider | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      // Migrate old key once
      const legacy = localStorage.getItem('ossium:lastProvider');
      const current = localStorage.getItem(LAST_PROVIDER_KEY);
      if (!current && legacy && legacy in PROVIDER_LABELS) {
        localStorage.setItem(LAST_PROVIDER_KEY, legacy);
        localStorage.removeItem('ossium:lastProvider');
      }
      const stored = localStorage.getItem(LAST_PROVIDER_KEY);
      if (stored && stored in PROVIDER_LABELS) {
        setLastProvider(stored as Provider);
      }
    } catch {
      /* ignore */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (session && !isPending) {
      commitPendingSignInProvider();
      router.replace('/home');
    }
  }, [session, isPending, router]);

  const handleSignIn = async (provider: Provider) => {
    try {
      setLoading(provider);
      // Intent only — do not mark "last used" until OAuth actually succeeds
      sessionStorage.setItem(PENDING_PROVIDER_KEY, provider);
      markAuthAttempt(provider);
      await signIn.social({
        provider,
        callbackURL: '/home',
      });
      // Redirects away on success; if it returns without navigating, clear loading
    } catch (err) {
      console.error(`[AUTH] Sign-in error for ${provider}:`, err);
      clearAuthAttempt();
      datasite.track("sign_in_failed");
      try {
        sessionStorage.removeItem(PENDING_PROVIDER_KEY);
      } catch {
        /* ignore */
      }
      setLoading(null);
    }
  };

  if (isPending || !ready) {
    return (
      <div className="flex w-full bg-black min-h-screen items-center justify-center">
        <Image
          className="absolute inset-0 w-full h-full object-cover opacity-[0.2] pointer-events-none"
          src="/background-auth.webp"
          width={100}
          height={100}
          style={{ objectFit: 'cover' }}
          alt=""
        />
        <div className="relative z-10">
          <div className="animate-spin h-4 w-4 border border-white/10 border-t-white/60 rounded-full mx-auto" />
        </div>
      </div>
    );
  }

  const providers: Provider[] = lastProvider && availableProviders.includes(lastProvider)
    ? [lastProvider, ...availableProviders.filter((p) => p !== lastProvider)]
    : availableProviders;

  return (
    <div className="flex w-full bg-black min-h-screen items-center justify-center">
      <Image
        className="absolute inset-0 w-full h-full object-cover opacity-[0.2] pointer-events-none"
        src="/background-auth.webp"
        width={100}
        height={100}
        style={{ objectFit: 'cover' }}
        alt=""
      />

      <div className="relative z-10 w-full max-w-[280px] mx-auto px-8">
        <div className="text-center mb-20">
          <h1 className="text-lg font-thin text-white/90 tracking-[0.4em] uppercase">
            Welcome contributors
          </h1>
          <div className="w-8 h-px bg-white/20 mx-auto mt-6" />
        </div>

        <div className="flex flex-col gap-3">
          {providers.map((provider) => {
            const isLast = lastProvider === provider;
            const isLoading = loading === provider;
            const isGoogle = provider === 'google';
            const label = PROVIDER_LABELS[provider];

            return (
              <div key={provider} className="relative">
                {isLast ? (
                  <p className="mb-1.5 text-center text-[10px] tracking-wider text-white/40 uppercase">
                    Last used: {label.replace('Continue with ', '')}
                  </p>
                ) : null}
                <button
                  type="button"
                  disabled={loading !== null}
                  onClick={() => handleSignIn(provider)}
                  className={
                    isGoogle
                      ? 'w-full h-10 cursor-pointer bg-white/85 hover:bg-white/95 text-black font-light text-xs tracking-[0.15em] disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none transition-all duration-300 border-0 flex items-center justify-center gap-2.5 group relative overflow-hidden'
                      : 'w-full h-10 cursor-pointer bg-neutral-900/90 hover:bg-neutral-800/95 text-white font-light text-xs tracking-[0.15em] disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none transition-all duration-300 border border-neutral-700/50 flex items-center justify-center gap-2.5 group relative overflow-hidden'
                  }
                >
                  {isLoading ? (
                    <div
                      className={
                        isGoogle
                          ? 'animate-spin h-3 w-3 border border-gray-600 border-t-black rounded-full'
                          : 'animate-spin h-3 w-3 border border-neutral-600 border-t-white rounded-full'
                      }
                    />
                  ) : isGoogle ? (
                    <GoogleIcon />
                  ) : provider === 'github' ? (
                    <GitHubIcon />
                  ) : provider === 'discord' ? (
                    <DiscordIcon />
                  ) : (
                    <MicrosoftIcon />
                  )}
                  <span className="relative z-10">
                    {isLoading ? 'Signing in\u2026' : label}
                  </span>
                </button>
              </div>
            );
          })}
        </div>

        <div className="text-center mt-16">
          <p className="text-white/40 text-[10px] font-extralight tracking-[0.35em] uppercase">
            Your privacy is protected
          </p>
        </div>
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="12"
      height="12"
      viewBox="0 0 256 262"
      className="group-hover:scale-110 transition-transform duration-300"
      aria-hidden
    >
      <path
        fill="#4285F4"
        d="M255.878 133.451c0-10.734-.871-18.567-2.756-26.69H130.55v48.448h71.947c-1.45 12.04-9.283 30.172-26.69 42.356l-.244 1.622l38.755 30.023l2.685.268c24.659-22.774 38.875-56.282 38.875-96.027"
      />
      <path
        fill="#34A853"
        d="M130.55 261.1c35.248 0 64.839-11.605 86.453-31.622l-41.196-31.913c-11.024 7.688-25.82 13.055-45.257 13.055c-34.523 0-63.824-22.773-74.269-54.25l-1.531.13l-40.298 31.187l-.527 1.465C35.393 231.798 79.49 261.1 130.55 261.1"
      />
      <path
        fill="#FBBC05"
        d="M56.281 156.37c-2.756-8.123-4.351-16.827-4.351-25.82c0-8.994 1.595-17.697 4.206-25.82l-.073-1.73L15.26 71.312l-1.335.635C5.077 89.644 0 109.517 0 130.55s5.077 40.905 13.925 58.602z"
      />
      <path
        fill="#EB4335"
        d="M130.55 50.479c24.514 0 41.05 10.589 50.479 19.438l36.844-35.974C195.245 12.91 165.798 0 130.55 0C79.49 0 35.393 29.301 13.925 71.947l42.211 32.783c10.59-31.477 39.891-54.251 74.414-54.251"
      />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="currentColor"
      className="group-hover:scale-110 transition-transform duration-300"
      aria-hidden
    >
      <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
    </svg>
  );
}

function DiscordIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="currentColor"
      className="group-hover:scale-110 transition-transform duration-300"
      aria-hidden
    >
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.095 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.095 2.157 2.42 0 1.333-.947 2.418-2.157 2.418z" />
    </svg>
  );
}

function MicrosoftIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="12"
      height="12"
      viewBox="0 0 24 24"
      className="group-hover:scale-110 transition-transform duration-300"
      aria-hidden
    >
      <rect x="1" y="1" width="10" height="10" fill="#F25022" />
      <rect x="13" y="1" width="10" height="10" fill="#7FBA00" />
      <rect x="1" y="13" width="10" height="10" fill="#00A4EF" />
      <rect x="13" y="13" width="10" height="10" fill="#FFB900" />
    </svg>
  );
}
