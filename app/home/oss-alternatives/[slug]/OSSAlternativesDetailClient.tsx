"use client";

import { Github } from "@/components/brand-icons";
import { ArrowUpRight, ArrowLeft, ExternalLink } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import alternatives from "@/data/oss-alternatives.json";

function refUrl(url: string): string {
  try {
    const u = new URL(url);
    u.searchParams.set("utm_source", "ossium.in");
    u.searchParams.set("utm_medium", "referral");
    return u.href;
  } catch {
    return url;
  }
}

interface Alternative {
  name: string;
  description: string;
  githubRepo: string | null;
  websiteUrl: string;
  stars: string | null;
  iconPath: string;
}

interface OSSAlternativesEntry {
  proprietaryName: string;
  proprietaryUrl: string;
  category: string;
  alternatives: Alternative[];
}

const data = alternatives as OSSAlternativesEntry[];

function slugify(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

interface OgData {
  title: string | null;
  description: string | null;
  image: string | null;
  siteName: string | null;
  favicon: string | null;
  author: string | null;
}

function AltIcon({
  src,
  alt,
  fallback,
}: {
  src: string;
  alt: string;
  fallback: string;
}) {
  const [errored, setErrored] = useState(false);
  if (errored || !src) {
    return (
      <div className="relative size-12 sm:size-14 shrink-0 overflow-hidden rounded-lg bg-neutral-800 border border-neutral-700/50 flex items-center justify-center text-sm text-neutral-500 font-semibold">
        {fallback}
      </div>
    );
  }
  return (
    <div className="relative size-12 sm:size-14 shrink-0 overflow-hidden rounded-lg bg-neutral-900 border border-neutral-800/80">
      <Image
        src={src}
        alt={alt}
        fill
        className="object-cover"
        sizes="56px"
        onError={() => setErrored(true)}
      />
    </div>
  );
}

function OgImage({
  url,
  alt,
  iconPath,
  iconName,
}: {
  url: string | null;
  alt: string;
  iconPath: string | null;
  iconName: string;
}) {
  const [errored, setErrored] = useState(false);
  const showOg = url && !errored;

  return (
    <div className="relative w-full aspect-[3/1] overflow-hidden rounded-t-lg bg-[#121314] border-b border-neutral-800/50">
      {showOg ? (
        <Image
          src={url}
          alt={alt}
          fill
          className="object-cover"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          unoptimized
          onError={() => setErrored(true)}
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="absolute inset-px overflow-hidden rounded-t-lg opacity-[0.07] pointer-events-none">
            {iconPath ? (
              <img
                src={iconPath}
                alt=""
                width={240}
                height={240}
                className="absolute -top-10 -right-10 size-60 rotate-12"
                aria-hidden="true"
              />
            ) : null}
          </div>
          <div className="relative z-[2] flex items-center gap-3">
            {iconPath ? (
              <div className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-neutral-900 border border-neutral-800/80">
                <Image
                  src={iconPath}
                  alt={`${iconName} logo`}
                  fill
                  className="object-cover"
                  sizes="40px"
                />
              </div>
            ) : null}
            <span className="text-sm text-neutral-500 font-medium">
              {iconName}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

export default function OSSAlternativesDetailClient({ slug }: { slug: string }) {
  const entry = useMemo(
    () => data.find((d) => slugify(d.proprietaryName) === slug) ?? null,
    [slug]
  );

  const [ogMap, setOgMap] = useState<Record<string, OgData>>({});
  const [propOg, setPropOg] = useState<OgData | null>(null);
  const [propImgErrored, setPropImgErrored] = useState(false);
  const [propFaviconErrored, setPropFaviconErrored] = useState(false);

  // Fetch proprietary app OG data
  useEffect(() => {
    if (!entry?.proprietaryUrl) return;
    const controller = new AbortController();
    (async () => {
      try {
        const res = await fetch(
          `/api/og/external?url=${encodeURIComponent(entry.proprietaryUrl)}`,
          { signal: controller.signal }
        );
        if (!res.ok) return;
        const data = await res.json();
        setPropOg(data as OgData);
      } catch {
        /* ignore aborted or network errors */
      }
    })();
    return () => { controller.abort(); };
  }, [entry?.proprietaryUrl]);

  // Fetch alternatives OG data
  useEffect(() => {
    if (!entry) return;
    const urls = entry.alternatives
      .map((a) => a.websiteUrl)
      .filter(Boolean);
    if (urls.length === 0) return;

    const controller = new AbortController();

    const fetchAll = async () => {
      const results = await Promise.allSettled(
        urls.map(async (url) => {
          try {
            const res = await fetch(
              `/api/og/external?url=${encodeURIComponent(url)}`,
              { signal: controller.signal }
            );
            if (!res.ok) return { url, data: null };
            const data = await res.json();
            return { url, data: data as OgData };
          } catch {
            return { url, data: null };
          }
        })
      );
      const map: Record<string, OgData> = {};
      for (const r of results) {
        if (r.status === "fulfilled" && r.value.data) {
          map[r.value.url] = r.value.data;
        }
      }
      setOgMap(map);
    };

    fetchAll();
    return () => {
      controller.abort();
    };
  }, [entry]);

  if (!entry) {
    return (
      <div className="relative w-full min-h-full bg-[#0E0F10] p-4 sm:p-6 lg:p-8">
        <Link
          href="/home/oss-alternatives"
          className="inline-flex items-center gap-1.5 text-sm text-neutral-400 hover:text-neutral-200 transition mb-6"
        >
          <ArrowLeft size={14} />
          Back to OSS Alternatives
        </Link>
        <div className="text-center py-16 bg-[#181819] border border-neutral-800/50 rounded-lg">
          <p className="text-neutral-400 font-medium text-base mb-2">
            Not found
          </p>
          <p className="text-sm text-neutral-500">
            No entry found for &quot;{slug}&quot;
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full min-h-full bg-[#0E0F10] p-4 sm:p-6 lg:p-8 overflow-x-hidden">
      <div className="flex flex-col gap-6 w-full">
        {/* Back link */}
        <Link
          href="/home/oss-alternatives"
          className="inline-flex items-center gap-1.5 text-sm text-neutral-400 hover:text-neutral-200 transition w-fit"
        >
          <ArrowLeft size={14} />
          Back to OSS Alternatives
        </Link>

        {/* Proprietary app hero */}
        <div className="relative overflow-hidden rounded-lg border border-neutral-800/50 bg-[lab(6.49385%_0_0)]">
          {/* Banner */}
          {propOg?.image && !propImgErrored ? (
            <div className="relative w-full aspect-[3/1] sm:aspect-[4/1] overflow-hidden bg-[#121314]">
              <Image
                src={propOg.image}
                alt={`${entry.proprietaryName} preview`}
                fill
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 900px"
                unoptimized
                onError={() => setPropImgErrored(true)}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[lab(6.49385%_0_0)] via-[lab(6.49385%_0_0)]/40 to-transparent" />
            </div>
          ) : (
            <div className="relative w-full aspect-[3/1] sm:aspect-[4/1] overflow-hidden bg-[#121314]">
              <div className="absolute inset-px overflow-hidden opacity-[0.07] pointer-events-none">
                <img
                  src={`/icons/oss-alt/${slug}.png`}
                  alt=""
                  width={320}
                  height={320}
                  className="absolute -top-12 -right-12 size-80 rotate-12"
                  aria-hidden="true"
                />
              </div>
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="relative z-[2] flex items-center gap-3">
                  <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-neutral-900 border border-neutral-800/80">
                    <img
                      src={`/icons/oss-alt/${slug}.png`}
                      alt={`${entry.proprietaryName} logo`}
                      className="size-full object-cover"
                      onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                    />
                  </div>
                  <span className="text-base text-neutral-500 font-medium">
                    {entry.proprietaryName}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Info */}
          <div className="relative z-[2] p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 mb-3">
            <div className="flex flex-wrap items-center gap-3">
                {propOg?.favicon && !propFaviconErrored ? (
                  <div className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-neutral-900 border border-neutral-800/80">
                    <Image
                      src={propOg.favicon}
                      alt={`${entry.proprietaryName} favicon`}
                      fill
                      className="object-cover"
                      sizes="40px"
                      unoptimized
                      onError={() => setPropFaviconErrored(true)}
                    />
                  </div>
                ) : null}
                <h1
                  className="text-2xl sm:text-3xl md:text-4xl leading-tight"
                  style={{
                    fontFamily: "var(--font-display)",
                    fontWeight: 500,
                    color: "lab(91.068 0 0)",
                  }}
                >
                  {entry.proprietaryName}
                </h1>
              </div>
              <div className="flex items-center gap-2">
                <span className="capitalize font-semibold text-xs px-2.5 py-1 rounded-full bg-[#242424] text-neutral-400 border border-neutral-700/50">
                  {entry.category}
                </span>
              </div>
            </div>

            {propOg?.description && (
              <p
                className="text-sm max-w-2xl mb-3"
                style={{
                  fontFamily: "var(--font-inter), system-ui, sans-serif",
                  fontWeight: 400,
                  color: "lab(72.74 0 0)",
                  lineHeight: "28px",
                }}
              >
                {propOg.description}
              </p>
            )}

            {propOg?.author && (
              <p className="text-xs text-neutral-500 mb-3">
                by {propOg.author}
              </p>
            )}

            <div className="flex items-center gap-3">
              {entry.proprietaryUrl && (
                <a
                  href={refUrl(entry.proprietaryUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center justify-center rounded-full bg-[#242424] px-5 text-[13px] font-medium text-[#E5E5E5] transition-colors duration-200 hover:bg-[#2e2e2e]"
                >
                  Visit
                  <ArrowUpRight size={14} className="ml-1.5" />
                </a>
              )}
              <span
                className="text-sm"
                style={{
                  fontFamily: "var(--font-inter), system-ui, sans-serif",
                  fontWeight: 400,
                  color: "lab(72.74 0 0)",
                }}
              >
                {entry.alternatives.length} open-source alternative
                {entry.alternatives.length === 1 ? "" : "s"} available
              </span>
            </div>
          </div>
        </div>

        {/* Alternatives grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 md:gap-5">
          {entry.alternatives.map((alt) => {
            const og = alt.websiteUrl ? ogMap[alt.websiteUrl] : null;

            return (
              <div
                key={`${alt.name}-${alt.githubRepo ?? slug}`}
                className="group outline outline-1 outline-transparent transition duration-100 ease-out relative flex flex-col w-full border border-neutral-800/50 bg-[lab(6.49385%_0_0)] rounded-lg after:absolute after:inset-0 after:rounded-lg after:border-4 after:border-[#0E0F10] after:pointer-events-none after:z-[1] transform-gpu hover:bg-[#1A1A1A] overflow-hidden"
              >
                <OgImage
                  url={og?.image ?? null}
                  alt={`${alt.name} preview`}
                  iconPath={alt.iconPath}
                  iconName={alt.name}
                />

                <div className="relative z-[2] flex flex-col flex-1 gap-3 p-5">
                  <div className="flex items-start gap-3">
                    <AltIcon
                      src={alt.iconPath}
                      alt={`${alt.name} logo`}
                      fallback={alt.name.slice(0, 2).toUpperCase()}
                    />
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-white text-base sm:text-lg leading-snug">
                        {alt.name}
                      </h3>
                      {alt.githubRepo && (
                        <a
                          href={refUrl(`https://github.com/${alt.githubRepo}`)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] text-neutral-500 hover:text-neutral-300 transition mt-0.5 inline-flex items-center gap-1"
                        >
                          <Github size={10} />
                          {alt.githubRepo}
                        </a>
                      )}
                    </div>
                  </div>

                  <p className="text-sm text-neutral-400 leading-7 line-clamp-3">
                    {alt.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 mt-auto pt-3 border-t border-neutral-800/40">
                    {alt.websiteUrl && (
                      <a
                        href={refUrl(alt.websiteUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 items-center justify-center rounded-full bg-[#242424] px-4 text-[12px] font-medium text-[#E5E5E5] transition-colors duration-200 hover:bg-[#2e2e2e]"
                      >
                        <ExternalLink size={12} className="mr-1.5" />
                        Website
                      </a>
                    )}
                    {alt.githubRepo && (
                      <a
                        href={refUrl(`https://github.com/${alt.githubRepo}`)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 items-center justify-center rounded-full bg-[#242424] px-4 text-[12px] font-medium text-[#E5E5E5] transition-colors duration-200 hover:bg-[#2e2e2e]"
                      >
                        <Github size={12} className="mr-1.5" />
                        GitHub
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
