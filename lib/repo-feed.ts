export type RepoFeedSlot = { globalIndex: number };
export type RepoFeedItem<T> = { repo: T; key: string };

export function planFeedPage(page: number, pageSize: number, totalRepos = Number.POSITIVE_INFINITY) {
  const start = (Math.max(1, page) - 1) * pageSize;
  const repoOffset = Math.min(start, Math.max(0, totalRepos));
  const repoCount = Math.max(0, Math.min(pageSize, totalRepos - repoOffset));
  return {
    repoOffset, repoCount,
    slots: Array.from({ length: repoCount }, (_, i) => ({ globalIndex: repoOffset + i })),
  };
}

export function buildFeedFromSlots<T extends { repoLink?: string }>(slots: RepoFeedSlot[], repos: T[], repoOffset: number): RepoFeedItem<T>[] {
  return slots.flatMap(slot => {
    const repo = repos[slot.globalIndex - repoOffset];
    return repo ? [{ repo, key: repo.repoLink || `repo-${slot.globalIndex}` }] : [];
  });
}
