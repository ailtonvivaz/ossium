'use client';

import { Github, Twitter } from "@/components/brand-icons";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCachedSession } from '@/lib/use-cached-session';
import { Award, Calendar, CheckCircle2, Clock, Crown, ExternalLink, Globe, Image as ImageIcon, Loader2, LogOut, Mail, MapPin, Monitor, RefreshCw, Settings, Shield, Tag, Trash2, Upload, User as UserIcon } from "lucide-react";
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import ReactCrop, { centerCrop, makeAspectCrop, Crop, PixelCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { datasite } from '@/lib/datasite';
import { ossCardVariants } from '@/lib/theme/oss-card-variants';
import { getBrowserIcon } from '@/lib/theme/browser-icons';

type SettingsTab = 'account' | 'profile' | 'github';

const SETTINGS_TABS: {
  id: SettingsTab;
  label: string;
  description: string;
  icon: typeof UserIcon;
}[] = [
  { id: 'account', label: 'Account Info', description: 'Email, prefs, membership & sessions', icon: UserIcon },
  { id: 'profile', label: 'Edit Profile', description: 'Avatar, bio & links', icon: ImageIcon },
  { id: 'github', label: 'GitHub Connect', description: 'Connect & sync', icon: Github },
];

function formatDate(iso: string, withTime = false) {
  try {
    const date = new Date(iso);
    if (isNaN(date.getTime())) return 'N/A';
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
    });
  } catch {
    return 'N/A';
  }
}

function InfoTile({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof Mail;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start gap-3 rounded-lg bg-[#262626] p-3.5 min-w-0">
      <Icon className="w-4 h-4 text-neutral-300 mt-0.5 shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-xs text-neutral-500 mb-0.5">{label}</p>
        <div className="text-sm text-white break-words">{children}</div>
      </div>
    </div>
  );
}

function FieldLabel({ children }: { children: ReactNode }) {
  return (
    <label className="block text-sm font-medium text-neutral-300 mb-1.5">
      {children}
    </label>
  );
}

const inputClass =
  'w-full px-3.5 py-2.5 rounded-lg bg-transparent border border-neutral-800 text-white text-sm placeholder:text-neutral-600 focus:outline-none focus:border-neutral-600 focus:ring-1 focus:ring-neutral-600 transition-colors';

interface UserData {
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
    gsocStage?: string | null;
    gsocProgress?: string | null;
    /** Prefer product update emails; default true when missing (pre-migration cache) */
    emailProductUpdates?: boolean;
  };
  subscription?: {
    planType: string | null;
    status: string | null;
    startDate: string | null;
    endDate: string | null;
    cancelAtPeriodEnd: boolean | null;
    cancelledAt: string | null;
    dodopaySubscriptionId: string | null;
  } | null;
  stats: {
    contributionScore: number;
    totalPRs: number;
    mergedPRs: number;
    totalIssues: number;
    closedIssues: number;
    lastSyncedAt: string;
  } | null;
}

