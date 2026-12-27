"use client";

import { ExternalLink, HandHelping, User } from "lucide-react";
import Image from "next/image";
import resourcesData from "@/data/resources.json";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ossCardBanner, ossCardBannerSkeleton } from "@/lib/theme/card-styles";

interface Resource {
  banner: string;
  title: string;
  desc: string;
  link: string;
  providedBy: string;
}

const extractUsername = (url: string): string => {
  try {
    // Extract username from GitHub, Twitter, or other social URLs
    const urlObj = new URL(url);
    const pathParts = urlObj.pathname.split("/").filter(Boolean);
    return pathParts[0] || "Unknown";
  } catch {
    // If not a valid URL, treat as username
    return url.replace("@", "");
  }
};

const ITEMS_PER_PAGE = 12;

export default function ResourcesClient() {
  const [isLoading, setIsLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [displayCount, setDisplayCount] = useState(ITEMS_PER_PAGE);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const allResources = resourcesData as Resource[];

  // Simulate initial loading
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 500);
    return () => clearTimeout(timer);
  }, []);

  // Efficient filter with useMemo - filters ALL resources for search
  const filteredResources = useMemo(() => {
    if (!query.trim()) return allResources;
    const q = query.toLowerCase().trim();
    return allResources.filter((r) => {
      const username = extractUsername(r.providedBy).toLowerCase();
      return (
        r.title.toLowerCase().includes(q) ||
        r.desc.toLowerCase().includes(q) ||
        username.includes(q)
      );
    });
  }, [query, allResources]);

  // Display only a subset for progressive loading
  const displayedResources = useMemo(() => {
    return filteredResources.slice(0, displayCount);
  }, [filteredResources, displayCount]);

  const hasMore = displayedResources.length < filteredResources.length;

  const loadMore = useCallback(() => {
    if (hasMore && !isLoading) {
      setDisplayCount((prev) => prev + ITEMS_PER_PAGE);
    }
  }, [hasMore, isLoading]);

  // Intersection Observer for infinite scroll
  useEffect(() => {
    if (observerRef.current) observerRef.current.disconnect();

    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !isLoading) {
          loadMore();
        }
      },
      { threshold: 0.1 },
    );

    if (loadMoreRef.current) {
      observerRef.current.observe(loadMoreRef.current);
    }

    return () => {
      if (observerRef.current) observerRef.current.disconnect();
    };
  }, [hasMore, isLoading, loadMore]);

  // Reset display count when query changes
  useEffect(() => {
    setDisplayCount(ITEMS_PER_PAGE);
  }, [query]);

  return (
    <div className="relative w-full min-h-full bg-[#0E0F10] p-4 sm:p-6 lg:p-8 z-10 overflow-x-hidden">
      <div className="flex flex-col gap-5 w-full z-10 mb-8">
        <div className="flex flex-col gap-5 w-full">
          <div className="flex items-center gap-3 text-2xl sm:text-3xl md:text-4xl lg:text-4xl font-medium leading-[100%]">
            <HandHelping className="w-8 h-8 text-yellow-400" />
            <span>Resources</span>
          </div>
          <div className="relative w-full max-w-88">
            <svg
              className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 font-medium text-neutral-500 pointer-events-none"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z"
              />
            </svg>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search resources, topics, or contributors..."
              aria-label="Search resources"
              className="pl-8 pr-2 py-1 w-full text-sm text-neutral-500 tracking-tight border-2 bg-transparent focus:outline-none focus:ring-1 focus:ring-blue-500 focus:ring-offset-0 transition"
              style={{
                borderImage:
                  "conic-gradient(#d4d4d4 0deg, #171717 90deg, #d4d4d4 180deg, #171717 270deg, #d4d4d4 360deg) 1",
              }}
            />
          </div>
        </div>

        {!isLoading && filteredResources.length > 0 && (
          <div className="text-sm text-neutral-400">
            Found {filteredResources.length}{" "}
            {filteredResources.length === 1 ? "resource" : "resources"}
            {displayedResources.length < filteredResources.length && (
              <span className="text-neutral-500">
                {" "}
                • Showing {displayedResources.length}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Resources Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className={ossCardBannerSkeleton}
            >
              {/* Banner skeleton */}
              <div className="h-40 w-full bg-neutral-800/50" />

              {/* Content skeleton */}
              <div className="flex-1 flex flex-col gap-3 p-4 md:p-5">
                {/* Title skeleton */}
                <div className="h-5 bg-neutral-800/50 rounded w-3/4" />

                {/* Description skeleton */}
                <div className="space-y-2 flex-1">
                  <div className="h-3 bg-neutral-800/50 rounded w-full" />
                  <div className="h-3 bg-neutral-800/50 rounded w-5/6" />
                </div>

                {/* Footer skeleton */}
                <div className="flex justify-between gap-2 pt-3 border-t border-neutral-800/50">
                  <div className="h-8 bg-neutral-800/50 rounded w-24" />
                  <div className="h-8 bg-neutral-800/50 rounded w-28" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : displayedResources.length > 0 ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {displayedResources.map((resource, index) => (
              <div
                key={index}
                className={ossCardBanner}
              >
                {/* Banner Image */}
                {resource.banner && (
                  <div className="relative h-40 w-full bg-neutral-900 shrink-0">
                    <Image
                      src={resource.banner}
                      alt={resource.title}
                      fill
                      className="object-fit group-hover:scale-105 transition-transform duration-300"
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    />
                  </div>
                )}

                <div className="flex-1 flex flex-col gap-3 p-4 md:p-5">
                  <h3 className="font-medium text-white text-sm md:text-base line-clamp-2 group-hover:text-gray-300 transition">
                    {resource.title}
                  </h3>

                  <p className="text-xs md:text-sm text-neutral-400 line-clamp-3 flex-1">
                    {resource.desc}
                  </p>

                  <div className="flex justify-between gap-2 pt-3 border-t border-neutral-800/50 mt-auto">
                    {/* Provided By Button */}
                    <Link
                      href={resource.providedBy}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 px-3 py-2 rounded bg-neutral-800/50 hover:bg-neutral-700/50 border border-neutral-700/30 hover:border-neutral-600/50 transition-all text-xs text-neutral-300 hover:text-white"
                    >
                      <User className="w-3.5 h-3.5" />
                      <span className="truncate max-w-[80px]">
                        @{extractUsername(resource.providedBy)}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>

                    {/* Visit Resource Button */}
                    {resource.link && (
                      <Link
                        href={resource.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center gap-2 px-3 py-2 rounded bg-yellow-400/10 hover:bg-yellow-400/20 border border-yellow-400/30 hover:border-yellow-400/50 transition-all text-xs font-medium text-yellow-400 hover:text-yellow-300 overflow-hidden"
                      >
                        <span className="truncate max-w-max">
                          Visit Resource
                        </span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Load More Trigger */}
          {hasMore && (
            <div ref={loadMoreRef} className="py-8 text-center">
              <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-yellow-400 border-r-transparent"></div>
              <p className="mt-2 text-sm text-neutral-400">
                Loading more resources...
              </p>
            </div>
          )}
        </>
      ) : (
        <div className="border border-neutral-800/50 p-8 md:p-12 bg-[#181819] backdrop-blur-sm rounded-lg text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-neutral-800/50 mb-4">
            <ExternalLink className="w-8 h-8 text-neutral-600" />
          </div>
          <h3 className="text-lg font-medium text-neutral-300 mb-2">
            {query ? "No Resources Found" : "No Resources Yet"}
          </h3>
          <p className="text-sm text-neutral-500">
            {query
              ? "Try adjusting your search query"
              : "Check back soon for curated learning resources"}
          </p>
        </div>
      )}
    </div>
  );
}
