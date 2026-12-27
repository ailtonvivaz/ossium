"use client";

import Link from "next/link";
import { useMemo } from "react";
import ReactMarkdown from "react-markdown";
import rehypeParse from "rehype-parse";
import rehypeRaw from "rehype-raw";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import { unified } from "unified";

interface ReadmeBodyProps {
  /** GitHub-rendered HTML (preferred — badges, align, images work) */
  html?: string | null;
  /** Raw markdown fallback */
  markdown?: string | null;
  /** Repo default branch for resolving relative asset URLs */
  owner?: string;
  repo?: string;
  defaultBranch?: string;
}

/** Tight allowlist: no style, no scripts, no embeds. Safe for public READMEs. */
const sanitizeSchema = {
  ...defaultSchema,
  tagNames: [
    ...(defaultSchema.tagNames || []).filter(
      (t) => !["iframe", "object", "embed", "script", "style", "form"].includes(t),
    ),
    "img",
    "picture",
    "source",
    "figure",
    "figcaption",
    "details",
    "summary",
    "center",
  ],
  attributes: {
    ...defaultSchema.attributes,
    "*": [
      ...((defaultSchema.attributes?.["*"] as string[]) || []).filter(
        (a) => a !== "style",
      ),
      "className",
      "class",
      "align",
      "width",
      "height",
    ],
    img: [
      ...((defaultSchema.attributes?.img as string[]) || []).filter(
        (a) => a !== "style",
      ),
      "src",
      "alt",
      "title",
      "width",
      "height",
      "align",
      "loading",
    ],
    a: [
      ...((defaultSchema.attributes?.a as string[]) || []),
      "href",
      "title",
      "target",
      "rel",
    ],
    div: [
      ...((defaultSchema.attributes?.div as string[]) || []).filter(
        (a) => a !== "style",
      ),
      "align",
    ],
    p: [
      ...((defaultSchema.attributes?.p as string[]) || []).filter(
        (a) => a !== "style",
      ),
      "align",
    ],
    td: [
      ...((defaultSchema.attributes?.td as string[]) || []),
      "align",
      "colspan",
      "rowspan",
    ],
    th: [
      ...((defaultSchema.attributes?.th as string[]) || []),
      "align",
      "colspan",
      "rowspan",
    ],
  },
  // Block dangerous URL schemes (rehype-sanitize protocol allowlist)
  protocols: {
    ...defaultSchema.protocols,
    href: ["http", "https", "mailto"],
    src: ["http", "https"],
  },
};

function sanitizeHtmlFragment(html: string): string {
  try {
    const file = unified()
      .use(rehypeParse, { fragment: true })
      .use(rehypeSanitize, sanitizeSchema)
      .use(rehypeStringify)
      .processSync(html);
    return String(file).trim();
  } catch {
    return "";
  }
}

function isInternalHref(href?: string): boolean {
  if (!href) return false;
  return href.startsWith("/") && !href.startsWith("//");
}

