/** Shared language badge colors (Top OSS home + repo detail). */
export const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: "bg-blue-500/10 text-blue-400 border-blue-400/20",
  JavaScript: "bg-yellow-500/10 text-yellow-400 border-yellow-400/20",
  Python: "bg-emerald-500/10 text-emerald-400 border-emerald-400/20",
  Go: "bg-cyan-500/10 text-cyan-400 border-cyan-400/20",
  Rust: "bg-orange-500/10 text-orange-400 border-orange-400/20",
  Java: "bg-red-500/10 text-red-400 border-red-400/20",
  "C++": "bg-purple-500/10 text-purple-400 border-purple-400/20",
  "C#": "bg-indigo-500/10 text-indigo-400 border-indigo-400/20",
  PHP: "bg-violet-500/10 text-violet-400 border-violet-400/20",
  Ruby: "bg-pink-500/10 text-pink-400 border-pink-400/20",
  Swift: "bg-rose-500/10 text-rose-400 border-rose-400/20",
  Kotlin: "bg-purple-600/10 text-purple-300 border-purple-300/20",
  Dart: "bg-teal-500/10 text-teal-400 border-teal-400/20",
  Shell: "bg-gray-500/10 text-gray-400 border-gray-400/20",
  Scala: "bg-red-600/10 text-red-300 border-red-300/20",
  HTML: "bg-orange-600/10 text-orange-300 border-orange-300/20",
  CSS: "bg-blue-600/10 text-blue-300 border-blue-300/20",
  C: "bg-gray-600/10 text-gray-300 border-gray-300/20",
  "Objective-C": "bg-sky-600/10 text-sky-300 border-sky-300/20",
  R: "bg-blue-700/10 text-blue-300 border-blue-300/20",
  default: "bg-neutral-500/10 text-neutral-400 border-neutral-400/20",
};

export function languageBadgeClass(name: string): string {
  return LANGUAGE_COLORS[name] ?? LANGUAGE_COLORS.default;
}

/** Topic / category chips — hash name into a stable color (home-style variety). */
const TOPIC_PALETTE = [
  "bg-sky-500/10 text-sky-300 border-sky-400/20",
  "bg-emerald-500/10 text-emerald-300 border-emerald-400/20",
  "bg-violet-500/10 text-violet-300 border-violet-400/20",
  "bg-amber-500/10 text-amber-300 border-amber-400/20",
  "bg-rose-500/10 text-rose-300 border-rose-400/20",
  "bg-cyan-500/10 text-cyan-300 border-cyan-400/20",
  "bg-fuchsia-500/10 text-fuchsia-300 border-fuchsia-400/20",
  "bg-lime-500/10 text-lime-300 border-lime-400/20",
  "bg-orange-500/10 text-orange-300 border-orange-400/20",
  "bg-indigo-500/10 text-indigo-300 border-indigo-400/20",
] as const;

export function topicBadgeClass(topic: string): string {
  let h = 0;
  for (let i = 0; i < topic.length; i++) {
    h = (h * 31 + topic.charCodeAt(i)) >>> 0;
  }
  return TOPIC_PALETTE[h % TOPIC_PALETTE.length];
}
