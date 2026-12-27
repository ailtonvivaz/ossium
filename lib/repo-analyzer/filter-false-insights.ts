/**
 * Drop AI insights that falsely claim docs/config files are missing
 * when those files are present in the analyzed file tree.
 */

import type { AIInsight, FileNode } from "./types";
import type { GeneratedAutomation } from "./automation-generator";

export interface PresentDocs {
  hasReadme: boolean;
  hasChangelog: boolean;
  hasContributing: boolean;
  hasLicense: boolean;
  hasEnvExample: boolean;
  paths: string[];
}

export function detectPresentDocs(tree: FileNode[] | undefined): PresentDocs {
  const paths: string[] = [];
  const stack = [...(tree || [])];
  while (stack.length) {
    const node = stack.pop()!;
    paths.push(node.path.replace(/\\/g, "/"));
    if (node.children) stack.push(...node.children);
  }

  let hasReadme = false;
  let hasChangelog = false;
  let hasContributing = false;
  let hasLicense = false;
  let hasEnvExample = false;

  for (const path of paths) {
    const base = path.split("/").pop() || path;
    if (/^readme(\.(md|rst|txt|adoc))?$/i.test(base)) hasReadme = true;
    if (/(^|\/)changelog(\.md)?$/i.test(path)) hasChangelog = true;
    if (/(^|\/)contributing(\.md)?$/i.test(path)) hasContributing = true;
    if (/(^|\/)(license|licence|copying|unlicense)(\.|$)/i.test(path))
      hasLicense = true;
    if (
      /(^|\/)\.env\.(example|sample|template|dist)$/i.test(path) ||
      /(^|\/)env\.example$/i.test(path)
    ) {
      hasEnvExample = true;
    }
  }

  return {
    hasReadme,
    hasChangelog,
    hasContributing,
    hasLicense,
    hasEnvExample,
    paths,
  };
}

function claimsMissing(
  text: string,
  patterns: RegExp[],
): boolean {
  return patterns.some((re) => re.test(text));
}

const MISSING_README = [
  /\b(no|missing|absent|lack(?:ing)?|without|absence of)\b.{0,60}\breadme\b/i,
  /\breadme\b.{0,60}\b(missing|absent|not found|does not exist|isn't present|is not present)\b/i,
  /\babsence of (a )?readme\b/i,
];
const MISSING_CHANGELOG = [
  /\b(no|missing|absent|lack(?:ing)?|without|absence of)\b.{0,60}\bchangelog\b/i,
  /\bchangelog\b.{0,60}\b(missing|absent|not found|does not exist)\b/i,
  /\breadme and changelog\b/i,
];
const MISSING_CONTRIBUTING = [
  /\b(no|missing|absent|lack(?:ing)?|without|absence of)\b.{0,60}\bcontributing\b/i,
  /\bcontributing\b.{0,60}\b(missing|absent|not found|does not exist)\b/i,
];
const MISSING_LICENSE = [
  /\b(no|missing|absent|lack(?:ing)?|without|absence of)\b.{0,60}\blicen[cs]e\b/i,
  /\blicen[cs]e\b.{0,60}\b(missing|absent|not found|does not exist)\b/i,
];
const MISSING_ENV = [
  /\b(no|missing|absent|lack(?:ing)?|without|absence of)\b.{0,60}\.env\.example\b/i,
  /\.env\.example\b.{0,60}\b(missing|absent|not found|does not exist)\b/i,
];

/**
 * Remove insights that contradict the real file tree (false "missing README" etc.).
 */
export function filterFalseDocInsights(
  insights: AIInsight[] | undefined,
  tree: FileNode[] | undefined,
): AIInsight[] {
  if (!insights?.length) return [];
  const docs = detectPresentDocs(tree);

  return insights.filter((insight) => {
    const text = `${insight.title || ""} ${insight.description || ""} ${insight.codeReference || ""}`;

    if (docs.hasReadme && claimsMissing(text, MISSING_README)) return false;
    if (docs.hasChangelog && claimsMissing(text, MISSING_CHANGELOG)) return false;
    if (docs.hasContributing && claimsMissing(text, MISSING_CONTRIBUTING))
      return false;
    if (docs.hasLicense && claimsMissing(text, MISSING_LICENSE)) return false;
    if (docs.hasEnvExample && claimsMissing(text, MISSING_ENV)) return false;

    // "Lack of comprehensive documentation" that blames missing README/CHANGELOG
    // when those files actually exist in the tree
    if (
      /lack of (comprehensive )?documentation|incomplete documentation|poor documentation/i.test(
        insight.title || "",
      )
    ) {
      const blamesReadme = /readme/i.test(text);
      const blamesChangelog = /changelog/i.test(text);
      if (
        blamesReadme &&
        docs.hasReadme &&
        (!blamesChangelog || docs.hasChangelog)
      ) {
        return false;
      }
      if (blamesChangelog && docs.hasChangelog && docs.hasReadme) {
        return false;
      }
    }

    return true;
  });
}

/** Drop automations that propose adding files already present. */
export function filterFalseAutomations(
  automations: GeneratedAutomation[] | undefined,
  tree: FileNode[] | undefined,
): GeneratedAutomation[] {
  if (!automations?.length) return [];
  const docs = detectPresentDocs(tree);

  return automations.filter((a) => {
    const t = `${a.title} ${a.description} ${a.body}`.toLowerCase();
    if (docs.hasEnvExample && t.includes(".env.example")) return false;
    if (docs.hasReadme && /add readme|create readme|missing readme/.test(t))
      return false;
    if (docs.hasLicense && /add license|create license|missing license/.test(t))
      return false;
    if (
      docs.hasContributing &&
      /add contributing|create contributing/.test(t)
    )
      return false;
    if (docs.hasChangelog && /add changelog|create changelog/.test(t))
      return false;
    return true;
  });
}
