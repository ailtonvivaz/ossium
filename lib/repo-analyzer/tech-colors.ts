/**
 * Badge colors matching Home / Trending language chips,
 * extended for common frameworks & tools used in Tech Stack.
 */

/** Same palette as HomeClient / TrendingClient LANGUAGE_COLORS */
const LANGUAGE_COLORS: Record<string, string> = {
  typescript: "bg-blue-500/10 text-blue-400 border-blue-400/20",
  javascript: "bg-yellow-500/10 text-yellow-400 border-yellow-400/20",
  python: "bg-emerald-500/10 text-emerald-400 border-emerald-400/20",
  go: "bg-cyan-500/10 text-cyan-400 border-cyan-400/20",
  golang: "bg-cyan-500/10 text-cyan-400 border-cyan-400/20",
  rust: "bg-orange-500/10 text-orange-400 border-orange-400/20",
  java: "bg-red-500/10 text-red-400 border-red-400/20",
  "c++": "bg-purple-500/10 text-purple-400 border-purple-400/20",
  cpp: "bg-purple-500/10 text-purple-400 border-purple-400/20",
  "c#": "bg-indigo-500/10 text-indigo-400 border-indigo-400/20",
  csharp: "bg-indigo-500/10 text-indigo-400 border-indigo-400/20",
  php: "bg-violet-500/10 text-violet-400 border-violet-400/20",
  ruby: "bg-pink-500/10 text-pink-400 border-pink-400/20",
  swift: "bg-rose-500/10 text-rose-400 border-rose-400/20",
  kotlin: "bg-purple-600/10 text-purple-300 border-purple-300/20",
  dart: "bg-teal-500/10 text-teal-400 border-teal-400/20",
  shell: "bg-gray-500/10 text-gray-400 border-gray-400/20",
  bash: "bg-gray-500/10 text-gray-400 border-gray-400/20",
  scala: "bg-red-600/10 text-red-300 border-red-300/20",
  html: "bg-orange-600/10 text-orange-300 border-orange-300/20",
  css: "bg-blue-600/10 text-blue-300 border-blue-300/20",
  scss: "bg-pink-600/10 text-pink-300 border-pink-300/20",
  sass: "bg-pink-600/10 text-pink-300 border-pink-300/20",
  c: "bg-gray-600/10 text-gray-300 border-gray-300/20",
  "objective-c": "bg-sky-600/10 text-sky-300 border-sky-300/20",
  r: "bg-blue-700/10 text-blue-300 border-blue-300/20",
  sql: "bg-amber-600/10 text-amber-300 border-amber-300/20",
  markdown: "bg-neutral-500/10 text-neutral-400 border-neutral-400/20",
  md: "bg-neutral-500/10 text-neutral-400 border-neutral-400/20",
};

