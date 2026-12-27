import guideData from "@/lib/data/curated-guide-2026.json";

export type CuratedRepo = {
  name: string;
  owner: string;
  repo: string;
  fullName: string;
  url: string;
  description: string;
  logo: string;
};

export type CuratedSubcategory = {
  id: string;
  title: string;
  emoji: string;
  repos: CuratedRepo[];
};

export type CuratedCategory = {
  id: string;
  title: string;
  emoji: string;
  description: string | null;
  subs: CuratedSubcategory[];
  repos: CuratedRepo[];
};

export type CuratedGuide = {
  title: string;
  subtitle: string;
  description: string;
  year: number;
  source: string;
  totalRepos: number;
  categories: CuratedCategory[];
};

export const curatedGuide = guideData as CuratedGuide;

export function countCategoryRepos(cat: CuratedCategory): number {
  return (
    cat.repos.length + cat.subs.reduce((n, s) => n + s.repos.length, 0)
  );
}

export function flattenCategoryRepos(cat: CuratedCategory): CuratedRepo[] {
  return [...cat.repos, ...cat.subs.flatMap((s) => s.repos)];
}
