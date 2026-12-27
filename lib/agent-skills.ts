import bundledSkills from "./generated/skills.json";
import { APP_URL } from "@/lib/constants";

/**
 * Agent Skills Discovery index (v0.2.0).
 * @see https://github.com/cloudflare/agent-skills-discovery-rfc
 * @see https://isitagentready.com/.well-known/agent-skills/agent-skills/SKILL.md
 */

export const AGENT_SKILLS_SCHEMA =
  "https://schemas.agentskills.io/discovery/0.2.0/schema.json";


export type SkillIndexEntry = {
  name: string;
  type: "skill-md" | "archive";
  description: string;
  url: string;
  digest: string;
};

function base(): string {
  return APP_URL.replace(/\/$/, "");
}


function parseDescription(skillMd: string, fallback: string): string {
  // Prefer YAML frontmatter description
  const fm = skillMd.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (fm) {
    const desc = fm[1].match(/^description:\s*(.+)$/m);
    if (desc) {
      let d = desc[1].trim();
      // strip surrounding quotes
      if (
        (d.startsWith('"') && d.endsWith('"')) ||
        (d.startsWith("'") && d.endsWith("'"))
      ) {
        d = d.slice(1, -1);
      }
      if (d.length > 1024) d = d.slice(0, 1021) + "...";
      return d;
    }
  }
  return fallback;
}

function isValidSkillName(name: string): boolean {
  return (
    name.length >= 1 &&
    name.length <= 64 &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)
  );
}

/**
 * Build discovery index by scanning public/.well-known/agent-skills/{name}/SKILL.md
 */
export function buildAgentSkillsIndex(): {
  $schema: string;
  skills: SkillIndexEntry[];
} {
  const skills: SkillIndexEntry[] = [];

  for (const entry of bundledSkills) {
    const name = entry.name;
    if (!isValidSkillName(name)) continue;

    const text = entry.text;
    const digest = entry.digest;
    const description = parseDescription(
      text,
      `Agent skill: ${name}`,
    );
    const url = `/.well-known/agent-skills/${name}/SKILL.md`;

    skills.push({
      name,
      type: "skill-md",
      description,
      url,
      digest,
    });
  }

  // Stable order for digests/caching
  skills.sort((a, b) => a.name.localeCompare(b.name));

  return {
    $schema: AGENT_SKILLS_SCHEMA,
    skills,
  };
}

/** Absolute-URL variant of the index (optional for consumers that prefer it). */
export function buildAgentSkillsIndexAbsolute() {
  const index = buildAgentSkillsIndex();
  const origin = base();
  return {
    ...index,
    skills: index.skills.map((s) => ({
      ...s,
      url: s.url.startsWith("http") ? s.url : `${origin}${s.url}`,
    })),
  };
}

export const AGENT_SKILLS_CACHE =
  "public, max-age=3600, stale-while-revalidate=86400";