/** Frameworks / tools / platforms (Tech Stack extras) */
const FRAMEWORK_COLORS: Record<string, string> = {
  react: "bg-sky-500/10 text-sky-400 border-sky-400/20",
  "react.js": "bg-sky-500/10 text-sky-400 border-sky-400/20",
  "reactjs": "bg-sky-500/10 text-sky-400 border-sky-400/20",
  next: "bg-neutral-100/10 text-neutral-200 border-neutral-400/25",
  "next.js": "bg-neutral-100/10 text-neutral-200 border-neutral-400/25",
  nextjs: "bg-neutral-100/10 text-neutral-200 border-neutral-400/25",
  vue: "bg-emerald-500/10 text-emerald-400 border-emerald-400/20",
  "vue.js": "bg-emerald-500/10 text-emerald-400 border-emerald-400/20",
  nuxt: "bg-emerald-600/10 text-emerald-300 border-emerald-300/20",
  angular: "bg-red-500/10 text-red-400 border-red-400/20",
  svelte: "bg-orange-500/10 text-orange-400 border-orange-400/20",
  solid: "bg-blue-500/10 text-blue-400 border-blue-400/20",
  node: "bg-green-500/10 text-green-400 border-green-400/20",
  "node.js": "bg-green-500/10 text-green-400 border-green-400/20",
  nodejs: "bg-green-500/10 text-green-400 border-green-400/20",
  express: "bg-neutral-500/10 text-neutral-300 border-neutral-400/20",
  nest: "bg-red-500/10 text-red-300 border-red-300/20",
  "nest.js": "bg-red-500/10 text-red-300 border-red-300/20",
  nestjs: "bg-red-500/10 text-red-300 border-red-300/20",
  django: "bg-green-700/10 text-green-300 border-green-300/20",
  flask: "bg-neutral-400/10 text-neutral-300 border-neutral-400/20",
  fastapi: "bg-teal-500/10 text-teal-400 border-teal-400/20",
  rails: "bg-red-500/10 text-red-400 border-red-400/20",
  spring: "bg-green-600/10 text-green-300 border-green-300/20",
  laravel: "bg-red-600/10 text-red-300 border-red-300/20",
  tailwind: "bg-cyan-500/10 text-cyan-400 border-cyan-400/20",
  "tailwind css": "bg-cyan-500/10 text-cyan-400 border-cyan-400/20",
  tailwindcss: "bg-cyan-500/10 text-cyan-400 border-cyan-400/20",
  prisma: "bg-teal-600/10 text-teal-300 border-teal-300/20",
  drizzle: "bg-lime-500/10 text-lime-300 border-lime-300/20",
  mongodb: "bg-green-500/10 text-green-400 border-green-400/20",
  postgres: "bg-sky-600/10 text-sky-300 border-sky-300/20",
  postgresql: "bg-sky-600/10 text-sky-300 border-sky-300/20",
  mysql: "bg-blue-500/10 text-blue-300 border-blue-300/20",
  redis: "bg-red-500/10 text-red-400 border-red-400/20",
  graphql: "bg-pink-500/10 text-pink-400 border-pink-400/20",
  docker: "bg-blue-500/10 text-blue-400 border-blue-400/20",
  kubernetes: "bg-blue-600/10 text-blue-300 border-blue-300/20",
  aws: "bg-amber-500/10 text-amber-400 border-amber-400/20",
  vercel: "bg-neutral-100/10 text-neutral-200 border-neutral-400/25",
  vite: "bg-violet-500/10 text-violet-400 border-violet-400/20",
  webpack: "bg-sky-500/10 text-sky-300 border-sky-300/20",
  jest: "bg-rose-500/10 text-rose-400 border-rose-400/20",
  vitest: "bg-green-500/10 text-green-400 border-green-400/20",
  playwright: "bg-emerald-500/10 text-emerald-300 border-emerald-300/20",
  cypress: "bg-neutral-100/10 text-neutral-200 border-neutral-400/20",
  zod: "bg-blue-500/10 text-blue-400 border-blue-400/20",
  trpc: "bg-blue-500/10 text-blue-300 border-blue-300/20",
  "better-auth": "bg-emerald-500/10 text-emerald-400 border-emerald-400/20",
  "better auth": "bg-emerald-500/10 text-emerald-400 border-emerald-400/20",
  auth0: "bg-orange-500/10 text-orange-400 border-orange-400/20",
  firebase: "bg-amber-500/10 text-amber-400 border-amber-400/20",
  supabase: "bg-emerald-500/10 text-emerald-400 border-emerald-400/20",
  openai: "bg-teal-500/10 text-teal-300 border-teal-300/20",
  openrouter: "bg-violet-500/10 text-violet-400 border-violet-400/20",
  framer: "bg-pink-500/10 text-pink-400 border-pink-400/20",
  "framer motion": "bg-pink-500/10 text-pink-400 border-pink-400/20",
  three: "bg-neutral-100/10 text-neutral-200 border-neutral-400/20",
  "three.js": "bg-neutral-100/10 text-neutral-200 border-neutral-400/20",
  electron: "bg-sky-500/10 text-sky-300 border-sky-300/20",
  tauri: "bg-amber-600/10 text-amber-300 border-amber-300/20",
  bun: "bg-amber-100/10 text-amber-200 border-amber-200/20",
  deno: "bg-neutral-100/10 text-neutral-200 border-neutral-400/20",
  pnpm: "bg-yellow-500/10 text-yellow-400 border-yellow-400/20",
  npm: "bg-red-500/10 text-red-400 border-red-400/20",
  yarn: "bg-sky-500/10 text-sky-400 border-sky-400/20",
  turbo: "bg-neutral-100/10 text-neutral-200 border-neutral-400/20",
  turborepo: "bg-neutral-100/10 text-neutral-200 border-neutral-400/20",
  github: "bg-neutral-100/10 text-neutral-200 border-neutral-400/20",
  "github actions": "bg-sky-500/10 text-sky-400 border-sky-400/20",
  eslint: "bg-indigo-500/10 text-indigo-300 border-indigo-300/20",
  prettier: "bg-neutral-400/10 text-neutral-300 border-neutral-400/20",
  shadcn: "bg-neutral-100/10 text-neutral-200 border-neutral-400/20",
  "shadcn/ui": "bg-neutral-100/10 text-neutral-200 border-neutral-400/20",
  radix: "bg-neutral-100/10 text-neutral-200 border-neutral-400/20",
  recharts: "bg-sky-500/10 text-sky-400 border-sky-400/20",
  mermaid: "bg-pink-500/10 text-pink-400 border-pink-400/20",
};

