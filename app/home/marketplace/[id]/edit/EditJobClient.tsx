"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Briefcase, Loader2 } from "lucide-react";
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

export default function EditJobClient({ id }: { id: string }) {
  const router = useRouter();
  const { data: session, isPending } = useCachedSession();
  const isLoggedIn = Boolean((session as { user?: unknown } | null)?.user);

  const [claims, setClaims] = useState<Claim[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
  const [status, setStatus] = useState<"active" | "closed">("active");

  useEffect(() => {
    if (!isLoggedIn) {
      setLoading(false);
      return;
    }
    (async () => {
      setLoading(true);
      try {
        const [jobRes, claimsRes] = await Promise.all([
          fetch(`/api/marketplace/${id}`),
          fetch("/api/claims?mine=1"),
        ]);
        const jobData = await jobRes.json();
        if (!jobRes.ok) {
          setError(jobData.error || "Not found");
          return;
        }
        if (!jobData.job?.isOwner) {
          setError("You can only edit your own posts");
          return;
        }
        const j = jobData.job;
        setTitle(j.title || "");
        setDescription(j.description || "");
        setCompanyName(j.companyName || "");
        setEmploymentType(
          (TYPES.includes(j.employmentType)
            ? j.employmentType
            : "full-time") as (typeof TYPES)[number]
        );
        setLocation(j.location || "");
        setIsRemote(Boolean(j.isRemote));
        setSalaryMin(j.salaryMin != null ? String(j.salaryMin) : "");
        setSalaryMax(j.salaryMax != null ? String(j.salaryMax) : "");
        setSkills(Array.isArray(j.skills) ? j.skills.join(", ") : "");
        setContactEmail(j.contactEmail || "");
        setContactUrl(j.contactUrl || "");
        setApplyUrl(j.applyUrl || "");
        setStatus(j.status === "closed" ? "closed" : "active");
        setClaimedProjectId(j.claimedProjectId || "");

        const cData = await claimsRes.json();
        const list = (Array.isArray(cData.claims) ? cData.claims : []).map(
          (c: { id: string; repoFullName: string }) => ({
            id: c.id,
            repoFullName: c.repoFullName,
          })
        );
        setClaims(list);
        if (
          j.claimedProjectId &&
          !list.some((c: Claim) => c.id === j.claimedProjectId)
        ) {
          setClaims((prev) => [
            {
              id: j.claimedProjectId,
              repoFullName: j.repoFullName || "Project",
            },
            ...prev,
          ]);
        }
      } catch {
        setError("Could not load listing");
      } finally {
        setLoading(false);
      }
    })();
  }, [id, isLoggedIn]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyUrl.trim() && !contactEmail.trim() && !contactUrl.trim()) {
      toast.error("Add an apply link, email, or contact URL");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`/api/marketplace/${id}`, {
        method: "PATCH",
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
          status,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "Could not save");
        return;
      }
      toast.success("Saved");
      router.push("/home/marketplace/manage");
    } catch {
      toast.error("Could not save");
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
          <p className="text-sm text-neutral-300">Sign in to edit posts.</p>
          <Link href="/auth" className="text-sm text-yellow-400 hover:underline">
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 max-w-md mx-auto">
        <div className={cn(ossCardVariants.panel, "p-6 text-center gap-3")}>
          <p className="text-sm text-neutral-400">{error}</p>
          <Link
            href="/home/marketplace/manage"
            className="text-sm text-yellow-400 hover:underline"
          >
            Back to manage posts
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-2xl mx-auto">
      <Link
        href="/home/marketplace/manage"
        className="inline-flex items-center gap-1 text-sm text-neutral-500 hover:text-white mb-4"
      >
        <ArrowLeft className="size-4" />
        Back to manage posts
      </Link>
      <h1 className="text-2xl font-semibold text-white mb-1">Edit job</h1>
      <p className="text-sm text-neutral-500 mb-5">
        Same fields as the marketplace card.
      </p>

      <form
        onSubmit={submit}
        className={cn(ossCardVariants.panel, "p-4 sm:p-5 gap-4")}
      >
        <div>
          <label className="text-xs text-neutral-500 mb-1.5 block">Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as "active" | "closed")}
            className={inputClass}
          >
            <option value="active" className="bg-neutral-900">
              Active
            </option>
            <option value="closed" className="bg-neutral-900">
              Closed
            </option>
          </select>
        </div>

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
          />
        </div>

        <div>
          <label className="text-xs text-neutral-500 mb-1.5 block">Role *</label>
          <input
            className={inputClass}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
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
          />
        </div>

        <div>
          <label className="text-xs text-neutral-500 mb-1.5 block">Skills</label>
          <input
            className={inputClass}
            value={skills}
            onChange={(e) => setSkills(e.target.value)}
            placeholder="Comma-separated"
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
            />
          </div>
          <div>
            <label className="text-xs text-neutral-500 mb-1.5 block">Email</label>
            <input
              className={inputClass}
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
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
            />
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse sm:flex-row gap-2 sm:gap-3">
          <Link
            href="/home/marketplace/manage"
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
            {submitting ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}
