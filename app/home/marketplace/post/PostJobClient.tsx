"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Briefcase, CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useCachedSession } from "@/lib/use-cached-session";
import { cn } from "@/lib/utils";
import { ossCardVariants } from "@/lib/theme/oss-card-variants";
import {
  ctaPrimaryClass,
  ctaSecondaryClass,
  ctaStyle,
} from "@/lib/theme/cta-buttons";

type Claim = { id: string; repoFullName: string };

const TYPES = [
  "full-time",
  "part-time",
  "contract",
  "internship",
  "freelance",
  "volunteer",
] as const;

const inputClass =
  "w-full rounded-lg border border-neutral-800 bg-transparent px-3 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:outline-none focus:ring-1 focus:ring-neutral-600";

export default function PostJobClient() {
  const { data: session, isPending } = useCachedSession();
  const isLoggedIn = Boolean((session as { user?: unknown } | null)?.user);

  const [claims, setClaims] = useState<Claim[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const [claimedProjectId, setClaimedProjectId] = useState("");
  const [title, setTitle] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [employmentType, setEmploymentType] =
    useState<(typeof TYPES)[number]>("full-time");
  const [location, setLocation] = useState("");
  const [isRemote, setIsRemote] = useState(true);
  const [salaryMin, setSalaryMin] = useState("");
  const [salaryMax, setSalaryMax] = useState("");
  const [description, setDescription] = useState("");
  const [skills, setSkills] = useState("");
  const [applyUrl, setApplyUrl] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [contactUrl, setContactUrl] = useState("");

  useEffect(() => {
    if (!isLoggedIn) {
      setLoading(false);
      return;
    }
    (async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/claims?mine=1");
        const data = await res.json();
        const list = (Array.isArray(data.claims) ? data.claims : []).map(
          (c: { id: string; repoFullName: string }) => ({
            id: c.id,
            repoFullName: c.repoFullName,
          })
        );
        setClaims(list);
        if (list[0]) setClaimedProjectId(list[0].id);
      } finally {
        setLoading(false);
      }
    })();
  }, [isLoggedIn]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyUrl.trim() && !contactEmail.trim() && !contactUrl.trim()) {
      toast.error("Add an apply link, email, or contact URL");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/marketplace", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          claimedProjectId,
          title,
          companyName,
          employmentType,
          location,
          isRemote,
          salaryMin: salaryMin ? Number(salaryMin) : null,
          salaryMax: salaryMax ? Number(salaryMax) : null,
          salaryCurrency: "USD",
          description,
          skills,
          applyUrl,
          contactEmail,
          contactUrl,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "Could not publish");
        return;
      }
      setSubmitted(true);
    } catch {
      toast.error("Could not publish");
    } finally {
      setSubmitting(false);
    }
  };

  if (isPending || loading) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <div className={cn(ossCardVariants.skeleton, "min-h-[240px]")} />
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <div className="p-6 max-w-md mx-auto">
        <div className={cn(ossCardVariants.panel, "p-6 text-center gap-3")}>
          <p className="text-sm text-neutral-300">Sign in to post a listing.</p>
          <Link href="/auth" className="text-sm text-yellow-400 hover:underline">
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  if (claims.length === 0) {
    return (
      <div className="p-6 max-w-lg mx-auto">
        <div className={cn(ossCardVariants.panel, "p-6 text-center gap-3")}>
          <Briefcase className="mx-auto size-8 text-emerald-400" />
          <h1 className="text-lg font-semibold text-white">Claim a project first</h1>
          <p className="text-sm text-neutral-400">
            Claim a project first, then you can post a job.
          </p>
          <Link
            href="/home/claim"
            className={cn(ctaPrimaryClass, "mt-2")}
            style={ctaStyle}
          >
            Claim project
          </Link>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="p-4 sm:p-6 lg:p-8 max-w-2xl mx-auto">
        <div className={cn(ossCardVariants.panel, "p-8 sm:p-10 text-center gap-4")}>
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-[#006239]/20 border border-[#3ecf8e4d]">
            <CheckCircle2 className="size-7 text-[#3ecf8e]" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-white">Published</h1>
            <p className="text-sm text-neutral-400 mt-2 max-w-sm mx-auto leading-relaxed">
              Your listing is live. People can apply with the links you set.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2 sm:gap-3 mt-2">
            <Link
              href="/home/marketplace"
              className={ctaPrimaryClass}
              style={ctaStyle}
            >
              View marketplace
            </Link>
            <Link
              href="/home/marketplace/manage"
              className={ctaSecondaryClass}
              style={ctaStyle}
            >
              Manage posts
            </Link>
          </div>
          <button
            type="button"
            onClick={() => {
              setSubmitted(false);
              setTitle("");
              setCompanyName("");
              setDescription("");
              setSkills("");
              setLocation("");
              setSalaryMin("");
              setSalaryMax("");
              setApplyUrl("");
              setContactEmail("");
              setContactUrl("");
              setEmploymentType("full-time");
              setIsRemote(true);
            }}
            className="text-xs text-neutral-500 hover:text-neutral-300 underline underline-offset-2 cursor-pointer mt-1"
          >
            Post another
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-2xl mx-auto">
      <h1 className="text-2xl font-semibold text-white mb-1">Post a job</h1>
      <p className="text-sm text-neutral-500 mb-5">
        Fields match what shows on the marketplace card.
      </p>

      <form
        onSubmit={submit}
        className={cn(ossCardVariants.panel, "p-4 sm:p-5 gap-4")}
      >
        <div>
          <label className="text-xs text-neutral-500 mb-1.5 block">
            Project *
          </label>
          <select
            value={claimedProjectId}
            onChange={(e) => setClaimedProjectId(e.target.value)}
            className={inputClass}
            required
          >
            {claims.map((c) => (
              <option key={c.id} value={c.id} className="bg-neutral-900">
                {c.repoFullName}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-xs text-neutral-500 mb-1.5 block">
            Company *
          </label>
          <input
            className={inputClass}
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            required
            placeholder="Company or org name"
          />
        </div>

        <div>
          <label className="text-xs text-neutral-500 mb-1.5 block">Role *</label>
          <input
            className={inputClass}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            placeholder="e.g. Open source maintainer, Backend engineer"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-neutral-500 mb-1.5 block">Type *</label>
            <select
              className={inputClass}
              value={employmentType}
              onChange={(e) =>
                setEmploymentType(e.target.value as (typeof TYPES)[number])
              }
            >
              {TYPES.map((t) => (
                <option key={t} value={t} className="bg-neutral-900">
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-neutral-500 mb-1.5 block">
              Location
            </label>
            <input
              className={inputClass}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="City or region"
            />
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-sm text-neutral-300 cursor-pointer">
          <input
            type="checkbox"
            checked={isRemote}
            onChange={(e) => setIsRemote(e.target.checked)}
            className="rounded border-neutral-600 cursor-pointer"
          />
          Remote
        </label>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-neutral-500 mb-1.5 block">
              Pay min (USD)
            </label>
            <input
              type="number"
              className={inputClass}
              value={salaryMin}
              onChange={(e) => setSalaryMin(e.target.value)}
              placeholder="Optional"
              min={0}
            />
          </div>
          <div>
            <label className="text-xs text-neutral-500 mb-1.5 block">
              Pay max (USD)
            </label>
            <input
              type="number"
              className={inputClass}
              value={salaryMax}
              onChange={(e) => setSalaryMax(e.target.value)}
              placeholder="Optional"
              min={0}
            />
          </div>
        </div>

        <div>
          <label className="text-xs text-neutral-500 mb-1.5 block">
            Description *
          </label>
          <textarea
            className={cn(inputClass, "min-h-[120px] resize-y")}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
            placeholder="What the role is, what you need, how to apply…"
          />
        </div>

        <div>
          <label className="text-xs text-neutral-500 mb-1.5 block">
            Skills
          </label>
          <input
            className={inputClass}
            value={skills}
            onChange={(e) => setSkills(e.target.value)}
            placeholder="TypeScript, Rust, React (comma-separated)"
          />
        </div>

        <div className="border-t border-neutral-800 pt-4 space-y-3">
          <p className="text-xs text-neutral-500">
            How to apply (at least one)
          </p>
          <div>
            <label className="text-xs text-neutral-500 mb-1.5 block">
              Apply link
            </label>
            <input
              className={inputClass}
              value={applyUrl}
              onChange={(e) => setApplyUrl(e.target.value)}
              placeholder="https://…"
            />
          </div>
          <div>
            <label className="text-xs text-neutral-500 mb-1.5 block">Email</label>
            <input
              className={inputClass}
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="jobs@example.com"
            />
          </div>
          <div>
            <label className="text-xs text-neutral-500 mb-1.5 block">
              Contact or Discord
            </label>
            <input
              className={inputClass}
              value={contactUrl}
              onChange={(e) => setContactUrl(e.target.value)}
              placeholder="Invite or calendar link"
            />
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse sm:flex-row gap-2 sm:gap-3">
          <Link
            href="/home/marketplace"
            className={cn(ctaSecondaryClass, "flex-1 w-full")}
            style={ctaStyle}
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className={cn(ctaPrimaryClass, "flex-1 w-full")}
            style={ctaStyle}
          >
            {submitting ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Briefcase className="size-4 opacity-90" />
            )}
            {submitting ? "Publishing…" : "Publish"}
          </button>
        </div>
      </form>
    </div>
  );
}
