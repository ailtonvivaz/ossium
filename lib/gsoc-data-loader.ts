/**
 * Optimized GSoC data loader.
 * - Parses JSON files ONCE per process (module cache) — no brute force re-parse on every request.
 * - Provides O(1) lookups for orgs and details.
 * - Used by list, detail pages, proposal builder, archive, tips.
 * - Revalidate by restarting or (in future) add file watcher.
 */
import bundledYears from './generated/gsoc-years.json';

export interface GSoCOrgSummary {
  id: string; // legacy key (lower name)
  slug: string; // url safe
  name: string;
  description: string;
  website?: string;
  logoUrl?: string;
  technologies: string[];
  participationYears: number[];
  totalProjects: number;
}

export interface GSoCProject {
  title: string;
  short_description?: string;
  description?: string;
  student_name?: string;
  student_github?: string;
  mentor_names?: string[];
  code_url?: string | null;
  project_url?: string;
  proposal_id?: string;
  year?: number;
}

export interface GSoCOrgDetail extends GSoCOrgSummary {
  ideasUrl?: string;
  guideUrl?: string;
  contactEmail?: string;
  githubOrg?: string;
  projectsByYear: Record<number, GSoCProject[]>;
  allProjects: GSoCProject[]; // flattened for convenience, sorted recent
}

interface RawOrg {
  name: string;
  description?: string;
  url?: string;
  website_url?: string;
  image_url?: string;
  logo_url?: string;
  technologies?: string[];
  tech_tags?: string[];
  topics?: string[];
  topic_tags?: string[];
  num_projects?: number;
  ideas_url?: string;
  guide_url?: string;
  contact_email?: string;
  github_org?: string; // if present
  projects?: Record<string, unknown>[];
}

interface YearData {
  year: number;
  organizations: RawOrg[];
}

const YEARS = Array.from({ length: 11 }, (_, i) => 2026 - i);

// Module-level cache — parsed once, reused across requests in same process (very fast)
let cachedYears: YearData[] | null = null;
let cachedOrgs: GSoCOrgSummary[] | null = null;
let cachedOrgMap: Map<string, GSoCOrgDetail> | null = null; // key by slug or lower name
let lastLoadTs = 0;
const CACHE_TTL_MS = 1000 * 60 * 10; // 10 min (tune higher in prod)

function loadYearData(): YearData[] {
  const now = Date.now();
  if (cachedYears && (now - lastLoadTs) < CACHE_TTL_MS) {
    return cachedYears;
  }

  const all: YearData[] = [];
  for (const year of YEARS) {
    const raw = (bundledYears as Record<string, string>)[String(year)];
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.organizations)) {
          all.push({ year, organizations: parsed.organizations });
        }
      } catch (e) {
        console.warn(`[gsoc-loader] Failed to parse ${year}.json`, e);
      }
    }
  }
  cachedYears = all;
  lastLoadTs = now;
  // Invalidate derived caches
  cachedOrgs = null;
  cachedOrgMap = null;
  return all;
}

function makeSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function normalizeOrgName(name: string): string {
  return name
    .trim()
    .replace(/\s+(Community|Project|Organization|Foundation|Group|Team|Initiative)$/i, '')
    .replace(/^The\s+/i, '');
}

