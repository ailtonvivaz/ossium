/**
 * Unit checks for Accept: text/markdown negotiation.
 * Run: pnpm test:markdown-negotiation
 */
import {
  prefersMarkdown,
  isMarkdownNegotiablePath,
  estimateMarkdownTokens,
} from "../lib/markdown-negotiation";
import { renderPageMarkdown } from "../lib/render-page-markdown";

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(msg);
}

assert(prefersMarkdown("text/markdown") === true, "plain text/markdown");
assert(prefersMarkdown("text/markdown;q=1") === true, "markdown q=1");
assert(
  prefersMarkdown(
    "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  ) === false,
  "browser Accept must not prefer markdown",
);
assert(
  prefersMarkdown("text/markdown, text/html;q=0.9") === true,
  "agent prefers markdown over html;q=0.9",
);
assert(
  prefersMarkdown("text/html, text/markdown;q=0.5") === false,
  "html preferred when higher q",
);
assert(prefersMarkdown(null) === false, "null accept");
assert(prefersMarkdown("") === false, "empty accept");

assert(isMarkdownNegotiablePath("/") === true, "home negotiable");
assert(isMarkdownNegotiablePath("/about") === true, "about negotiable");
assert(isMarkdownNegotiablePath("/api/foo") === false, "api not negotiable");
assert(isMarkdownNegotiablePath("/llms.txt") === false, "llms.txt not rewritten");
assert(isMarkdownNegotiablePath("/.well-known/markdown") === false, "no loop");
assert(isMarkdownNegotiablePath("/blog") === false, "blog not negotiable");
assert(isMarkdownNegotiablePath("/blog/foo") === false, "blog post not negotiable");

const home = renderPageMarkdown("/");
assert(home.includes("ossium"), "homepage markdown mentions ossium");
assert(home.includes("---"), "homepage has frontmatter");

const tokens = estimateMarkdownTokens(home);
assert(tokens > 10, "token estimate positive");

const about = renderPageMarkdown("/about");
assert(about.toLowerCase().includes("ossium"), "about markdown mentions ossium");

console.log("markdown-negotiation: all assertions passed");
console.log("  sample x-markdown-tokens for /:", tokens);
