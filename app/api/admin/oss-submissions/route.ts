import { NextRequest, NextResponse } from "next/server";
import { desc, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { ossSubmission } from "@/lib/db/schema";
import { getSession } from "@/lib/session";
import {
  sendAcceptedEmail,
  sendRejectedEmail,
} from "@/lib/email/template";
import {
  formatAcceptedAsOssJson,
  githubOwnerLogoUrl,
  parseGithubRepo,
  toOssJsonEntry,
} from "@/lib/oss-submission";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STATUSES = new Set(["pending", "accepted", "rejected"]);

function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const adminEmails =
    process.env.ADMIN_EMAILS?.split(",").map((e) => e.trim().toLowerCase()) ||
    [];
  return adminEmails.includes(email.toLowerCase());
}

async function requireAdmin() {
  const session = await getSession();
  if (!session?.user?.email || !isAdminEmail(session.user.email)) {
    return null;
  }
  return session;
}

export async function GET(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status"); // pending | accepted | rejected | all
    const format = searchParams.get("format"); // json-export

    let rows = await db
      .select()
      .from(ossSubmission)
      .orderBy(desc(ossSubmission.createdAt));

    if (status && status !== "all") {
      rows = rows.filter((r) => r.status === status);
    }

    if (format === "json-export") {
      const accepted = rows.filter((r) => r.status === "accepted");
      return NextResponse.json({
        count: accepted.length,
        json: formatAcceptedAsOssJson(accepted),
        entries: accepted.map(toOssJsonEntry),
      });
    }

    return NextResponse.json({ submissions: rows });
  } catch (err) {
    console.error("[admin/oss-submissions GET]", err);
    return NextResponse.json(
      { error: "Failed to load submissions" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const id = typeof body?.id === "string" ? body.id.trim() : "";
    const action = typeof body?.action === "string" ? body.action : "";
    const rejectionReason =
      typeof body?.rejectionReason === "string"
        ? body.rejectionReason.trim()
        : "";

    // Bulk clear accepted repos after export.
    if (action === "clear-accepted") {
      const deleted = await db
        .delete(ossSubmission)
        .where(eq(ossSubmission.status, "accepted"))
        .returning({ id: ossSubmission.id });

      return NextResponse.json({
        success: true,
        cleared: deleted.length,
      });
    }

    // Edit fields (company, repo, logo, email, status)
    if (action === "update") {
      if (!id) {
        return NextResponse.json({ error: "id is required" }, { status: 400 });
      }

      const [row] = await db
        .select()
        .from(ossSubmission)
        .where(eq(ossSubmission.id, id))
        .limit(1);

      if (!row) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }

      const company =
        typeof body?.company === "string" ? body.company.trim() : row.company;
      const logoRaw =
        typeof body?.logo === "string" ? body.logo.trim() : row.logo || "";
      const emailRaw =
        typeof body?.email === "string"
          ? body.email.trim()
          : row.email || "";
      const statusRaw =
        typeof body?.status === "string" ? body.status.trim() : row.status;
      const providedRejectionReason =
        typeof body?.rejectionReason === "string"
          ? body.rejectionReason.trim()
          : "";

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

      // If repo is sent, it must parse - never silently keep the old value.
      let repo = row.repo;
      if (typeof body?.repo === "string") {
        const parsed = parseGithubRepo(body.repo.trim());
        if (!parsed) {
          return NextResponse.json(
            {
              error:
                "Invalid GitHub repo. Use owner/repo or https://github.com/owner/repo",
            },
            { status: 400 }
          );
        }
        repo = parsed;
      }

      if (emailRaw && !EMAIL_REGEX.test(emailRaw)) {
        return NextResponse.json(
          { error: "Invalid email address" },
          { status: 400 }
        );
      }
      if (emailRaw && emailRaw.length > 254) {
        return NextResponse.json(
          { error: "Email address is too long" },
          { status: 400 }
        );
      }

      if (logoRaw) {
        try {
          const u = new URL(logoRaw);
          if (!/^https?:$/i.test(u.protocol)) throw new Error("bad protocol");
        } catch {
          return NextResponse.json(
            { error: "Logo must be a valid http(s) URL" },
            { status: 400 }
          );
        }
        if (logoRaw.length > 500) {
          return NextResponse.json(
            { error: "Logo URL is too long" },
            { status: 400 }
          );
        }
      }

      if (!STATUSES.has(statusRaw)) {
        return NextResponse.json(
          { error: "status must be pending, accepted, or rejected" },
          { status: 400 }
        );
      }

      // Align rejectionReason with final status (accept/pending clear it).
      let nextRejectionReason: string | null = null;
      if (statusRaw === "rejected") {
        nextRejectionReason =
          providedRejectionReason || row.rejectionReason || null;
        if (!nextRejectionReason) {
          return NextResponse.json(
            {
              error:
                "Rejection reason is required when status is rejected",
            },
            { status: 400 }
          );
        }
      }

      const defaultLogo = githubOwnerLogoUrl(repo);
      const hasCustomLogo = Boolean(logoRaw) && logoRaw !== defaultLogo;
      const resolvedLogo = hasCustomLogo
        ? logoRaw
        : defaultLogo || logoRaw || null;
      const overrideLogo = hasCustomLogo ? "yes" : "no";

      const now = new Date();
      const statusChanged = statusRaw !== row.status;
      const notifyEmail = emailRaw || row.email || null;

      await db
        .update(ossSubmission)
        .set({
          company,
          repo,
          logo: resolvedLogo,
          overrideLogo,
          email: emailRaw || null,
          status: statusRaw,
          rejectionReason: nextRejectionReason,
          reviewedAt: statusChanged ? now : row.reviewedAt,
          reviewedBy: statusChanged
            ? session.user.id || session.user.email || null
            : row.reviewedBy,
          updatedAt: now,
        })
        .where(eq(ossSubmission.id, id));

      // Same notifications as Accept / Reject buttons when status actually changes.
      let emailed = false;
      if (statusChanged && notifyEmail) {
        try {
          if (statusRaw === "accepted") {
            await sendAcceptedEmail({
              email: notifyEmail,
              company,
              repo,
            });
            emailed = true;
          } else if (statusRaw === "rejected" && nextRejectionReason) {
            await sendRejectedEmail({
              email: notifyEmail,
              company,
              repo,
              reason: nextRejectionReason,
            });
            emailed = true;
          }
        } catch (mailErr) {
          console.error("[admin/oss-submissions] email failed", mailErr);
        }
      }

      return NextResponse.json({
        success: true,
        id,
        status: statusRaw,
        emailed,
      });
    }

    if (!id) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }
    if (action !== "accept" && action !== "reject") {
      return NextResponse.json(
        {
          error:
            "action must be accept, reject, update, or clear-accepted",
        },
        { status: 400 }
      );
    }
    if (action === "reject" && !rejectionReason) {
      return NextResponse.json(
        { error: "Rejection reason is required" },
        { status: 400 }
      );
    }

    const [row] = await db
      .select()
      .from(ossSubmission)
      .where(eq(ossSubmission.id, id))
      .limit(1);

    if (!row) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const now = new Date();
    const newStatus = action === "accept" ? "accepted" : "rejected";

    await db
      .update(ossSubmission)
      .set({
        status: newStatus,
        rejectionReason: action === "reject" ? rejectionReason : null,
        reviewedAt: now,
        reviewedBy: session.user.id || session.user.email || null,
        updatedAt: now,
      })
      .where(eq(ossSubmission.id, id));

    let emailed = false;
    if (row.email) {
      try {
        if (action === "accept") {
          await sendAcceptedEmail({
            email: row.email,
            company: row.company,
            repo: row.repo,
          });
        } else {
          await sendRejectedEmail({
            email: row.email,
            company: row.company,
            repo: row.repo,
            reason: rejectionReason,
          });
        }
        emailed = true;
      } catch (mailErr) {
        console.error("[admin/oss-submissions] email failed", mailErr);
      }
    }

    return NextResponse.json({
      success: true,
      status: newStatus,
      emailed,
    });
  } catch (err) {
    console.error("[admin/oss-submissions PATCH]", err);
    return NextResponse.json(
      { error: "Failed to update submission" },
      { status: 500 }
    );
  }
}

