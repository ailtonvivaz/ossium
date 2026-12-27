import { resend, FROM_EMAIL } from "@/lib/email";

export const EMAIL = {
  brand: "Ossium",
  domain: "ossium.in",
  baseUrl: "https://ossium.in",
  logoUrl: "https://ossium.in/logo/ossium_fullname_logo.webp",
  claimUrl: "https://ossium.in/home/claim?repo=",
  twitterUrl: "https://x.com/Manixh02",
  githubUrl: "https://github.com/MxCorpIn",
  instagramUrl: "https://www.instagram.com/manixh.dev/",
  linkedinUrl: "https://www.linkedin.com/company/mxcorpin",
  emailAddr: "help@ossium.in",
  securityUrl: "https://ossium.in/home/settings",
  copyright: "\u00A9 2026 Ossium. All rights reserved.",
  disclaimer: "You are receiving this email because you provided your email to receive updates from Ossium.",
} as const;

export function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function emailBody(content: string, actionBtn: string) {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <meta name="color-scheme" content="light dark">
  <meta name="supported-color-schemes" content="light dark">
  <title>OSS submission</title>
  <style>
    :root {
      color-scheme: light dark;
    }
    .email-bg { background-color: #f4f4f4; }
    .email-card { background-color: #ffffff; }
    .email-text { color: #1a1a1a; }
    .email-text-secondary { color: #666666; }
    .email-text-muted { color: #999999; }
    .email-border { border-color: #e5e5e5; }
    .email-code-bg { background-color: #f0f0f0; }
    .email-blockquote-bg { background-color: #f7f7f7; }
    .email-btn-bg { background-color: #1a1a1a; }
    .email-btn-text { color: #ffffff; }
    .email-btn-arrow { background-color: #333333; }

    @media (prefers-color-scheme: dark) {
      .email-bg { background-color: #1a1a1a; }
      .email-card { background-color: #0E0F10; }
      .email-text { color: #fafafa; }
      .email-text-secondary { color: #999999; }
      .email-text-muted { color: #777777; }
      .email-border { border-color: #333333; }
      .email-code-bg { background-color: #2a2a2a; }
      .email-blockquote-bg { background-color: #1a1a1a; }
      .email-btn-bg { background-color: #fafafa; }
      .email-btn-text { color: #1a1a1a; }
      .email-btn-arrow { background-color: #000000; }
    }

    @media only screen and (max-width: 600px) {
      .container { width: 100% !important; }
      .pad { padding-left: 24px !important; padding-right: 24px !important; }
      .title { font-size: 22px !important; }
      .body-text { font-size: 14px !important; }
      .logo { max-width: 130px !important; }
    }
  </style>
  <!--[if mso]>
  <style type="text/css">
    body, table, td {font-family: Arial, Helvetica, sans-serif !important;}
  </style>
  <![endif]-->
</head>
<body style="margin:0; padding:0; background-color:#f4f4f4; -webkit-text-size-adjust:100%; -ms-text-size-adjust:100%;">
  <div style="display:none; max-height:0; overflow:hidden; mso-hide:all;">
    Notification from ${EMAIL.brand}.
  </div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="email-bg" style="background-color:#f4f4f4;">
    <tr>
      <td align="center" style="padding: 24px 12px;">
        <table role="presentation" class="container email-card" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px; width:100%; background-color:#ffffff;">
          <tr>
            <td class="pad" style="padding: 28px 32px 20px 32px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td>
                    <span class="email-text" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:20px; font-weight:600; color:#1a1a1a; letter-spacing:-0.3px;">
                      ${EMAIL.brand}
                    </span>
                  </td>
                  <td align="right">
                    <a href="${EMAIL.baseUrl}" class="email-text-secondary" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:13px; color:#666666; text-decoration:none;">
                      ${EMAIL.domain}
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          ${content}
          ${actionBtn}
          <tr>
            <td>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td class="email-border email-card" style="border-top:1px solid #e5e5e5; border-bottom:1px solid #e5e5e5; padding: 28px 32px; text-align:center; background-color:#ffffff;">
                    <img 
                      class="logo"
                      src="${EMAIL.logoUrl}" 
                      alt="${EMAIL.brand}" 
                      width="140" 
                      style="display:block; margin:0 auto; max-width:140px; width:100%; height:auto; border:0;"
                    >
                  </td>
                </tr>
              </table>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td align="center" style="padding: 24px 32px 8px 32px;">
                    <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center">
                      <tr>
                        <td style="padding: 0 14px;">
                          <a href="${EMAIL.twitterUrl}" class="email-text-secondary" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:13px; color:#666666; text-decoration:none;">Twitter</a>
                        </td>
                        <td style="padding: 0 14px;">
                          <a href="${EMAIL.instagramUrl}" class="email-text-secondary" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:13px; color:#666666; text-decoration:none;">Instagram</a>
                        </td>
                        <td style="padding: 0 14px;">
                          <a href="${EMAIL.linkedinUrl}" class="email-text-secondary" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:13px; color:#666666; text-decoration:none;">LinkedIn</a>
                        </td>
                        <td style="padding: 0 14px;">
                          <a href="${EMAIL.githubUrl}" class="email-text-secondary" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:13px; color:#666666; text-decoration:none;">GitHub</a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td align="center" class="pad" style="padding: 16px 32px 28px 32px;">
                    <div class="email-text-muted" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:11px; color:#999999; line-height:1.5;">
                      ${EMAIL.disclaimer}
                    </div>
                    <div class="email-text-muted" style="margin-top:6px; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:11px; color:#999999;">
                      ${EMAIL.copyright}
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function actionButton(label: string, url: string) {
  const href = url.startsWith("http") ? url : EMAIL.claimUrl + encodeURIComponent(url);
  return `
          <tr>
            <td class="pad" align="center" style="padding: 0 32px 36px 32px;">
              <a href="${href}" style="text-decoration:none; display:inline-block;">
                <table role="presentation" cellpadding="0" cellspacing="0" border="0" class="email-btn-bg" style="background-color:#1a1a1a; border-radius:9999px;">
                  <tr>
                    <td class="email-btn-text" style="padding: 7px 5px 7px 18px; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:13px; font-weight:600; color:#ffffff; white-space:nowrap;">
                      ${label}
                    </td>
                    <td style="padding: 4px 4px 4px 0;">
                      <table role="presentation" cellpadding="0" cellspacing="0" border="0" class="email-btn-arrow" style="background-color:#333333; border-radius:9999px; width:28px; height:28px;">
                        <tr>
                          <td align="center" valign="middle" style="font-size:14px; color:#ffffff; line-height:28px; width:28px; height:28px;">
                            ↗
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>
              </a>
            </td>
          </tr>`;
}

function acceptedContent(company: string, repo: string) {
  return `
          <tr>
            <td class="pad" style="padding: 0 32px 16px 32px;">
              <h1 class="title email-text" style="margin:0; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:24px; font-weight:600; line-height:1.3; color:#1a1a1a; letter-spacing:-0.4px;">
                Submission accepted
              </h1>
            </td>
          </tr>
          <tr>
            <td class="pad" style="padding: 0 32px 24px 32px;">
              <p class="body-text email-text" style="margin:0 0 14px 0; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:15px; line-height:1.6; color:#1a1a1a;">
                Hi,
              </p>
              <p class="body-text email-text" style="margin:0 0 14px 0; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:15px; line-height:1.6; color:#1a1a1a;">
                Great news - <strong style="color:#1a1a1a;">${company}</strong>
                (<code class="email-code-bg" style="font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace; font-size:13px; background:#f0f0f0; padding:2px 6px; border-radius:4px; color:#1a1a1a;">${repo}</code>) has been accepted for listing on ${EMAIL.brand}.
              </p>
              <p class="body-text email-text" style="margin:0 0 14px 0; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:15px; line-height:1.6; color:#1a1a1a;">
                It may take a couple of hours for the listing to appear on the website.
              </p>
              <p class="body-text email-text" style="margin:0 0 14px 0; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:15px; line-height:1.6; color:#1a1a1a;">
                Thanks for contributing to the open source community.
              </p>
              <p class="body-text email-text email-text-secondary" style="margin:0; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:14px; line-height:1.6; color:#666666;">
                - The ${EMAIL.brand} team
              </p>
            </td>
          </tr>`;
}

function rejectedContent(company: string, repo: string, reason: string) {
  return `
          <tr>
            <td class="pad" style="padding: 0 32px 16px 32px;">
              <h1 class="title email-text" style="margin:0; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:24px; font-weight:600; line-height:1.3; color:#1a1a1a; letter-spacing:-0.4px;">
                Submission not accepted
              </h1>
            </td>
          </tr>
          <tr>
            <td class="pad" style="padding: 0 32px 24px 32px;">
              <p class="body-text email-text" style="margin:0 0 14px 0; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:15px; line-height:1.6; color:#1a1a1a;">
                Hi,
              </p>
              <p class="body-text email-text" style="margin:0 0 14px 0; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:15px; line-height:1.6; color:#1a1a1a;">
                Thanks for submitting <strong style="color:#1a1a1a;">${company}</strong>
                (<code class="email-code-bg" style="font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace; font-size:13px; background:#f0f0f0; padding:2px 6px; border-radius:4px; color:#1a1a1a;">${repo}</code>) to ${EMAIL.brand}.
              </p>
              <p class="body-text email-text" style="margin:0 0 14px 0; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:15px; line-height:1.6; color:#1a1a1a;">
                After review, we are not able to accept it at this time.
              </p>
              <p class="body-text email-text" style="margin:0 0 8px 0; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:15px; line-height:1.6; color:#1a1a1a;">
                <strong>Reason:</strong>
              </p>
              <div class="email-blockquote-bg" style="margin:0 0 14px 0; padding:8px 14px; background:#f7f7f7; border-radius:6px; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:14px; line-height:1.6; color:#666666;">
                ${reason}
              </div>
              <p class="body-text email-text" style="margin:0 0 14px 0; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:15px; line-height:1.6; color:#1a1a1a;">
                You may revise the project against our guidelines and submit again later.
              </p>
<p class="body-text email-text email-text-secondary" style="margin:0; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:14px; line-height:1.6; color:#666666;">
                - The ${EMAIL.brand} team
              </p>
            </td>
          </tr>`;
}

function welcomeContent(name?: string) {
  const greeting = name ? escapeHtml(name) : "there";
  return `
          <tr>
            <td class="pad" style="padding: 0 32px 16px 32px;">
              <h1 class="title email-text" style="margin:0; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:24px; font-weight:600; line-height:1.3; color:#1a1a1a; letter-spacing:-0.4px;">
                Welcome to Ossium
              </h1>
            </td>
          </tr>
          <tr>
            <td class="pad" style="padding: 0 32px 24px 32px;">
              <p class="body-text email-text" style="margin:0 0 14px 0; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:15px; line-height:1.6; color:#1a1a1a;">
                Hi ${greeting},
              </p>
              <p class="body-text email-text" style="margin:0 0 14px 0; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:15px; line-height:1.6; color:#1a1a1a;">
                Welcome to Ossium — the open source project directory. Browse projects, find ones you love, and claim your own to show it off to the community.
              </p>
              <p class="body-text email-text" style="margin:0 0 14px 0; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:15px; line-height:1.6; color:#1a1a1a;">
                You can submit a project, explore trending repositories, or connect your GitHub account to get started.
              </p>
              <p class="body-text email-text email-text-secondary" style="margin:0; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:14px; line-height:1.6; color:#666666;">
                - The ${EMAIL.brand} team
              </p>
            </td>
          </tr>`;
}

function loginAlertContent(params: {
  name?: string;
  ip?: string;
  location?: string;
  device?: string;
  time: Date;
}) {
  const greeting = params.name ? escapeHtml(params.name) : "there";
  const ip = escapeHtml(params.ip || "Unknown");
  const location = escapeHtml(params.location || "Unknown");
  const device = escapeHtml(params.device || "Unknown");
  const timeStr = params.time.toLocaleString("en-US", {
    dateStyle: "full",
    timeStyle: "short",
  });
  return `
          <tr>
            <td class="pad" style="padding: 0 32px 16px 32px;">
              <h1 class="title email-text" style="margin:0; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:24px; font-weight:600; line-height:1.3; color:#1a1a1a; letter-spacing:-0.4px;">
                New login detected
              </h1>
            </td>
          </tr>
          <tr>
            <td class="pad" style="padding: 0 32px 24px 32px;">
              <p class="body-text email-text" style="margin:0 0 14px 0; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:15px; line-height:1.6; color:#1a1a1a;">
                Hi ${greeting},
              </p>
              <p class="body-text email-text" style="margin:0 0 14px 0; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:15px; line-height:1.6; color:#1a1a1a;">
                We noticed a new sign-in to your Ossium account.
              </p>
              <div class="email-blockquote-bg" style="margin:0 0 14px 0; padding:8px 14px; background:#f7f7f7; border-radius:6px; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:14px; line-height:1.6; color:#666666;">
                <strong>Time:</strong> ${timeStr}<br>
                <strong>Location:</strong> ${location}<br>
                <strong>IP address:</strong> ${ip}<br>
                <strong>Device:</strong> ${device}
              </div>
              <p class="body-text email-text" style="margin:0 0 14px 0; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:15px; line-height:1.6; color:#1a1a1a;">
                If this was you, no action is needed. If you don't recognize this activity, please secure your account immediately.
              </p>
              <p class="body-text email-text email-text-secondary" style="margin:0; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:14px; line-height:1.6; color:#666666;">
                - The ${EMAIL.brand} team
              </p>
            </td>
          </tr>`;
}

export async function sendAcceptedEmail(params: {
  email: string;
  company: string;
  repo: string;
}) {
  const company = escapeHtml(params.company);
  const repo = escapeHtml(params.repo);
  await resend.emails.send({
    from: FROM_EMAIL,
    to: params.email,
    subject: `Your OSS submission was accepted - ${params.company}`,
    html: emailBody(acceptedContent(company, repo), actionButton("Claim project", params.repo)),
  });
}

export async function sendRejectedEmail(params: {
  email: string;
  company: string;
  repo: string;
  reason: string;
}) {
  const company = escapeHtml(params.company);
  const repo = escapeHtml(params.repo);
  const reason = escapeHtml(params.reason);
  await resend.emails.send({
    from: FROM_EMAIL,
    to: params.email,
    subject: `Your OSS submission was not accepted - ${params.company}`,
    html: emailBody(rejectedContent(company, repo, reason), ""),
  });
}

export async function sendWelcomeEmail(params: {
  email: string;
  name?: string;
}) {
  const name = params.name ? escapeHtml(params.name) : undefined;
  await resend.emails.send({
    from: FROM_EMAIL,
    to: params.email,
    subject: "Welcome to Ossium 👋",
    html: emailBody(welcomeContent(name), actionButton("Explore Ossium", EMAIL.baseUrl)),
  });
}

export async function sendLoginAlertEmail(params: {
  email: string;
  name?: string;
  ip?: string;
  location?: string;
  device?: string;
  time?: Date;
}) {
  const name = params.name ? escapeHtml(params.name) : undefined;
  await resend.emails.send({
    from: FROM_EMAIL,
    to: params.email,
    subject: "New login to your Ossium account",
    html: emailBody(
      loginAlertContent({
        name,
        ip: params.ip,
        location: params.location,
        device: params.device,
        time: params.time || new Date(),
      }),
      actionButton("Secure my account", `${EMAIL.securityUrl}`),
    ),
  });
}
