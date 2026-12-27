import publicText from "./generated/public-text.json";
import { APP_URL, APP_CONFIG } from "@/lib/constants";

const base = () => APP_URL.replace(/\/$/, "");

function frontmatter(fields: Record<string, string | undefined>): string {
  const lines = Object.entries(fields)
    .filter(([, v]) => v != null && String(v).trim() !== "")
    .map(([k, v]) => {
      const val = String(v);
      // Quote if needed for YAML safety
      if (/[:#{}[\],&*?|>!%@`]/.test(val) || val.includes("\n")) {
        return `${k}: ${JSON.stringify(val)}`;
      }
      return `${k}: ${val}`;
    });
  if (!lines.length) return "";
  return `---\n${lines.join("\n")}\n---\n\n`;
}

function readPublicText(relPath: string): string | null {
  return (publicText as Record<string, string>)[relPath] ?? null;
}

function abs(href: string): string {
  if (href.startsWith("http")) return href;
  return `${base()}${href.startsWith("/") ? href : `/${href}`}`;
}

const BLOG_URL = "https://blog.ossium.in";

type PageSpec = {
  title: string;
  description: string;
  image?: string;
  body: string;
};

const PAGE_SPECS: Record<string, Omit<PageSpec, "body"> & { body?: string; sections?: string[] }> = {
  "/about": {
    title: "About Ossium | Founder, Mission & Contact",
    description:
      "Learn who built Ossium, what the platform does for open source contributors, and how to contact the team.",
    sections: [
      "## What is ossium",
      "ossium is **The True OSS Helper** — a platform for discovering open source projects, browsing GSoC organizations, and contributing with less friction.",
      "",
      "## Mission",
      "Make high-quality open source contribution accessible: fast discovery and free core features without login walls.",
      "",
      "## Founder",
      "Built by **Manish Kumar**. Contact: help@ossium.in · [https://ossium.in/contact](https://ossium.in/contact)",
      "",
      "## Product status",
      "Open-source web product (MIT). Helps people contribute to *other* open source projects.",
      "",
      "## Links",
      `- [Homepage](${base()}/)`,
      `- [Blog](${BLOG_URL}/)`,
      `- [Contact](${base()}/contact)`,
      `- [Privacy](${base()}/privacy)`,
      `- [Terms](${base()}/terms)`,
    ],
  },
  "/contact": {
    title: "Contact ossium",
    description: "Get in touch with the ossium team.",
    sections: [
      "## Contact",
      "Email: **help@ossium.in**",
      "",
      `Or use the form at [${base()}/contact](${base()}/contact).`,
      "",
      "X/Twitter: [@ossium_inc](https://x.com/ossium_inc)",
      "Instagram: [@manixh.dev](https://www.instagram.com/manixh.dev/)",
      "LinkedIn: [Mx Corp](https://www.linkedin.com/company/mxcorpin)",
    ],
  },
  "/privacy": {
    title: "Privacy Policy | ossium",
    description: "How ossium collects, uses, and protects personal data.",
    sections: [
      "## Privacy",
      `Full policy (HTML): [${base()}/privacy](${base()}/privacy)`,
      "",
      "Summary for agents: ossium processes account data, GitHub-linked identifiers when connected, usage analytics (with consent where required), and support messages. See the HTML page for authoritative legal text.",
    ],
  },
  "/terms": {
    title: "Terms of Service | ossium",
    description: "Terms governing use of ossium.in.",
    sections: [
      "## Terms",
      `Full terms (HTML): [${base()}/terms](${base()}/terms)`,
      "",
      "Summary for agents: use of ossium is subject to the published Terms of Service. Prefer the HTML page for legal wording.",
    ],
  },
  "/eligibility": {
    title: "Eligibility checker | ossium",
    description: "Check eligibility-related context for open source programs and contributions.",
    sections: [
      "## Eligibility",
      `Open [${base()}/eligibility](${base()}/eligibility) for the interactive checker.`,
    ],
  },
  "/home": {
    title: "ossium Home — discovery hub",
    description: "Main app hub for trending repos, issues, GSoC, bounties, and programs.",
    sections: [
      "## Home",
      "Primary authenticated and guest-accessible app surface.",
      "",
      "### Destinations",
      `- [Trending](${base()}/home/trending)`,
      `- [Issues](${base()}/home/issues)`,
      `- [Custom Timelines](${base()}/home/timelines)`,
      `- [GSoC](${base()}/home/gsoc)`,
      `- [Bounties](${base()}/home/bounties)`,
      `- [Contributors](${base()}/home/contributors)`,
      `- [OSS programs](${base()}/home/oss-programs)`,
      `- [YC OSS](${base()}/home/yc-oss)`,
      `- [Forum](${base()}/home/forum)`,
      `- [Resources](${base()}/home/resources)`,
    ],
  },
};

function homeSections(): string[] {
  return [
    "## Home app sections",
    `- [Trending repositories](${base()}/home/trending)`,
    `- [Issues](${base()}/home/issues)`,
    `- [Custom Timelines](${base()}/home/timelines)`,
    `- [GSoC](${base()}/home/gsoc)`,
    `- [Bounties](${base()}/home/bounties)`,
    `- [Contributors](${base()}/home/contributors)`,
    `- [OSS programs](${base()}/home/oss-programs)`,
    `- [Marketplace](${base()}/home/marketplace)`,
    `- [YC OSS](${base()}/home/yc-oss)`,
    `- [Forum](${base()}/home/forum)`,
    `- [Resources](${base()}/home/resources)`,
    `- [Settings](${base()}/home/settings)`,
  ];
}

function renderSpecPath(pathname: string): string | null {
  const spec = PAGE_SPECS[pathname];
  if (!spec) return null;

  const body =
    spec.sections?.join("\n") ??
    spec.body ??
    `See the HTML page: ${abs(pathname)}`;

  return (
    frontmatter({
      title: spec.title,
      description: spec.description,
      image: abs(APP_CONFIG.defaultOgImage),
    }) +
    `# ${spec.title}\n\n` +
    body +
    "\n"
  );
}

function renderHomeSubpath(pathname: string): string {
  const title = `ossium ${pathname}`;
  const description = `Markdown view of ${pathname} on ossium.in`;
  return (
    frontmatter({
      title,
      description,
      image: abs(APP_CONFIG.defaultOgImage),
    }) +
    `# ${title}\n\n` +
    `Canonical HTML: [${abs(pathname)}](${abs(pathname)})\n\n` +
    homeSections().join("\n") +
    "\n\n" +
    `For a full product summary see [llms.txt](${base()}/llms.txt).\n`
  );
}

function renderHomepage(): string {
  const llms = readPublicText("llms.txt");
  if (llms) {
    return (
      frontmatter({
        title: "ossium - The True OSS Helper | Find Best GitHub Projects Fast",
        description:
          "Discover open source projects fast. Free platform for trending GitHub repos, good first issues, and GSoC orgs.",
        image: abs(APP_CONFIG.defaultOgImage),
      }) + llms.trim() + "\n"
    );
  }

  return (
    frontmatter({
      title: "ossium - The True OSS Helper",
      description: APP_CONFIG.description,
      image: abs(APP_CONFIG.defaultOgImage),
    }) +
    `# ossium\n\n` +
    `${APP_CONFIG.description}\n\n` +
    `Site: ${base()}/\n`
  );
}

function renderFallback(pathname: string): string {
  return (
    frontmatter({
      title: `ossium — ${pathname}`,
      description: `Markdown negotiation for ${pathname}`,
      image: abs(APP_CONFIG.defaultOgImage),
    }) +
    `# ossium\n\n` +
    `You requested a markdown representation of \`${pathname}\`.\n\n` +
    `- HTML: [${abs(pathname)}](${abs(pathname)})\n` +
    `- Product summary: [${base()}/llms.txt](${base()}/llms.txt)\n` +
    `- Full export: [${base()}/llms-full.txt](${base()}/llms-full.txt)\n`
  );
}

/**
 * Build a markdown document for a site pathname (no query string).
 * Returns null only for paths that must not be converted (caller should 404/skip).
 */
export function renderPageMarkdown(pathname: string): string {
  let p = pathname.split("?")[0] || "/";
  if (!p.startsWith("/")) p = `/${p}`;
  // strip trailing slash except root
  if (p.length > 1 && p.endsWith("/")) p = p.slice(0, -1);

  if (p === "/") return renderHomepage();

  const fromSpec = renderSpecPath(p);
  if (fromSpec) return fromSpec;

  if (p.startsWith("/home")) return renderHomeSubpath(p);

  // Auth and app shells
  if (p === "/auth" || p === "/submit-oss" || p === "/reviews" || p === "/payment/success") {
    return renderFallback(p);
  }

  return renderFallback(p);
}