function buildCaches() {
  if (cachedOrgs && cachedOrgMap) return;

  const yearData = loadYearData();
  interface InternalOrg {
    id: string;
    slug: string;
    name: string;
    canonicalName: string;
    description: string;
    website?: string;
    logoUrl?: string;
    technologies: string[];
    participationYears: number[];
    totalProjects: number;
    ideasUrl?: string;
    guideUrl?: string;
    contactEmail?: string;
    githubOrg?: string;
    projectsByYear: Record<number, GSoCProject[]>;
    _rawProjects: Record<number, GSoCProject[]>;
  }
  const orgMap = new Map<string, InternalOrg>();
  const nameAliasMap = new Map<string, string>();

  yearData.forEach(({ year, organizations }) => {
    organizations.forEach((raw: RawOrg) => {
      if (!raw.name || typeof raw.name !== 'string') return;
      const canonicalName = normalizeOrgName(raw.name);
      const slug = makeSlug(canonicalName);

      const techs = Array.from(new Set([
        ...(raw.technologies || []),
        ...(raw.tech_tags || []),
        ...(raw.topics || []),
        ...(raw.topic_tags || [])
      ]));

      const website = raw.url || raw.website_url;
      const logoUrl = raw.image_url || raw.logo_url;

      if (!orgMap.has(slug)) {
        // Check if this org was registered under a different name alias
        const aliasKey = canonicalName.toLowerCase();
        const existingSlug = nameAliasMap.get(aliasKey);
        if (existingSlug && orgMap.has(existingSlug)) {
          // Merge into the existing entry
          const ex = orgMap.get(existingSlug)!;
          if (raw.name.length > ex.name.length) ex.name = raw.name;
          if (!ex.participationYears.includes(year)) ex.participationYears.push(year);
          ex.totalProjects += raw.num_projects || 0;
          ex.technologies = Array.from(new Set([...ex.technologies, ...techs]));
          if (!ex.website && website) ex.website = website;
          if (!ex.logoUrl && logoUrl) ex.logoUrl = logoUrl;
          if (!ex.ideasUrl && raw.ideas_url) ex.ideasUrl = raw.ideas_url;
          if (!ex.guideUrl && raw.guide_url) ex.guideUrl = raw.guide_url;
          // Attach projects
          const orgEntry = orgMap.get(existingSlug)!;
          const projs = (raw.projects || []).map((p: Record<string, unknown>) => ({
            title: p.title as string,
            short_description: p.short_description as string | undefined,
            description: p.description as string | undefined,
            student_name: p.student_name as string | undefined,
            student_github: p.student_github as string | undefined,
            mentor_names: p.mentor_names as string[] | undefined,
            code_url: p.code_url as string | null | undefined,
            project_url: p.project_url as string | undefined,
            proposal_id: p.proposal_id as string | undefined,
            year,
          })) as GSoCProject[];
          if (projs.length) {
            orgEntry.projectsByYear[year] = projs;
            orgEntry._rawProjects[year] = projs;
          }
          return;
        }
        orgMap.set(slug, {
          id: slug,
          slug,
          name: raw.name,
          canonicalName,
          description: raw.description || '',
          website,
          logoUrl,
          technologies: techs,
          participationYears: [year],
          totalProjects: raw.num_projects || 0,
          ideasUrl: raw.ideas_url,
          guideUrl: raw.guide_url,
          contactEmail: raw.contact_email,
          githubOrg: raw.github_org,
          projectsByYear: {} as Record<number, GSoCProject[]>,
          _rawProjects: {} as Record<number, GSoCProject[]>,
        });
        nameAliasMap.set(canonicalName.toLowerCase(), slug);
      } else {
        const ex = orgMap.get(slug)!;
        if (raw.name.length > ex.name.length) ex.name = raw.name;
        if (!ex.participationYears.includes(year)) ex.participationYears.push(year);
        ex.totalProjects += raw.num_projects || 0;
        ex.technologies = Array.from(new Set([...ex.technologies, ...techs]));
        if (!ex.website && website) ex.website = website;
        if (!ex.logoUrl && logoUrl) ex.logoUrl = logoUrl;
        if (!ex.ideasUrl && raw.ideas_url) ex.ideasUrl = raw.ideas_url;
        if (!ex.guideUrl && raw.guide_url) ex.guideUrl = raw.guide_url;
      }

      // attach projects for this year (only if present)
      const orgEntry = orgMap.get(slug)!;
      const projs = (raw.projects || []).map((p: Record<string, unknown>) => ({
        title: p.title as string,
        short_description: p.short_description as string | undefined,
        description: p.description as string | undefined,
        student_name: p.student_name as string | undefined,
        student_github: p.student_github as string | undefined,
        mentor_names: p.mentor_names as string[] | undefined,
        code_url: p.code_url as string | null | undefined,
        project_url: p.project_url as string | undefined,
        proposal_id: p.proposal_id as string | undefined,
        year,
      })) as GSoCProject[];
      if (projs.length) {
        orgEntry.projectsByYear[year] = projs;
        orgEntry._rawProjects[year] = projs; // internal
      }
    });
  });

  const summaries: GSoCOrgSummary[] = [];
  const detailMap = new Map<string, GSoCOrgDetail>();

  orgMap.forEach((entry) => {
    const years = [...entry.participationYears].sort((a, b) => b - a);
    const allProjects: GSoCProject[] = [];
    years.forEach(y => {
      const ps = entry.projectsByYear[y] || [];
      allProjects.push(...ps);
    });

    const detail: GSoCOrgDetail = {
      id: entry.id,
      slug: entry.slug,
      name: entry.name,
      description: entry.description,
      website: entry.website,
      logoUrl: entry.logoUrl,
      technologies: entry.technologies,
      participationYears: years,
      totalProjects: entry.totalProjects,
      ideasUrl: entry.ideasUrl,
      guideUrl: entry.guideUrl,
      contactEmail: entry.contactEmail,
      githubOrg: entry.githubOrg,
      projectsByYear: entry.projectsByYear,
      allProjects,
    };

    summaries.push({
      id: detail.id,
      slug: detail.slug,
      name: detail.name,
      description: detail.description,
      website: detail.website,
      logoUrl: detail.logoUrl,
      technologies: detail.technologies,
      participationYears: detail.participationYears,
      totalProjects: detail.totalProjects,
    });

    // index by slug (and a few fallbacks for safety)
    detailMap.set(detail.slug, detail);
    detailMap.set(makeSlug(detail.name), detail);
  });

  cachedOrgs = summaries.sort((a, b) => a.name.localeCompare(b.name));
  cachedOrgMap = detailMap;
}