const FALLBACK_PALETTE = [
  "bg-blue-500/10 text-blue-400 border-blue-400/20",
  "bg-emerald-500/10 text-emerald-400 border-emerald-400/20",
  "bg-violet-500/10 text-violet-400 border-violet-400/20",
  "bg-amber-500/10 text-amber-400 border-amber-400/20",
  "bg-rose-500/10 text-rose-400 border-rose-400/20",
  "bg-cyan-500/10 text-cyan-400 border-cyan-400/20",
  "bg-pink-500/10 text-pink-400 border-pink-400/20",
  "bg-indigo-500/10 text-indigo-400 border-indigo-400/20",
  "bg-teal-500/10 text-teal-400 border-teal-400/20",
  "bg-orange-500/10 text-orange-400 border-orange-400/20",
  "bg-sky-500/10 text-sky-400 border-sky-400/20",
  "bg-lime-500/10 text-lime-400 border-lime-400/20",
];

const DEFAULT =
  "bg-neutral-500/10 text-neutral-400 border-neutral-400/20";

function normalize(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, " ");
}

function hashPick(s: string): string {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (h * 31 + s.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_PALETTE[h % FALLBACK_PALETTE.length];
}

/**
 * Returns Tailwind classes for a language / tech badge
 * (bg + text + border) — same visual language as Home popularity/language chips.
 */
export function getTechBadgeClass(name: string): string {
  if (!name?.trim()) return DEFAULT;
  const key = normalize(name);

  if (LANGUAGE_COLORS[key]) return LANGUAGE_COLORS[key];
  if (FRAMEWORK_COLORS[key]) return FRAMEWORK_COLORS[key];

  // Partial match (e.g. "React 19" → react)
  for (const [k, v] of Object.entries(FRAMEWORK_COLORS)) {
    if (key.includes(k) || k.includes(key)) return v;
  }
  for (const [k, v] of Object.entries(LANGUAGE_COLORS)) {
    if (key === k || key.startsWith(k + " ") || key.endsWith(" " + k)) return v;
  }

  return hashPick(key);
}

/** Shared chip classes (size/shape) + color for Tech Stack etc. */
export function techBadgeClassName(name: string, size: "sm" | "md" = "md"): string {
  const sizeCls =
    size === "sm"
      ? "text-[10px] px-2 py-0.5"
      : "text-xs px-2.5 py-1";
  return [
    sizeCls,
    "inline-flex items-center whitespace-nowrap font-semibold rounded-md border",
    "transition-all duration-200 hover:scale-105 hover:shadow-sm",
    getTechBadgeClass(name),
  ].join(" ");
}