function SettingsContent() {
  const { data: session, isPending: sessionPending } = useCachedSession();
  const isAuthenticated = Boolean(
    (session as { user?: unknown } | null | undefined)?.user
  );
  const searchParams = useSearchParams();
  const [userData, setUserData] = useState<UserData | null>(null);
  /** Only the active tab panel shows a spinner — shell never unmounts */
  const [tabLoading, setTabLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);
  const [connectingGithub, setConnectingGithub] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);
  const [accountProvider, setAccountProvider] = useState<string | null>(null);
  const [savingEmailPref, setSavingEmailPref] = useState(false);

  // Crop states
  const [cropModalOpen, setCropModalOpen] = useState(false);
  const [cropSrc, setCropSrc] = useState<string>('');
  const [cropType, setCropType] = useState<'avatar' | 'banner' | null>(null);
  const [crop, setCrop] = useState<Crop>();
  const [completedCrop, setCompletedCrop] = useState<PixelCrop>();
  const imgRef = useRef<HTMLImageElement>(null);

  const [formData, setFormData] = useState({
    name: '',
    bio: '',
    website: '',
    location: '',
    twitterHandle: '',
    statusTag: '',
    gsocStage: ''
  } as any);

  const autoConnectAttempted = useRef(false);
  const profileFetched = useRef(false);
  const accountFetched = useRef(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  const tabFromUrl = searchParams.get('tab') as SettingsTab | null;
  const initialTab: SettingsTab =
    tabFromUrl && SETTINGS_TABS.some((t) => t.id === tabFromUrl)
      ? tabFromUrl
      : searchParams.get('github')
        ? 'github'
        : 'account';
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);

  useEffect(() => {
    if (tabFromUrl && SETTINGS_TABS.some((t) => t.id === tabFromUrl)) {
      setActiveTab(tabFromUrl);
    } else if (searchParams.get('github')) {
      setActiveTab('github');
    }
  }, [tabFromUrl, searchParams]);

  const selectTab = (tab: SettingsTab) => {
    if (tab === activeTab) return;
    setActiveTab(tab);
    // Soft URL update — no navigation, no layout thrash
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', tab);
      window.history.replaceState(null, '', `${url.pathname}?${url.searchParams.toString()}`);
    } catch {
      /* ignore */
    }
  };

  // Helper to crop image using canvas and return a File
  function getCroppedImg(
    image: HTMLImageElement,
    crop: PixelCrop,
    fileName: string,
    fileType: string
  ): Promise<File> {
    const canvas = document.createElement('canvas');
    const scaleX = image.naturalWidth / image.width;
    const scaleY = image.naturalHeight / image.height;
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      throw new Error('No 2d context');
    }

    canvas.width = Math.floor(crop.width * scaleX);
    canvas.height = Math.floor(crop.height * scaleY);

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    ctx.drawImage(
      image,
      crop.x * scaleX,
      crop.y * scaleY,
      crop.width * scaleX,
      crop.height * scaleY,
      0,
      0,
      canvas.width,
      canvas.height
    );

    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error('Canvas is empty'));
            return;
          }
          const file = new File([blob], fileName, { type: fileType });
          resolve(file);
        },
        fileType,
        0.95
      );
    });
  }

  function onImageLoad(e: React.SyntheticEvent<HTMLImageElement>) {
    const { width, height } = e.currentTarget;
    const aspect = cropType === 'avatar' ? 1 : 422 / 71; // 1:1 square for PFP/avatar, 422:71 (~5.94:1) for banner (desktop 844x142)
    const newCrop = centerCrop(
      makeAspectCrop(
        {
          unit: '%',
          width: cropType === 'avatar' ? 90 : 90, // wider initial for banner
        },
        aspect,
        width,
        height
      ),
      width,
      height
    );
    setCrop(newCrop);
  }

  async function handleCropComplete() {
    if (!completedCrop || !imgRef.current || !cropType) {
      return;
    }

    try {
      const croppedImg = await getCroppedImg(
        imgRef.current,
        completedCrop,
        cropType === 'avatar' ? 'avatar.jpg' : 'banner.jpg',
        'image/jpeg'
      );

      setCropModalOpen(false);

      // Now upload the cropped file
      if (cropType === 'avatar') {
        await uploadCroppedAvatar(croppedImg);
      } else {
        await uploadCroppedBanner(croppedImg);
      }

      // Reset crop state
      setCropSrc('');
      setCropType(null);
      setCrop(undefined);
      setCompletedCrop(undefined);
    } catch {
      toast.error('Failed to crop image');
      setCropModalOpen(false);
    }
  }

  function openCropModal(file: File, type: 'avatar' | 'banner') {
    const reader = new FileReader();
    reader.addEventListener('load', () => {
      setCropSrc(reader.result?.toString() || '');
      setCropType(type);
      setCropModalOpen(true);
      setCrop(undefined);
      setCompletedCrop(undefined);
    });
    reader.readAsDataURL(file);
  }

  const userDataRef = useRef<UserData | null>(null);
  useEffect(() => {
    userDataRef.current = userData;
  }, [userData]);

  /** Profile only — cached after first success (no account / auto-connect side effects). */
  const fetchUserData = useCallback(async (opts?: { force?: boolean }) => {
    if (profileFetched.current && userDataRef.current && !opts?.force) {
      return userDataRef.current;
    }
    try {
      const response = await fetch('/api/user/profile');
      if (!response.ok) {
        if (session?.user) {
          const defaultData: UserData = {
            user: {
              id: session.user.id || '',
              name: session.user.name || '',
              email: session.user.email || '',
              emailVerified: false,
              image: session.user.image || null,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
              githubUsername: null,
              githubConnected: false,
              lastGithubSync: null,
              bio: null,
              website: null,
              isPremium: false,
              premiumExpiresAt: null,
              location: null,
              twitterHandle: null,
              bannerUrl: null,
              statusTag: null,
              emailProductUpdates: true,
            },
            stats: null,
          };
          userDataRef.current = defaultData;
          setUserData(defaultData);
          setFormData({
            name: session.user.name || '',
            bio: '',
            website: '',
            location: '',
            twitterHandle: '',
            statusTag: '',
            gsocStage: '',
          } as any);
          profileFetched.current = true;
          return defaultData;
        }
        return null;
      }
      const data = (await response.json()) as UserData;
      userDataRef.current = data;
      setUserData(data);
      setAvatarPreview(data.user.image);
      setBannerPreview(data.user.bannerUrl);
      setFormData({
        name: data.user.name || '',
        bio: data.user.bio || '',
        website: data.user.website || '',
        location: data.user.location || '',
        twitterHandle: data.user.twitterHandle || '',
        statusTag: data.user.statusTag || '',
        gsocStage: data.user.gsocStage || '',
      } as any);
      profileFetched.current = true;
      return data;
    } catch (error) {
      console.error('Error loading user data:', error);
      return null;
    }
  }, [session]);

  const fetchAccountProvider = useCallback(async (opts?: { force?: boolean }) => {
    if (accountFetched.current && !opts?.force) {
      return { provider: accountProvider, hasGithub: undefined as boolean | undefined };
    }
    try {
      const accountRes = await fetch('/api/user/account');
      if (!accountRes.ok) return null;
      const accountData = await accountRes.json();
      setAccountProvider(accountData.provider ?? null);
      accountFetched.current = true;
      return accountData as { provider?: string | null; hasGithub?: boolean };
    } catch (err) {
      console.warn('Failed to fetch account provider:', err);
      return null;
    }
  }, [accountProvider]);

  /**
   * If Better Auth already has a github account *with a live token* (e.g. signed up
   * with GitHub), copy username into app fields. Never triggers OAuth / sign-in.
   * After intentional disconnect, tokens are cleared so this no-ops (404).
   */
  const maybeAutoConnectGithub = useCallback(async (data: UserData) => {
    if (data.user.githubConnected || autoConnectAttempted.current) return;
    autoConnectAttempted.current = true;
    try {
      const accountRes = await fetch('/api/user/account');
      if (!accountRes.ok) return;
      const accountData = await accountRes.json();
      if (!accountData?.hasGithub) return;
      const connectRes = await fetch('/api/user/connect-github', { method: 'POST' });
      if (connectRes.ok) {
        toast.success('GitHub account auto-connected');
        profileFetched.current = false;
        await fetchUserData({ force: true });
      }
      // 404 = no token / disconnected — user must click "Verify GitHub account"
    } catch (err) {
      console.warn('Auto-connect GitHub failed:', err);
    }
  }, [fetchUserData]);

  /** Load only what the active tab needs (no full-page spin). */
  const loadActiveTab = useCallback(async (tab: SettingsTab) => {
    const data = await fetchUserData();
    if (tab === 'account') {
      await fetchAccountProvider();
    }
    if (tab === 'github' && data) {
      await maybeAutoConnectGithub(data);
    }
  }, [fetchUserData, fetchAccountProvider, maybeAutoConnectGithub]);

  const handleSync = useCallback(async () => {
    setSyncing(true);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 60_000);

    try {
      const response = await fetch('/api/user/sync', {
        method: 'POST',
        signal: controller.signal,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        const reference = typeof errorData.errorId === 'string'
          ? ` (reference: ${errorData.errorId})`
          : '';
        throw new Error(`${errorData.error || `Sync failed with status ${response.status}`}${reference}`);
      }

      const result = await response.json();
      toast.success(`Synced ${result.stats?.totalPRs || 0} PRs and ${result.stats?.totalIssues || 0} issues`);
      profileFetched.current = false;
      await fetchUserData({ force: true });
    } catch (error) {
      console.error('Error syncing GitHub data:', error);
      if (controller.signal.aborted) {
        toast.error('GitHub sync is taking too long. It may still finish in the background; wait before trying again.');
      } else {
        toast.error(error instanceof Error ? `Failed to sync: ${error.message}` : 'Failed to sync GitHub data');
      }
    } finally {
      window.clearTimeout(timeoutId);
      setSyncing(false);
    }
  }, [fetchUserData]);

  // Auth gate — wait for session hydrate so we don't bounce logged-in users to /auth
  useEffect(() => {
    if (sessionPending) return;
    if (!isAuthenticated) {
      window.location.href = '/auth';
    }
  }, [sessionPending, isAuthenticated]);

  // Load only the open tab (re-runs when user switches tabs)
  useEffect(() => {
    if (sessionPending || !isAuthenticated) return;
    let cancelled = false;
    (async () => {
      // If profile already cached, skip spinner on revisit for snappy tab switch
      const cached = profileFetched.current && userDataRef.current;
      if (!cached) setTabLoading(true);
      try {
        if (cancelled) return;
        await loadActiveTab(activeTab);
      } finally {
        if (!cancelled) setTabLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-load when tab/auth changes
  }, [activeTab, isAuthenticated, sessionPending]);

  // GitHub OAuth return from standalone connect (never goes through Better Auth login)
  useEffect(() => {
    if (sessionPending || !isAuthenticated) return;
    const github = searchParams.get('github');
    const reason = searchParams.get('reason');
    if (github === 'connected' || github === 'linked') {
      setActiveTab('github');
      toast.success('GitHub account connected successfully!');
      profileFetched.current = false;
      let cancelled = false;
      let syncTimeoutId: ReturnType<typeof setTimeout> | undefined;
      (async () => {
        await fetchUserData({ force: true });
        if (cancelled) return;
        syncTimeoutId = setTimeout(() => handleSync(), 2000);
      })();
      return () => {
        cancelled = true;
        if (syncTimeoutId) clearTimeout(syncTimeoutId);
      };
    }
    if (github === 'error') {
      setActiveTab('github');
      const messages: Record<string, string> = {
        already_linked_other_user:
          'This GitHub account is already linked to a different ossium user. Disconnect it there first, or use another GitHub account.',
        username_taken:
          'That GitHub username is already claimed by another profile.',
        invalid_state: 'Connect expired or was invalid. Please try again.',
        expired_state: 'Connect link expired. Please try again.',
        access_denied: 'GitHub authorization was cancelled.',
      };
      toast.error(
        (reason && messages[reason]) || 'Failed to connect GitHub account'
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, isAuthenticated, sessionPending]);

  const handleDisconnectGitHub = () => {
    toast.warning('Disconnect GitHub?', {
      description: 'Your stats will be removed from the leaderboard. You can reconnect later.',
      action: {
        label: 'Disconnect',
        onClick: () => executeDisconnectGitHub(),
      },
    });
  };

  const executeDisconnectGitHub = async () => {
    setDisconnecting(true);
    try {
      const response = await fetch('/api/user/github/disconnect', {
        method: 'POST'
      });

      if (!response.ok) throw new Error('Failed to disconnect');

      toast.success('GitHub account disconnected');
      // Optimistic UI — do not wait on a stale Redis profile HIT
      setUserData((prev) =>
        prev
          ? {
              ...prev,
              user: {
                ...prev.user,
                githubUsername: null,
                githubConnected: false,
                lastGithubSync: null,
              },
              stats: null,
            }
          : prev,
      );
      userDataRef.current = userDataRef.current
        ? {
            ...userDataRef.current,
            user: {
              ...userDataRef.current.user,
              githubUsername: null,
              githubConnected: false,
              lastGithubSync: null,
            },
            stats: null,
          }
        : null;
      // Allow auto-connect only after a fresh OAuth (account token must exist again)
      autoConnectAttempted.current = true;
      accountFetched.current = false;
      profileFetched.current = false;
      await fetchUserData({ force: true });
      await fetchAccountProvider({ force: true });
    } catch (error) {
      console.error('Error disconnecting GitHub:', error);
      toast.error('Failed to disconnect GitHub account');
    } finally {
      setDisconnecting(false);
    }
  }

  async function handleSaveProfile() {
    setSaving(true);
    const promise = fetch('/api/user/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formData)
    });

    toast.promise(promise, {
      loading: 'Saving profile...',
      success: 'Profile updated successfully!',
      error: 'Failed to update profile'
    });

    try {
      const response = await promise;
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update profile');
      }
      profileFetched.current = false;
      await fetchUserData({ force: true });
    } catch (error) {
      console.error('Profile save error:', error);
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleEmailProductUpdates() {
    if (!userData || savingEmailPref) return;
    const next = !(userData.user.emailProductUpdates ?? true);
    const previous = userData.user.emailProductUpdates ?? true;

    // Optimistic update
    setUserData((prev) =>
      prev
        ? {
            ...prev,
            user: { ...prev.user, emailProductUpdates: next },
          }
        : prev
    );
    setSavingEmailPref(true);

    try {
      const response = await fetch('/api/user/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emailProductUpdates: next }),
      });
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.error || 'Failed to update preference');
      }
      profileFetched.current = false;
      toast.success(next ? 'Product update emails enabled' : 'Product update emails disabled');
    } catch (error) {
      setUserData((prev) =>
        prev
          ? {
              ...prev,
              user: { ...prev.user, emailProductUpdates: previous },
            }
          : prev
      );
      toast.error(
        error instanceof Error ? error.message : 'Failed to update email preference'
      );
    } finally {
      setSavingEmailPref(false);
    }
  }

  async function handleAvatarUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Invalid file type. Only JPG, PNG, GIF, and WebP are allowed');
      return;
    }

    // Validate file size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('File size too large. Maximum size is 5MB');
      return;
    }

    // Open crop modal instead of direct upload
    openCropModal(file, 'avatar');
  }

  // Actual upload after cropping
  async function uploadCroppedAvatar(file: File) {
    setUploadingAvatar(true);
    try {
      const body = new FormData();
      body.append('avatar', file);

      const response = await fetch('/api/user/avatar', {
        method: 'POST',
        body: body
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to upload avatar');
      }

      const data = await response.json();
      datasite.track("file_uploaded");
      setAvatarPreview(data.image);
      toast.success('Avatar uploaded successfully!');
      profileFetched.current = false;
      await fetchUserData({ force: true });
      if (avatarInputRef.current) avatarInputRef.current.value = '';
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to upload avatar');
    } finally {
      setUploadingAvatar(false);
    }
  }

  const handleAvatarDelete = () => {
    toast.warning('Remove avatar?', {
      action: {
        label: 'Remove',
        onClick: () => executeAvatarDelete(),
      },
    });
  };

  const executeAvatarDelete = async () => {
    setUploadingAvatar(true);
    try {
      const response = await fetch('/api/user/avatar', {
        method: 'DELETE'
      });

      if (!response.ok) throw new Error('Failed to remove avatar');

      setAvatarPreview(null);
      toast.success('Avatar removed');
      profileFetched.current = false;
      await fetchUserData({ force: true });
    } catch {
      toast.error('Failed to remove avatar');
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function handleBannerUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      toast.error('Invalid file type');
      return;
    }

    // Validate file size (10MB for banners)
    if (file.size > 10 * 1024 * 1024) {
      toast.error('File size too large. Maximum size is 10MB');
      return;
    }

    // Open crop modal instead of direct upload
    openCropModal(file, 'banner');
  }

  // Actual upload after cropping
  async function uploadCroppedBanner(file: File) {
    setUploadingBanner(true);
    try {
      const body = new FormData();
      body.append('banner', file);

      const response = await fetch('/api/user/banner', {
        method: 'POST',
        body: body
      });

      if (!response.ok) throw new Error('Failed to upload banner');

      const data = await response.json();
      datasite.track("file_uploaded");
      setBannerPreview(data.bannerUrl);
      toast.success('Banner uploaded successfully!');
      profileFetched.current = false;
      await fetchUserData({ force: true });
      if (bannerInputRef.current) bannerInputRef.current.value = '';
    } catch {
      toast.error('Failed to upload banner');
    } finally {
      setUploadingBanner(false);
    }
  }

  const handleBannerDelete = () => {
    toast.warning('Remove banner?', {
      action: {
        label: 'Remove',
        onClick: () => executeBannerDelete(),
      },
    });
  };

  const executeBannerDelete = async () => {
    setUploadingBanner(true);
    try {
      const response = await fetch('/api/user/banner', {
        method: 'DELETE'
      });
      if (!response.ok) throw new Error('Failed to remove banner');
      setBannerPreview(null);
      toast.success('Banner removed');
      profileFetched.current = false;
      await fetchUserData({ force: true });
    } catch {
      toast.error('Failed to remove banner');
    } finally {
      setUploadingBanner(false);
    }
  }

  const activeMeta = SETTINGS_TABS.find((t) => t.id === activeTab)!;

  return (
    <div className="relative w-full min-h-full p-4 sm:p-6 lg:p-8 z-10 overflow-x-hidden bg-[#0E0F10]">
      <div className="mx-auto max-w-4xl">
        {/* Stable shell — never unmounts (prevents page blink) */}
        <div className="mb-5">
          <div className="flex items-center gap-2.5 mb-1">
            <Settings className="w-7 h-7 text-white" />
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">Settings</h1>
          </div>
          <p className="text-sm text-neutral-500">
            Manage your account, profile, and GitHub connection
          </p>
        </div>

        <nav
          className={cn(ossCardVariants.panel, 'p-1.5 sm:p-2 gap-0 mb-4')}
          aria-label="Settings sections"
        >
          <ul className="flex flex-row gap-1 overflow-x-auto scrollbar-none">
            {SETTINGS_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <li key={tab.id} className="shrink-0 flex-1 min-w-[5.5rem] sm:min-w-0">
                  <button
                    type="button"
                    onClick={() => selectTab(tab.id)}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'w-full flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 rounded-lg px-2.5 sm:px-3 py-2 sm:py-2.5 text-center sm:text-left transition-colors',
                      active
                        ? 'bg-white/[0.07] text-white'
                        : 'text-neutral-400 hover:bg-white/[0.03] hover:text-neutral-200'
                    )}
                  >
                    <Icon
                      className={cn(
                        'size-4 shrink-0',
                        active ? 'text-white' : 'text-neutral-500'
                      )}
                    />
                    <span className="text-xs sm:text-sm font-medium leading-tight">
                      {tab.label}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Fixed min-height content slot — only active tab DOM is mounted */}
        <div className="min-w-0 min-h-[min(52vh,420px)]">
          <div className="mb-3 h-11">
            <h2 className="text-base sm:text-lg font-semibold text-white leading-tight">
              {activeMeta.label}
            </h2>
            <p className="text-xs text-neutral-500">{activeMeta.description}</p>
          </div>

          {sessionPending || tabLoading ? (
            <div className={cn(ossCardVariants.skeleton, 'min-h-[280px]')} aria-busy="true" />
          ) : !userData ? (
            <div className={cn(ossCardVariants.panel, 'p-6 text-center text-sm text-neutral-400')}>
              Couldn&apos;t load your settings. Try refreshing the page.
            </div>
          ) : (
            <>
            {activeTab === 'account' && (
              <div className={cn(ossCardVariants.panel, 'flex flex-col gap-4 p-4 sm:p-5')}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <InfoTile icon={Tag} label="Account provider">
                    <span className="capitalize">{accountProvider || '—'}</span>
                  </InfoTile>
                  <InfoTile icon={Mail} label="Email">
                    {userData.user.email}
                  </InfoTile>
                  <InfoTile icon={Calendar} label="Member since">
                    {formatDate(userData.user.createdAt)}
                  </InfoTile>
                  <InfoTile icon={Clock} label="Last updated">
                    {formatDate(userData.user.updatedAt)}
                  </InfoTile>
                  {userData.user.githubUsername ? (
                    <InfoTile icon={Github} label="GitHub">
                      <a
                        href={`https://github.com/${userData.user.githubUsername}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 hover:text-white transition-colors"
                      >
                        @{userData.user.githubUsername}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </InfoTile>
                  ) : null}
                  {userData.user.lastGithubSync ? (
                    <InfoTile icon={RefreshCw} label="Last GitHub sync">
                      {formatDate(userData.user.lastGithubSync, true)}
                    </InfoTile>
                  ) : null}
                  {userData.user.location ? (
                    <InfoTile icon={MapPin} label="Location">
                      {userData.user.location}
                    </InfoTile>
                  ) : null}
                  {userData.user.website ? (
                    <InfoTile icon={Globe} label="Website">
                      <a
                        href={userData.user.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 hover:text-white transition-colors truncate max-w-full"
                      >
                        {userData.user.website.replace(/^https?:\/\//, '')}
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    </InfoTile>
                  ) : null}
                  {userData.user.twitterHandle ? (
                    <InfoTile icon={Twitter} label="Twitter">
                      <a
                        href={`https://twitter.com/${userData.user.twitterHandle}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 hover:text-white transition-colors"
                      >
                        @{userData.user.twitterHandle}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </InfoTile>
                  ) : null}
                  {userData.user.statusTag ? (
                    <InfoTile icon={Tag} label="Status">
                      {userData.user.statusTag}
                    </InfoTile>
                  ) : null}
                  {userData.user.gsocStage ? (
                    <InfoTile icon={Award} label="GSoC stage">
                      <span className="capitalize">{userData.user.gsocStage}</span>
                    </InfoTile>
                  ) : null}
                </div>
                {userData.user.bio ? (
                  <div className="rounded-lg bg-[#262626] p-3.5">
                    <p className="text-xs text-neutral-500 mb-1">Bio</p>
                    <p className="text-sm text-white whitespace-pre-wrap">{userData.user.bio}</p>
                  </div>
                ) : null}

                {/* Email preferences */}
                <div className="rounded-lg bg-[#262626] p-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0">
                      <Mail className="w-4 h-4 text-neutral-300 mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white">
                          Email me product updates
                        </p>
                        <p className="text-xs text-neutral-500 mt-0.5">
                          Occasional emails about new features, improvements, and
                          announcements. You can turn this off anytime.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={userData.user.emailProductUpdates ?? true}
                      aria-label="Email me product updates"
                      disabled={savingEmailPref}
                      onClick={handleToggleEmailProductUpdates}
                      className={cn(
                        'w-12 h-6 rounded-full relative shrink-0 transition-colors disabled:opacity-60',
                        (userData.user.emailProductUpdates ?? true)
                          ? 'bg-white'
                          : 'bg-neutral-700'
                      )}
                    >
                      <div
                        className={cn(
                          'absolute top-1 w-4 h-4 rounded-full transition-all',
                          (userData.user.emailProductUpdates ?? true)
                            ? 'right-1 bg-neutral-900'
                            : 'left-1 bg-white'
                        )}
                      />
                    </button>
                </div>
              </div>

              <SessionSection />
              </div>

            )}

            {activeTab === 'profile' && (
              <div className={cn(ossCardVariants.panel, 'flex flex-col gap-5 p-4 sm:p-5')}>
                {/* Avatar */}
                <div>
                  <FieldLabel>Avatar</FieldLabel>
                  <div className="flex items-center gap-4 sm:gap-5">
                    <div className="relative w-20 h-20 rounded-full overflow-hidden bg-neutral-900 border border-neutral-700/50 flex items-center justify-center shrink-0">
                      {avatarPreview || userData?.user.image ? (
                        <Image
                          src={avatarPreview || userData?.user.image || ''}
                          alt="Avatar"
                          width={80}
                          height={80}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <UserIcon className="w-10 h-10 text-neutral-600" />
                      )}
                      {uploadingAvatar && (
                        <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                          <Loader2 className="w-6 h-6 animate-spin text-neutral-300" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap gap-2">
                        <label
                          htmlFor="avatar-upload"
                          className={cn(
                            'inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white text-neutral-900 hover:opacity-90 text-sm font-medium cursor-pointer transition-opacity',
                            uploadingAvatar && 'opacity-50 cursor-not-allowed'
                          )}
                        >
                          {uploadingAvatar ? (
                            <><Loader2 className="w-4 h-4 animate-spin" />Uploading…</>
                          ) : (
                            <><Upload className="w-4 h-4" />Upload</>
                          )}
                        </label>
                        <input
                          ref={avatarInputRef}
                          id="avatar-upload"
                          type="file"
                          accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
                          onChange={handleAvatarUpload}
                          disabled={uploadingAvatar}
                          className="hidden"
                        />
                        {(avatarPreview || userData?.user.image) && (
                          <button
                            type="button"
                            onClick={handleAvatarDelete}
                            disabled={uploadingAvatar}
                            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-red-500/25 bg-red-500/10 text-red-400 text-sm hover:bg-red-500/20 disabled:opacity-50"
                          >
                            <Trash2 className="w-4 h-4" />
                            Remove
                          </button>
                        )}
                      </div>
                      <p className="text-[11px] text-neutral-500 mt-1.5">JPG, PNG, GIF or WebP. Max 5MB.</p>
                    </div>
                  </div>
                </div>

                {/* Banner */}
                <div>
                  <FieldLabel>
                    <span className="inline-flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5" />
                      Banner
                    </span>
                  </FieldLabel>
                  <div className="relative w-full h-28 sm:h-32 rounded-lg overflow-hidden bg-neutral-900 border border-neutral-800 mb-2.5">
                    {bannerPreview || userData?.user.bannerUrl ? (
                      <Image
                        src={bannerPreview || userData?.user.bannerUrl || ''}
                        alt="Banner"
                        fill
                        className="object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-neutral-600 text-sm">
                        No banner set
                      </div>
                    )}
                    {uploadingBanner && (
                      <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                        <Loader2 className="w-7 h-7 animate-spin text-neutral-300" />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <label
                      htmlFor="banner-upload"
                      className={cn(
                        'inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-neutral-700 bg-neutral-900 text-sm font-medium cursor-pointer hover:bg-neutral-800 transition-colors',
                        uploadingBanner && 'opacity-50 cursor-not-allowed'
                      )}
                    >
                      {uploadingBanner ? (
                        <><Loader2 className="w-4 h-4 animate-spin" />Uploading…</>
                      ) : (
                        <><Upload className="w-4 h-4" />Upload banner</>
                      )}
                    </label>
                    <input
                      ref={bannerInputRef}
                      id="banner-upload"
                      type="file"
                      accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
                      onChange={handleBannerUpload}
                      disabled={uploadingBanner}
                      className="hidden"
                    />
                    {(bannerPreview || userData?.user.bannerUrl) && (
                      <button
                        type="button"
                        onClick={handleBannerDelete}
                        disabled={uploadingBanner}
                        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-red-500/25 bg-red-500/10 text-red-400 text-sm hover:bg-red-500/20 disabled:opacity-50"
                      >
                        <Trash2 className="w-4 h-4" />
                        Remove
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-neutral-500 mt-1.5">
                    Max 10MB.
                  </p>
                </div>

                <div>
                  <FieldLabel>Status / Tag</FieldLabel>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {['Open to work', 'Currently working', 'Looking for collaborators', 'Mentor available'].map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setFormData({ ...formData, statusTag: tag })}
                        className={cn(
                          'px-2.5 py-1 rounded-full border text-xs transition-colors',
                          formData.statusTag === tag
                            ? 'bg-white text-neutral-900 border-white'
                            : 'bg-transparent text-neutral-300 border-neutral-800 hover:border-neutral-600'
                        )}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={formData.statusTag}
                    onChange={(e) => setFormData({ ...formData, statusTag: e.target.value.slice(0, 40) })}
                    placeholder="Custom status"
                    className={inputClass}
                  />
                </div>

                <div>
                  <FieldLabel>GSoC / Contribution stage</FieldLabel>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {['exploring', 'applying', 'selected', 'coding', 'alumni'].map((stage) => (
                      <button
                        key={stage}
                        type="button"
                        onClick={() => setFormData({ ...formData, gsocStage: stage } as any)}
                        className={cn(
                          'px-2.5 py-1 rounded-full border text-xs capitalize transition-colors',
                          formData.gsocStage === stage
                            ? 'bg-white text-neutral-900 border-white'
                            : 'bg-transparent text-neutral-300 border-neutral-800 hover:border-neutral-600'
                        )}
                      >
                        {stage}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, gsocStage: '' } as any)}
                      className={cn(
                        'px-2.5 py-1 rounded-full border text-xs transition-colors',
                        !formData.gsocStage
                          ? 'bg-neutral-700 text-white border-neutral-600'
                          : 'bg-transparent text-neutral-500 border-neutral-800'
                      )}
                    >
                      Clear
                    </button>
                  </div>
                  <input
                    type="text"
                    value={formData.gsocStage || ''}
                    onChange={(e) => setFormData({ ...formData, gsocStage: e.target.value.slice(0, 20) } as any)}
                    placeholder="Custom (e.g. exploring-2026)"
                    className={inputClass}
                  />
                </div>

                <div>
                  <FieldLabel>Name</FieldLabel>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Your display name"
                    className={inputClass}
                  />
                </div>

                <div>
                  <FieldLabel>Bio</FieldLabel>
                  <textarea
                    value={formData.bio}
                    onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                    rows={3}
                    placeholder="Tell us about yourself…"
                    className={cn(inputClass, 'resize-y min-h-[88px]')}
                  />
                </div>

                <div>
                  <FieldLabel>
                    <span className="inline-flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5" /> Website
                    </span>
                  </FieldLabel>
                  <input
                    type="url"
                    value={formData.website}
                    onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                    placeholder="https://yourwebsite.com"
                    className={inputClass}
                  />
                </div>

                <div>
                  <FieldLabel>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5" /> Location
                    </span>
                  </FieldLabel>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    placeholder="City, Country"
                    className={inputClass}
                  />
                </div>

                <div>
                  <FieldLabel>
                    <span className="inline-flex items-center gap-1.5">
                      <Twitter className="w-3.5 h-3.5" /> Twitter handle
                    </span>
                  </FieldLabel>
                  <input
                    type="text"
                    value={formData.twitterHandle}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        twitterHandle: e.target.value.replace('@', ''),
                      })
                    }
                    placeholder="username (without @)"
                    className={inputClass}
                  />
                </div>

                <button
                  type="button"
                  onClick={handleSaveProfile}
                  disabled={saving}
                  className="w-full sm:w-auto sm:self-start px-6 py-2.5 rounded-lg bg-white text-neutral-900 text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  {saving ? 'Saving…' : 'Save profile'}
                </button>
              </div>
            )}

            {activeTab === 'github' && userData && (
              <div className={cn(ossCardVariants.panel, 'flex flex-col gap-4 p-4 sm:p-5')}>
                {userData.user.githubConnected ? (
                  <>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg bg-[#262626] p-3.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <CheckCircle2 className="w-5 h-5 text-white shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-white">
                            Connected as @{userData.user.githubUsername}
                          </p>
                          {userData.user.lastGithubSync ? (
                            <p className="text-xs text-neutral-500 mt-0.5">
                              Last synced: {new Date(userData.user.lastGithubSync).toLocaleString()}
                            </p>
                          ) : null}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleDisconnectGitHub}
                        disabled={disconnecting}
                        className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg border border-red-500/25 bg-red-500/10 text-red-400 text-sm hover:bg-red-500/20 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {disconnecting ? (
                          <><Loader2 className="w-4 h-4 animate-spin" />Disconnecting…</>
                        ) : (
                          <><LogOut className="w-4 h-4" />Disconnect</>
                        )}
                      </button>
                    </div>

                    {userData.stats ? (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {[
                          { label: 'Score', value: userData.stats.contributionScore, accent: 'text-white' },
                          { label: 'Merged PRs', value: userData.stats.mergedPRs },
                          { label: 'Total PRs', value: userData.stats.totalPRs },
                          { label: 'Issues', value: userData.stats.totalIssues },
                        ].map((s) => (
                          <div
                            key={s.label}
                            className="rounded-lg bg-[#262626] p-3 text-center"
                          >
                            <div className={cn('text-xl font-bold tabular-nums', s.accent || 'text-white')}>
                              {s.value.toLocaleString()}
                            </div>
                            <div className="text-[11px] text-neutral-500 mt-0.5">{s.label}</div>
                          </div>
                        ))}
                      </div>
                    ) : null}

                    <button
                      type="button"
                      onClick={handleSync}
                      disabled={syncing}
                      className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-white text-neutral-900 text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-50"
                    >
                      {syncing ? (
                        <><Loader2 className="w-4 h-4 animate-spin" />Syncing…</>
                      ) : (
                        <><RefreshCw className="w-4 h-4" />Sync GitHub data</>
                      )}
                    </button>
                    <p className="text-xs text-neutral-500 text-center">
                      Syncs automatically every hour. Use the button for a manual refresh.
                    </p>
                  </>
                ) : (
                  <>
                    <div className="rounded-lg bg-[#262626] p-4">
                      <p className="text-sm font-medium text-white mb-2">
                        Connect your GitHub account to shine on the leaderboard
                      </p>
                      <ul className="text-xs text-neutral-400 space-y-1.5 list-disc list-inside">
                        <li>Show up on the contributors leaderboard</li>
                        <li>Build your open source profile</li>
                        <li>Get recognition for your contributions</li>
                      </ul>
                    </div>
                    <button
                      type="button"
                      disabled={connectingGithub}
                      onClick={() => {
                        setConnectingGithub(true);
                        window.location.assign('/api/user/github/connect');
                      }}
                      className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-neutral-700 bg-neutral-900 hover:bg-neutral-800 text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {connectingGithub ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin" />
                          Connecting…
                        </>
                      ) : (
                        <>
                          <Github className="w-5 h-5" />
                          Verify GitHub account
                        </>
                      )}
                    </button>
                    <p className="text-[11px] text-neutral-500 text-center">
                      Opens GitHub to prove you own the account. Your Google login stays as-is.
                    </p>
                  </>
                )}
              </div>
            )}

            </>
          )}
        </div>
      </div>

      {/* Crop Modal for Avatar and Banner */}
      {cropModalOpen && cropSrc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className={cn(ossCardVariants.panel, 'max-w-2xl w-full p-5 sm:p-6 gap-4')}>
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base font-semibold">
                Crop {cropType === 'avatar' ? 'Avatar (1:1)' : 'Banner (~5.94:1)'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setCropModalOpen(false);
                  setCropSrc('');
                  setCropType(null);
                  setCrop(undefined);
                  setCompletedCrop(undefined);
                  if (cropType === 'avatar' && avatarInputRef.current) avatarInputRef.current.value = '';
                  if (cropType === 'banner' && bannerInputRef.current) bannerInputRef.current.value = '';
                }}
                className="text-neutral-500 hover:text-white text-lg leading-none px-1"
              >
                ✕
              </button>
            </div>

            <div>
              <ReactCrop
                crop={crop}
                onChange={(_, percentCrop) => setCrop(percentCrop)}
                onComplete={(c) => setCompletedCrop(c)}
                aspect={cropType === 'avatar' ? 1 : 422 / 71}
                circularCrop={cropType === 'avatar'}
                className="max-h-[60vh]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  ref={imgRef}
                  alt="Crop preview"
                  src={cropSrc}
                  onLoad={onImageLoad}
                  className="max-w-full"
                />
              </ReactCrop>
            </div>

            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => {
                  setCropModalOpen(false);
                  setCropSrc('');
                  setCropType(null);
                  setCrop(undefined);
                  setCompletedCrop(undefined);
                  if (cropType === 'avatar' && avatarInputRef.current) avatarInputRef.current.value = '';
                  if (cropType === 'banner' && bannerInputRef.current) bannerInputRef.current.value = '';
                }}
                className="px-4 py-2 rounded-lg border border-neutral-700 text-sm hover:bg-neutral-900"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCropComplete}
                disabled={!completedCrop}
                className="px-4 py-2 rounded-lg bg-white text-neutral-900 text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                Crop & Upload
              </button>
            </div>

            <p className="text-[11px] text-neutral-500 text-center">
              Avatar is square (1:1). Banner uses desktop aspect ~5.94:1.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function SessionSection() {
  const [sessions, setSessions] = useState<{
    id: string;
    createdAt: string;
    ipAddress: string | null;
    deviceLabel: string | null;
    location: string | null;
    lastActiveAt: string | null;
  }[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [revokingIds, setRevokingIds] = useState<Set<string>>(new Set());
  const [revokingAll, setRevokingAll] = useState(false);

  const [fetchError, setFetchError] = useState(false);

  const fetchSessions = useCallback(async () => {
    setLoading(true);
    setFetchError(false);
    try {
      const res = await fetch('/api/account/sessions');
      if (!res.ok) { setFetchError(true); return; }
      const data = await res.json();
      setSessions(data.sessions ?? []);
      setCurrentSessionId(data.current ?? null);
    } catch {
      setFetchError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  const handleRevoke = useCallback(async (sessionId: string) => {
    setRevokingIds((prev) => new Set(prev).add(sessionId));
    try {
      const res = await fetch('/api/account/sessions', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId }),
      });
      if (!res.ok) throw new Error();
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      toast.success('Session revoked');
    } catch {
      toast.error('Failed to revoke session');
    } finally {
      setRevokingIds((prev) => {
        const next = new Set(prev);
        next.delete(sessionId);
        return next;
      });
    }
  }, []);

  const handleRevokeAllOther = useCallback(async () => {
    setRevokingAll(true);
    try {
      const res = await fetch('/api/account/sessions', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ allOther: true }),
      });
      if (!res.ok) throw new Error();
      setSessions((prev) => prev.filter((s) => s.id === currentSessionId));
      toast.success('All other sessions revoked');
    } catch {
      toast.error('Failed to revoke sessions');
    } finally {
      setRevokingAll(false);
    }
  }, [currentSessionId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-6">
        <Loader2 className="w-5 h-5 animate-spin text-neutral-400" />
      </div>
    );
  }
  if (fetchError) {
    return (
      <div className="rounded-lg border border-red-500/20 bg-red-500/5 p-3">
        <p className="text-xs text-red-400">Could not load session data</p>
      </div>
    );
  }
  if (sessions.length === 0) return null;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium text-white">Active Sessions</h4>
        {sessions.length > 1 && (
          <button
            type="button"
            disabled={revokingAll}
            onClick={handleRevokeAllOther}
            className="text-xs text-neutral-500 hover:text-red-400 transition-colors disabled:opacity-50"
          >
            {revokingAll ? 'Revoking...' : 'Revoke all other'}
          </button>
        )}
      </div>
      <div className="space-y-2">
          {sessions.map((s) => {
          const isCurrent = s.id === currentSessionId;
          const isRevoking = revokingIds.has(s.id);
          const parts = (s.deviceLabel ?? '').split(' - ');
          const browserName = parts[0] || 'Unknown';
          const os = parts[1] || '';
          const BrowserIcon = getBrowserIcon(browserName);
          return (
            <div
              key={s.id}
              className="flex items-center gap-3 rounded-lg bg-[#262626] p-3"
            >
              <div className="w-10 h-10 rounded-full border border-neutral-700/60 flex items-center justify-center shrink-0 bg-transparent text-neutral-400 overflow-hidden">
                {BrowserIcon ? (
                  <BrowserIcon className="w-5 h-5" />
                ) : (
                  <Monitor className="w-5 h-5" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-white truncate">
                    {browserName}
                    {os && <span className="text-neutral-500 font-normal"> ({os})</span>}
                  </span>
                </div>
                <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-0.5">
                  <span className="text-[11px] text-neutral-500">Created {new Date(s.createdAt).toLocaleDateString()}</span>
                  {s.lastActiveAt && (
                    <span className="text-[11px] text-neutral-500">Last active {new Date(s.lastActiveAt).toLocaleDateString()}</span>
                  )}
                  {s.location && (
                    <span className="text-[11px] text-neutral-500">{s.location}</span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {isCurrent && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full border border-white/15 bg-white/[0.06] text-neutral-300 font-medium">
                    Active
                  </span>
                )}
                {!isCurrent && (
                  <button
                    type="button"
                    disabled={isRevoking}
                    onClick={() => handleRevoke(s.id)}
                    className="text-xs text-neutral-500 hover:text-red-400 transition-colors disabled:opacity-50 px-2 py-1 rounded-md hover:bg-red-500/10"
                  >
                    {isRevoking ? 'Revoking...' : 'Log out'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={
      <div className="relative w-full min-h-full p-4 sm:p-6 lg:p-8 z-10 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-neutral-300" />
          <p className="text-white/60">Loading settings...</p>
        </div>
      </div>
    }>
      <SettingsContent />
    </Suspense>
  );
}
