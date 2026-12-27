"use client";

import { useCallback, useState } from "react";

export type PageSlice<T> = {
  items: T[];
  page?: number;
  per_page?: number;
  total_count?: number | null;
  has_more?: boolean;
};

type Options<T, K extends string | number> = {
  /** Base URL that accepts ?resource=&page=&per_page= */
  baseUrl: string;
  resource: string;
  perPage?: number;
  getKey: (item: T) => K;
  initial?: PageSlice<T> | null;
};

/**
 * Generic "load more" list for oss-repo style paginated endpoints.
 * Collapses the triple issues/prs/contributors state machines into one hook.
 */
export function usePaginatedResource<T, K extends string | number = string>({
  baseUrl,
  resource,
  perPage = 10,
  getKey,
  initial,
}: Options<T, K>) {
  const [items, setItems] = useState<T[]>(() => initial?.items ?? []);
  const [page, setPage] = useState(() => initial?.page ?? 1);
  const [hasMore, setHasMore] = useState(() => Boolean(initial?.has_more));
  const [total, setTotal] = useState(
    () =>
      (typeof initial?.total_count === "number" ? initial.total_count : null) as
        | number
        | null,
  );
  const [loadingMore, setLoadingMore] = useState(false);

  const reset = useCallback((slice: PageSlice<T> | null | undefined) => {
    setItems(slice?.items ?? []);
    setPage(slice?.page ?? 1);
    setHasMore(Boolean(slice?.has_more));
    setTotal(
      typeof slice?.total_count === "number" ? slice.total_count : null,
    );
  }, []);

  const loadMore = useCallback(async (): Promise<{ error?: string }> => {
    if (loadingMore || !hasMore) return {};
    setLoadingMore(true);
    const next = page + 1;
    try {
      const res = await fetch(
        `${baseUrl}?resource=${encodeURIComponent(resource)}&page=${next}&per_page=${perPage}`,
      );
      const json = await res.json();
      if (!res.ok) {
        return { error: json.error || `Failed to load more ${resource}` };
      }
      const batch = (json.items || []) as T[];
      setItems((prev) => {
        const seen = new Set(prev.map(getKey));
        return [...prev, ...batch.filter((i) => !seen.has(getKey(i)))];
      });
      setPage(next);
      setHasMore(Boolean(json.has_more));
      if (typeof json.total_count === "number") setTotal(json.total_count);
      return {};
    } catch {
      return { error: `Failed to load more ${resource}` };
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, hasMore, page, baseUrl, resource, perPage, getKey]);

  return {
    items,
    page,
    hasMore,
    total,
    loadingMore,
    loadMore,
    reset,
    setItems,
  };
}
