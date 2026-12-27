/**
 * Curated category taxonomy for Top OSS catalog entries (lib/OSS.json).
 * Used by the home filters UI and /api/oss-overview.
 */

export type OssCategoryId =
  | "ai"
  | "ml"
  | "web"
  | "app"
  | "mobile"
  | "web3"
  | "data"
  | "devops"
  | "security"
  | "observability"
  | "productivity"
  | "design"
  | "media"
  | "ecommerce"
  | "communication"
  | "iot"
  | "science"
  | "gaming"
  | "devtools"
  | "automation"
  | "education";

export type OssCategory = {
  id: OssCategoryId;
  label: string;
  description: string;
};

export const OSS_CATEGORIES: readonly OssCategory[] = [
  { id: "ai", label: "AI", description: "LLM apps, agents, AI platforms" },
  { id: "ml", label: "ML", description: "Machine learning & deep learning" },
  { id: "web", label: "Web", description: "Web frameworks, CMS, frontends" },
  { id: "app", label: "App", description: "Desktop & end-user applications" },
  { id: "mobile", label: "Mobile", description: "Mobile apps & frameworks" },
  { id: "web3", label: "Web3", description: "Blockchain & crypto" },
  { id: "data", label: "Data", description: "Databases, analytics, ETL" },
  { id: "devops", label: "DevOps", description: "CI/CD, containers, infra" },
  { id: "security", label: "Security", description: "Auth, secrets, scanners" },
  {
    id: "observability",
    label: "Observability",
    description: "Monitoring, logs, APM",
  },
  {
    id: "productivity",
    label: "Productivity",
    description: "Docs, notes, project tools",
  },
  { id: "design", label: "Design", description: "UI kits, icons, design tools" },
  { id: "media", label: "Media", description: "Video, audio, images" },
  { id: "ecommerce", label: "E-commerce", description: "Shops & commerce" },
  {
    id: "communication",
    label: "Communication",
    description: "Chat, forums, social",
  },
  { id: "iot", label: "IoT", description: "IoT & home automation" },
  { id: "science", label: "Science", description: "Science, GIS, research" },
  { id: "gaming", label: "Gaming", description: "Games & engines" },
  {
    id: "devtools",
    label: "Dev Tools",
    description: "IDEs, CLIs, packages, libs",
  },
  {
    id: "automation",
    label: "Automation",
    description: "Workflows & automation",
  },
  { id: "education", label: "Education", description: "Learning tools" },
];

export const OSS_CATEGORY_IDS = new Set<string>(
  OSS_CATEGORIES.map((c) => c.id)
);

export function isOssCategoryId(value: string): value is OssCategoryId {
  return OSS_CATEGORY_IDS.has(value);
}

export function parseCategoriesParam(raw: string): OssCategoryId[] {
  if (!raw) return [];
  const seen = new Set<string>();
  const out: OssCategoryId[] = [];
  for (const part of raw.split(",")) {
    const id = part.trim().toLowerCase();
    if (!id || seen.has(id) || !isOssCategoryId(id)) continue;
    seen.add(id);
    out.push(id);
    if (out.length >= 12) break;
  }
  return out;
}

export function categoryLabel(id: string): string {
  return OSS_CATEGORIES.find((c) => c.id === id)?.label ?? id;
}
