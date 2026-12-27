import { NextRequest, NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { ossSubmission } from "@/lib/db/schema";
import { githubOwnerLogoUrl, parseGithubRepo } from "@/lib/oss-submission";
import { getClientIp, rateLimiters } from "@/lib/rate-limit";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rateCheck = await rateLimiters.strict.check(ip);
    if (!rateCheck.success) {
      return NextResponse.json(
        { error: "Too many requests. Please try again later." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const company =
      typeof body?.company === "string" ? body.company.trim() : "";
    const repoInput =
      typeof body?.repo === "string" ? body.repo.trim() : "";
    const logo =
      typeof body?.logo === "string" ? body.logo.trim() : "";
    const email =
      typeof body?.email === "string" ? body.email.trim() : "";

    if (!company) {
      return NextResponse.json(
        { error: "Project name is required" },
        { status: 400 }
      );
    }
    if (company.length > 120) {
      return NextResponse.json(
        { error: "Project name is too long" },
        { status: 400 }
      );
    }
    if (!repoInput) {
      return NextResponse.json(
        { error: "GitHub repository URL is required" },
        { status: 400 }
      );
    }

    const repo = parseGithubRepo(repoInput);
    if (!repo) {
      return NextResponse.json(
        {
          error:
            "Invalid GitHub repository. Use https://github.com/owner/repo or owner/repo",
        },
        { status: 400 }
      );
    }

    if (email && !EMAIL_REGEX.test(email)) {
      return NextResponse.json(
        { error: "Invalid email address" },
        { status: 400 }
      );
    }
    if (email && email.length > 254) {
      return NextResponse.json(
        { error: "Email address is too long" },
        { status: 400 }
      );
    }

    if (logo) {
      try {
        const u = new URL(logo);
        if (!/^https?:$/i.test(u.protocol)) throw new Error("bad protocol");
      } catch {
        return NextResponse.json(
          { error: "Logo URL must be a valid http(s) URL" },
          { status: 400 }
        );
      }
      if (logo.length > 500) {
        return NextResponse.json(
          { error: "Logo URL is too long" },
          { status: 400 }
        );
      }
    }

    // Dedupe pending/accepted for same repo
    const existing = await db
      .select({ id: ossSubmission.id, status: ossSubmission.status })
      .from(ossSubmission)
      .where(eq(ossSubmission.repo, repo))
      .limit(5);

    const blocking = existing.find(
      (r) => r.status === "pending" || r.status === "accepted"
    );
    if (blocking) {
      return NextResponse.json(
        {
          error:
            blocking.status === "accepted"
              ? "This repository is already accepted on ossium."
              : "This repository already has a pending submission.",
        },
        { status: 409 }
      );
    }

    const id = nanoid();
    const now = new Date();
    // Custom logo wins; otherwise store GitHub owner avatar (author/org .png).
    const defaultLogo = githubOwnerLogoUrl(repo);
    const hasCustomLogo = Boolean(logo) && logo !== defaultLogo;
    const resolvedLogo = hasCustomLogo ? logo : defaultLogo || logo || null;
    await db.insert(ossSubmission).values({
      id,
      company,
      repo,
      logo: resolvedLogo,
      overrideLogo: hasCustomLogo ? "yes" : "no",
      email: email || null,
      status: "pending",
      createdAt: now,
      updatedAt: now,
    });

    return NextResponse.json({ success: true, id });
  } catch (err) {
    console.error("[oss-submissions POST]", err);
    return NextResponse.json(
      { error: "Failed to submit project" },
      { status: 500 }
    );
  }
}
