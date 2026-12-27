import { resend, FROM_EMAIL } from "@/lib/email";
import { getClientIp, rateLimiters } from "@/lib/rate-limit";
import { NextRequest, NextResponse } from "next/server";

const MAX_NAME = 100;
const MAX_SUBJECT = 200;
const MAX_MESSAGE = 5000;
const MIN_MESSAGE = 20;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitize(value: string): string {
    return value
        .replace(/[<>]/g, "")
        .replace(/[&]/g, "&amp;")
        .replace(/["]/g, "&quot;")
        .replace(/[']/g, "&#x27;")
        .trim();
}

function containsSuspiciousPatterns(value: string): boolean {
    const patterns = [
        /https?:\/\/\S+/gi,
        /(?:https?:\/\/)?(?:www\.)?[a-zA-Z0-9-]+\.[a-zA-Z]{2,}(?:\/\S*)?/gi,
        /\[.*?\]\(.*?\)/g,
    ];
    let matches = 0;
    for (const pattern of patterns) {
        matches += (value.match(pattern) || []).length;
    }
    return matches >= 3;
}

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
        const rawName = typeof body?.name === "string" ? body.name.trim() : "";
        const rawEmail = typeof body?.email === "string" ? body.email.trim() : "";
        const rawSubject = typeof body?.subject === "string" ? body.subject.trim() : "";
        const rawMessage = typeof body?.message === "string" ? body.message.trim() : "";

        if (!rawName || !rawEmail || !rawSubject || !rawMessage) {
            return NextResponse.json({ error: "All fields are required" }, { status: 400 });
        }

        if (rawName.length > MAX_NAME) {
            return NextResponse.json({ error: "Name is too long" }, { status: 400 });
        }

        if (rawSubject.length > MAX_SUBJECT) {
            return NextResponse.json({ error: "Subject is too long" }, { status: 400 });
        }

        if (rawMessage.length > MAX_MESSAGE) {
            return NextResponse.json({ error: "Message is too long" }, { status: 400 });
        }

        if (rawMessage.length < MIN_MESSAGE) {
            return NextResponse.json({ error: "Message must be at least 20 characters" }, { status: 400 });
        }

        if (!EMAIL_REGEX.test(rawEmail)) {
            return NextResponse.json({ error: "Invalid email address" }, { status: 400 });
        }

        if (rawEmail.length > 254) {
            return NextResponse.json({ error: "Email address is too long" }, { status: 400 });
        }

        if (containsSuspiciousPatterns(rawMessage)) {
            return NextResponse.json({ error: "Message contains too many links. Please reduce the number of URLs." }, { status: 400 });
        }

        const validSubjects = [
            "General Inquiry",
            "Submit OSS",
            "Bug Report",
            "Feature Request",
            "Collaboration",
            "Other",
        ];
        if (!validSubjects.includes(rawSubject)) {
            return NextResponse.json({ error: "Invalid subject selection" }, { status: 400 });
        }

        const name = sanitize(rawName);
        const email = rawEmail;
        const subject = sanitize(rawSubject);
        const message = sanitize(rawMessage);

        const { error: sendError } = await resend.emails.send({
            from: FROM_EMAIL,
            to: process.env.CONTACT_EMAIL || "help@ossium.in",
            replyTo: email,
            subject: `[Contact] ${subject}`,
            html: `
                <h2>New Contact Form Submission</h2>
                <table style="border-collapse:collapse;width:100%;max-width:600px;">
                    <tr><td style="padding:8px;font-weight:600;border-bottom:1px solid #eee;">Name</td><td style="padding:8px;border-bottom:1px solid #eee;">${name}</td></tr>
                    <tr><td style="padding:8px;font-weight:600;border-bottom:1px solid #eee;">Email</td><td style="padding:8px;border-bottom:1px solid #eee;">${email}</td></tr>
                    <tr><td style="padding:8px;font-weight:600;border-bottom:1px solid #eee;">Subject</td><td style="padding:8px;border-bottom:1px solid #eee;">${subject}</td></tr>
                </table>
                <h3 style="margin-top:24px;">Message</h3>
                <p style="padding:12px;background:#f5f5f5;border-radius:6px;white-space:pre-wrap;">${message}</p>
            `,
        });

        if (sendError) {
            console.error("Resend send error:", sendError);
            return NextResponse.json({ error: `Email delivery failed: ${sendError.message}` }, { status: 500 });
        }

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Contact form error:", error);
        return NextResponse.json({ error: error instanceof Error ? error.message : "Failed to send message" }, { status: 500 });
    }
}