/**
 * Delete submissions from the DB.
 * Body:
 *   { id: string } - one row
 *   { ids: string[] } - selected rows
 *   { all: true } - wipe every submission
 *   { status: "pending"|"accepted"|"rejected" } - wipe one status bucket
 */
export async function DELETE(req: NextRequest) {
  try {
    const session = await requireAdmin();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const id = typeof body?.id === "string" ? body.id.trim() : "";
    const all = body?.all === true;
    const status =
      typeof body?.status === "string" ? body.status.trim() : "";
    const idsRaw: unknown[] = Array.isArray(body?.ids) ? body.ids : [];
    const ids: string[] = idsRaw
      .filter((x): x is string => typeof x === "string")
      .map((x) => x.trim())
      .filter((x) => x.length > 0);

    if (all) {
      const deleted = await db
        .delete(ossSubmission)
        .returning({ id: ossSubmission.id });
      return NextResponse.json({ success: true, deleted: deleted.length });
    }

    if (status) {
      if (!STATUSES.has(status)) {
        return NextResponse.json(
          { error: "status must be pending, accepted, or rejected" },
          { status: 400 }
        );
      }
      const deleted = await db
        .delete(ossSubmission)
        .where(eq(ossSubmission.status, status))
        .returning({ id: ossSubmission.id });
      return NextResponse.json({ success: true, deleted: deleted.length });
    }

    if (id) {
      const deleted = await db
        .delete(ossSubmission)
        .where(eq(ossSubmission.id, id))
        .returning({ id: ossSubmission.id });
      if (deleted.length === 0) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }
      return NextResponse.json({ success: true, deleted: 1 });
    }

    if (ids.length > 0) {
      // Cap bulk size to avoid accidental huge payloads
      const unique: string[] = Array.from(new Set(ids)).slice(0, 500);
      const deleted = await db
        .delete(ossSubmission)
        .where(inArray(ossSubmission.id, unique))
        .returning({ id: ossSubmission.id });
      return NextResponse.json({ success: true, deleted: deleted.length });
    }

    return NextResponse.json(
      {
        error:
          "Provide id, ids[], status, or all: true",
      },
      { status: 400 }
    );
  } catch (err) {
    console.error("[admin/oss-submissions DELETE]", err);
    return NextResponse.json(
      { error: "Failed to delete submissions" },
      { status: 500 }
    );
  }
}
