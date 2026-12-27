"use client";

import { Github } from "@/components/brand-icons";
import Footer from "@/components/landing/Footer";
import Navbar from "@/components/landing/Navbar";
import OssCard from "@/components/ui/OssCard";
import { BookOpen, CheckCircle2, Code2, Send } from "lucide-react";
import { useRef, useState } from "react";
import { datasite } from "@/lib/datasite";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const GUIDELINES = [
  {
    icon: Github,
    title: "1. Active Development",
    points: [
      "Recent commits (within last 6 months)",
      "Active issue/PR management",
      "Responsive to community contributions",
    ],
  },
  {
    icon: BookOpen,
    title: "2. Public Repository",
    points: [
      "Hosted on GitHub",
      "Public visibility (not private)",
      "Minimum 17 stars on GitHub",
    ],
  },
  {
    icon: Code2,
    title: "3. Code Quality",
    points: [
      "Clean, readable code structure",
      "No malicious or harmful code",
      "Follows best practices for the language/framework",
    ],
  },
];

const inputClass =
  "w-full rounded-md border border-neutral-700/80 bg-[#0E0F10] px-3 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:outline-none focus:ring-1 focus:ring-neutral-500/50 focus:border-neutral-600";

export default function SubmitOssClient() {
  const [form, setForm] = useState({
    company: "",
    repo: "",
    logo: "",
    email: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [sending, setSending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const formStartedRef = useRef(false);

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!formStartedRef.current) {
      formStartedRef.current = true;
      datasite.track("form_started");
    }
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
    setErrors((p) => ({ ...p, [name]: "" }));
    setServerError("");
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.company.trim()) e.company = "Project name is required";
    if (!form.repo.trim()) e.repo = "GitHub repository is required";
    if (form.email.trim() && !EMAIL_REGEX.test(form.email.trim())) {
      e.email = "Invalid email address";
    }
    if (form.logo.trim()) {
      try {
        const u = new URL(form.logo.trim());
        if (!/^https?:$/i.test(u.protocol)) e.logo = "Must be http(s) URL";
      } catch {
        e.logo = "Invalid logo URL";
      }
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!validate()) return;
    setSending(true);
    setServerError("");
    try {
      const res = await fetch("/api/oss-submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company: form.company.trim(),
          repo: form.repo.trim(),
          logo: form.logo.trim() || undefined,
          email: form.email.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setServerError(data.error || "Something went wrong");
        return;
      }
      setSubmitted(true);
      datasite.track("form_submitted");
    } catch {
      setServerError("Network error. Please try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0E0F10] text-white flex flex-col">
      <Navbar />
      <main className="flex-1 pt-24 pb-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10 max-w-3xl">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight mb-4">
              Submit your Open Source Software
            </h1>
            <p className="text-neutral-400 text-base sm:text-lg leading-relaxed">
              Help us grow the list of open source softwares to proprietary
              software. Contribute to ossium by submitting a new open source
              project.
            </p>
          </div>

          {/* Long screen: form | guidelines. Short: guidelines above form */}
          <div className="flex flex-col-reverse lg:flex-row gap-6 lg:gap-8 items-start">
            <div className="w-full lg:flex-1 lg:min-w-0">
              {submitted ? (
                <OssCard variant="panel">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <h2 className="text-lg font-semibold text-white mb-1">
                        Submission received
                      </h2>
                      <p className="text-sm text-neutral-400 leading-relaxed">
                        Thanks for submitting. We&apos;ll review your project
                        and email you if you provided a contact address.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          formStartedRef.current = false;
                          setSubmitted(false);
                          setForm({
                            company: "",
                            repo: "",
                            logo: "",
                            email: "",
                          });
                        }}
                        className="mt-4 text-sm text-yellow-400 hover:text-yellow-300 underline underline-offset-2"
                      >
                        Submit another
                      </button>
                    </div>
                  </div>
                </OssCard>
              ) : (
                <OssCard as="form" onSubmit={onSubmit} className="space-y-5">
                  <div>
                    <label
                      htmlFor="company"
                      className="block text-sm font-medium text-neutral-300 mb-1.5"
                    >
                      Project name <span className="text-red-400">*</span>
                    </label>
                    <input
                      id="company"
                      name="company"
                      value={form.company}
                      onChange={onChange}
                      placeholder="e.g. Mx Icons"
                      className={inputClass}
                    />
                    {errors.company ? (
                      <p className="mt-1 text-xs text-red-400">
                        {errors.company}
                      </p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor="repo"
                      className="block text-sm font-medium text-neutral-300 mb-1.5"
                    >
                      GitHub repo URL <span className="text-red-400">*</span>
                    </label>
                    <input
                      id="repo"
                      name="repo"
                      value={form.repo}
                      onChange={onChange}
                      placeholder="https://github.com/owner/repo"
                      className={inputClass}
                    />
                    {errors.repo ? (
                      <p className="mt-1 text-xs text-red-400">{errors.repo}</p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor="logo"
                      className="block text-sm font-medium text-neutral-300 mb-1.5"
                    >
                      Logo URL{" "}
                      <span className="text-neutral-500 font-normal">
                        (optional)
                      </span>
                    </label>
                    <input
                      id="logo"
                      name="logo"
                      value={form.logo}
                      onChange={onChange}
                      placeholder="https://…/logo.png"
                      className={inputClass}
                    />
                    {errors.logo ? (
                      <p className="mt-1 text-xs text-red-400">{errors.logo}</p>
                    ) : null}
                  </div>

                  <div>
                    <label
                      htmlFor="email"
                      className="block text-sm font-medium text-neutral-300 mb-1.5"
                    >
                      Email{" "}
                      <span className="text-neutral-500 font-normal">
                        (optional — for review updates)
                      </span>
                    </label>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      value={form.email}
                      onChange={onChange}
                      placeholder="you@example.com"
                      className={inputClass}
                    />
                    {errors.email ? (
                      <p className="mt-1 text-xs text-red-400">{errors.email}</p>
                    ) : null}
                  </div>

                  {serverError ? (
                    <p className="text-sm text-red-400">{serverError}</p>
                  ) : null}

                  <button
                    type="submit"
                    disabled={sending}
                    className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-5 py-2.5 rounded-md bg-[#006239] text-white text-sm font-medium hover:bg-[#006239db] transition disabled:opacity-50 disabled:cursor-not-allowed border border-[#3ecf8e4d]"
                  >
                    {sending ? (
                      "Submitting…"
                    ) : (
                      <>
                        <Send size={16} />
                        Submit for review
                      </>
                    )}
                  </button>
                </OssCard>
              )}
            </div>

            <aside className="w-full lg:w-[42%] lg:shrink-0 space-y-4">
              <OssCard variant="panel">
                <h2 className="text-lg font-semibold text-white">
                  Submission guidelines
                </h2>
              </OssCard>
              <div className="space-y-3">
                {GUIDELINES.map((g) => (
                  <OssCard key={g.title} variant="panel">
                    <div className="flex items-center gap-2 mb-2">
                      <g.icon
                        size={16}
                        className="text-yellow-400/90 shrink-0"
                      />
                      <h3 className="text-sm font-semibold text-neutral-200">
                        {g.title}
                      </h3>
                    </div>
                  
                    <ul className="space-y-1">
                      {g.points.map((p) => (
                        <li
                          key={p}
                          className="text-xs text-neutral-400 flex gap-2"
                        >
                          <span className="text-neutral-600">•</span>
                          <span>{p}</span>
                        </li>
                      ))}
                    </ul>
                  </OssCard>
                ))}
              </div>
            </aside>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