export function getAggregatedOrgs(): GSoCOrgSummary[] {
  buildCaches();
  return cachedOrgs || [];
}

export function getOrgDetail(slugOrName: string): GSoCOrgDetail | null {
  buildCaches();
  if (!cachedOrgMap) return null;
  const key = slugOrName.toLowerCase().trim();
  return cachedOrgMap.get(key) || null;
}

// For archive / proposal prefill — fast list of past accepted projects
export function getPastProjects(maxTotal = 50, limitPerOrg = 3): Array<{ org: string; slug: string; year: number; project: GSoCProject }> {
  buildCaches();
  const results: Array<{ org: string; slug: string; year: number; project: GSoCProject }> = [];
  if (!cachedOrgMap) return results;

  cachedOrgMap.forEach((detail) => {
    if (!detail.allProjects.length) return;
    const accepted = detail.allProjects.filter(p => p.student_name);
    // take most recent
    const recent = accepted.slice(0, limitPerOrg);
    recent.forEach(p => {
      results.push({
        org: detail.name,
        slug: detail.slug,
        year: p.year || 0,
        project: p,
      });
    });
  });
  // sort by year desc
  const sorted = results.sort((a, b) => b.year - a.year);
  return sorted.slice(0, maxTotal);
}

export function getChecklistForOrg(): string[] {
  // Static base + some org-specific hints (fast, no I/O)
  const base = [
    'Read the org ideas page and guide thoroughly',
    'Link to at least 1-2 prior contributions or relevant PRs',
    'Make timeline realistic with buffers for reviews',
    'Include clear deliverables and success metrics',
    'Mention previous open source / GSoC experience if any',
  ];
  // Could extend with org specific from data, but keep simple & fast
  return base;
}

// Invalidate (for dev / after data update)
export function invalidateGSoCCache() {
  cachedYears = null;
  cachedOrgs = null;
  cachedOrgMap = null;
  lastLoadTs = 0;
}