function resolveAssetUrl(
  src: string,
  owner?: string,
  repo?: string,
  branch?: string,
): string {
  if (!src) return src;
  // Absolute / protocol-relative / fragment
  if (
    src.startsWith("http://") ||
    src.startsWith("https://") ||
    src.startsWith("//") ||
    src.startsWith("#") ||
    src.startsWith("mailto:")
  ) {
    return src.startsWith("//") ? `https:${src}` : src;
  }
  // Never load data: images from untrusted markdown
  if (src.startsWith("data:")) return "";
  if (!owner || !repo) return src;
  const b = branch || "main";
  // GitHub README relative paths: imgs/foo.png, ./imgs/foo.png, /imgs/foo.png
  const clean = src
    .trim()
    .replace(/^\.\//, "")
    .replace(/^\//, "")
    .replace(/^\.\.\//g, ""); // shallow — no path escape above repo root
  if (!clean || clean.includes("..")) return "";
  return `https://raw.githubusercontent.com/${owner}/${repo}/${b}/${clean}`;
}

/** Repo blob page for relative markdown links (docs, files). */
function resolveRepoHref(
  href: string,
  owner?: string,
  repo?: string,
  branch?: string,
): string {
  if (!href) return href;
  if (
    href.startsWith("http://") ||
    href.startsWith("https://") ||
    href.startsWith("//") ||
    href.startsWith("#") ||
    href.startsWith("mailto:")
  ) {
    return href.startsWith("//") ? `https:${href}` : href;
  }
  if (!owner || !repo) return href;
  const b = branch || "main";
  const clean = href
    .trim()
    .replace(/^\.\//, "")
    .replace(/^\//, "");
  if (!clean || clean.includes("..")) return href;
  // Images/raw assets → raw; everything else → blob page
  if (/\.(png|jpe?g|gif|svg|webp|bmp|ico|mp4|webm|pdf)$/i.test(clean)) {
    return `https://raw.githubusercontent.com/${owner}/${repo}/${b}/${clean}`;
  }
  return `https://github.com/${owner}/${repo}/blob/${b}/${clean}`;
}

/**
 * GitHub HTML often keeps relative src/href (e.g. /imgs/banner.png).
 * In the browser those hit our origin → 404. Rewrite to raw.githubusercontent.com.
 */
function rewriteRelativeUrlsInHtml(
  html: string,
  owner?: string,
  repo?: string,
  branch?: string,
): string {
  if (!owner || !repo || !html) return html;

  const rewriteAttr = (attr: string, resolver: (v: string) => string) => {
    const re = new RegExp(
      `\\b${attr}\\s*=\\s*(["'])(?!https?:|data:|mailto:|//|#)([^"']+)\\1`,
      "gi",
    );
    return (input: string) =>
      input.replace(re, (_m, q: string, val: string) => {
        const resolved = resolver(val);
        return resolved ? `${attr}=${q}${resolved}${q}` : _m;
      });
  };

  let out = html;
  out = rewriteAttr("src", (v) => resolveAssetUrl(v, owner, repo, branch))(out);
  out = rewriteAttr("href", (v) => resolveRepoHref(v, owner, repo, branch))(out);
  // srcset: "url 1x, url2 2x"
  out = out.replace(
    /\bsrcset\s*=\s*(["'])([^"']+)\1/gi,
    (_m, q: string, set: string) => {
      const parts = set.split(",").map((part) => {
        const trimmed = part.trim();
        const sp = trimmed.indexOf(" ");
        const url = sp === -1 ? trimmed : trimmed.slice(0, sp);
        const desc = sp === -1 ? "" : trimmed.slice(sp);
        if (
          !url ||
          url.startsWith("http://") ||
          url.startsWith("https://") ||
          url.startsWith("data:") ||
          url.startsWith("//")
        ) {
          return trimmed;
        }
        return `${resolveAssetUrl(url, owner, repo, branch)}${desc}`;
      });
      return `srcset=${q}${parts.join(", ")}${q}`;
    },
  );
  return out;
}

/** Styles for GitHub-rendered HTML (badges, tables, centered blocks). */
const htmlProseClass =
  "repo-readme text-neutral-300 text-[15px] sm:text-base leading-relaxed " +
  "[&_h1]:text-2xl [&_h1]:sm:text-3xl [&_h1]:font-bold [&_h1]:text-white [&_h1]:mt-8 [&_h1]:mb-4 " +
  "[&_h2]:text-xl [&_h2]:sm:text-2xl [&_h2]:font-semibold [&_h2]:text-white [&_h2]:mt-8 [&_h2]:mb-3 " +
  "[&_h2]:border-b [&_h2]:border-neutral-800 [&_h2]:pb-2 " +
  "[&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-white [&_h3]:mt-6 [&_h3]:mb-2 " +
  "[&_p]:mb-4 [&_p]:leading-relaxed " +
  "[&_a]:text-sky-400 [&_a]:hover:text-sky-300 [&_a]:underline [&_a]:underline-offset-2 " +
  "[&_img]:inline-block [&_img]:max-w-full [&_img]:h-auto [&_img]:align-middle " +
  "[&_img]:my-1 " +
  "[&_p[align=center]]:text-center [&_div[align=center]]:text-center " +
  "[&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5 [&_ul]:mb-4 " +
  "[&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-1.5 [&_ol]:mb-4 " +
  "[&_blockquote]:border-l-2 [&_blockquote]:border-neutral-600 [&_blockquote]:pl-4 " +
  "[&_blockquote]:my-4 [&_blockquote]:text-neutral-400 [&_blockquote]:italic " +
  "[&_pre]:my-4 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-[#121314] " +
  "[&_pre]:border [&_pre]:border-neutral-800 [&_pre]:p-4 [&_pre]:text-[13px] " +
  "[&_code]:font-mono [&_code]:text-[13px] " +
  "[&_:not(pre)>code]:px-1.5 [&_:not(pre)>code]:py-0.5 [&_:not(pre)>code]:rounded " +
  "[&_:not(pre)>code]:bg-neutral-800/80 [&_:not(pre)>code]:text-neutral-200 " +
  "[&_table]:w-full [&_table]:my-4 [&_table]:border-collapse [&_table]:text-sm " +
  "[&_th]:border [&_th]:border-neutral-800 [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_th]:text-neutral-200 " +
  "[&_td]:border [&_td]:border-neutral-800 [&_td]:px-3 [&_td]:py-2 [&_td]:text-neutral-400 " +
  "[&_hr]:border-neutral-800 [&_hr]:my-8 " +
  "[&_strong]:text-neutral-100 [&_strong]:font-semibold " +
  "[&_em]:text-neutral-200";

export default function ReadmeBody({
  html,
  markdown,
  owner,
  repo,
  defaultBranch = "main",
}: ReadmeBodyProps) {
  const safeHtml = useMemo(() => {
    if (!html?.trim()) return null;
    // Rewrite relative assets BEFORE sanitize so paths like /imgs/x.png
    // become https://raw.githubusercontent.com/... (not our origin)
    const withAbsoluteUrls = rewriteRelativeUrlsInHtml(
      html,
      owner,
      repo,
      defaultBranch,
    );
    const cleaned = sanitizeHtmlFragment(withAbsoluteUrls);
    return cleaned || null;
  }, [html, owner, repo, defaultBranch]);

  if (safeHtml) {
    return (
      <div
        className={htmlProseClass}
        // Sanitized via rehype-sanitize (same pipeline as markdown path)
        dangerouslySetInnerHTML={{ __html: safeHtml }}
      />
    );
  }

  if (!markdown?.trim()) {
    return (
      <p className="text-sm text-neutral-500">No README content available.</p>
    );
  }

  return (
    <div className="repo-readme text-neutral-300 text-[15px] sm:text-base leading-relaxed">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw, [rehypeSanitize, sanitizeSchema]]}
        components={{
          h1: ({ children }) => (
            <h1 className="text-2xl sm:text-3xl font-bold text-white mt-8 mb-4 tracking-tight">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-xl sm:text-2xl font-semibold text-white mt-8 mb-3 tracking-tight border-b border-neutral-800 pb-2">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-lg font-semibold text-white mt-6 mb-2">
              {children}
            </h3>
          ),
          p: ({ children }) => (
            <p className="mb-4 last:mb-0 leading-relaxed">{children}</p>
          ),
          ul: ({ children }) => (
            <ul className="list-disc pl-5 space-y-1.5 mb-4 marker:text-neutral-600">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal pl-5 space-y-1.5 mb-4 marker:text-neutral-500">
              {children}
            </ol>
          ),
          a: ({ href, children }) => {
            if (isInternalHref(href)) {
              return (
                <Link
                  href={href!}
                  className="text-sky-400 hover:text-sky-300 underline underline-offset-2"
                >
                  {children}
                </Link>
              );
            }
            return (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sky-400 hover:text-sky-300 underline underline-offset-2"
              >
                {children}
              </a>
            );
          },
          img: ({ src, alt }) => {
            if (!src || typeof src !== "string") return null;
            const resolved = resolveAssetUrl(src, owner, repo, defaultBranch);
            if (!resolved) return null;
            const isBadge =
              /shields\.io|badge|img\.shields|camo\.githubusercontent|github\.com\/.*\/badge/i.test(
                resolved,
              ) ||
              (alt &&
                /badge|star|release|license|build|slack|youtube/i.test(alt));
            if (isBadge) {
              return (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={resolved}
                  alt={alt || ""}
                  className="inline-block h-5 sm:h-6 w-auto max-w-full align-middle my-0.5 mx-0.5"
                  loading="lazy"
                />
              );
            }
            return (
              <span className="block my-4 overflow-hidden rounded-lg border border-neutral-800 bg-[#121314]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolved}
                  alt={alt || ""}
                  className="w-full h-auto max-h-[480px] object-contain"
                  loading="lazy"
                />
              </span>
            );
          },
          strong: ({ children }) => (
            <strong className="font-semibold text-neutral-100">{children}</strong>
          ),
          em: ({ children }) => (
            <em className="text-neutral-200 italic">{children}</em>
          ),
          blockquote: ({ children }) => (
            <blockquote className="border-l-2 border-neutral-600 pl-4 my-4 text-neutral-400 italic">
              {children}
            </blockquote>
          ),
          hr: () => <hr className="border-neutral-800 my-8" />,
          code: ({ children, className }) => {
            const isBlock = Boolean(className);
            if (isBlock) {
              return (
                <code className="font-mono text-[13px] text-neutral-200">
                  {children}
                </code>
              );
            }
            return (
              <code className="px-1.5 py-0.5 rounded bg-neutral-800/80 text-neutral-200 text-[13px] font-mono border border-neutral-700/50">
                {children}
              </code>
            );
          },
          pre: ({ children }) => (
            <pre className="my-4 overflow-x-auto rounded-lg bg-[#121314] border border-neutral-800 p-4 text-[13px] leading-relaxed">
              {children}
            </pre>
          ),
          table: ({ children }) => (
            <div className="my-4 overflow-x-auto rounded-lg border border-neutral-800">
              <table className="min-w-full border-collapse text-sm">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="bg-neutral-900/80">{children}</thead>
          ),
          tbody: ({ children }) => <tbody>{children}</tbody>,
          tr: ({ children }) => (
            <tr className="border-b border-neutral-800/80 last:border-0">
              {children}
            </tr>
          ),
          th: ({ children }) => (
            <th className="px-3 py-2 text-left font-semibold text-neutral-200">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="px-3 py-2 text-neutral-400 align-top">{children}</td>
          ),
        }}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
