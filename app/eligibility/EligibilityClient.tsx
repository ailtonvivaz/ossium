"use client";

import { Github } from "@/components/brand-icons";
import Footer from "@/components/landing/Footer";
import Navbar from "@/components/landing/Navbar";
import OssCard from "@/components/ui/OssCard";
import { ArrowRight, BookOpen, Check, Code2, FileText, HeartHandshake, Info, Mail, Scale, Send, Sparkles, type LucideIcon } from "lucide-react";
import Link from "next/link";

type Criterion = {
  icon: LucideIcon;
  title: string;
  body: string;
  points: string[];
};

const CRITERIA: Criterion[] = [
  {
    icon: Scale,
    title: "Open Source License",
    body: "Your project must have a valid open source license.",
    points: [
      "Approved OSI (Open Source Initiative) license",
      "Clear LICENSE file in repository root",
      "Examples: MIT, Apache 2.0, GPL, BSD",
    ],
  },
  {
    icon: Github,
    title: "Active Development",
    body: "Project should show signs of active maintenance.",
    points: [
      "Recent commits (within last 6 months)",
      "Active issue/PR management",
      "Responsive to community contributions",
    ],
  },
  {
    icon: FileText,
    title: "Documentation",
    body: "Proper documentation helps users understand your project.",
    points: [
      "Comprehensive README.md file",
      "Installation and usage instructions",
      "Contributing guidelines (optional but recommended)",
    ],
  },
  {
    icon: BookOpen,
    title: "Public Repository",
    body: "Project must be publicly accessible.",
    points: [
      "Hosted on GitHub",
      "Public visibility (not private)",
      "Minimum 17 stars on GitHub",
      "No restricted access requirements",
    ],
  },
  {
    icon: Code2,
    title: "Code Quality",
    body: "Maintain good coding standards.",
    points: [
      "Clean, readable code structure",
      "No malicious or harmful code",
      "Follows best practices for the language/framework",
    ],
  },
  {
    icon: HeartHandshake,
    title: "Community Value",
    body: "Project should provide value to the community.",
    points: [
      "Solves a real problem or need",
      "Unique or improved solution",
      "Not a simple tutorial or learning project",
    ],
  },
];

const NOTES = [
  "Projects must adhere to community standards and codes of conduct",
  "Logo, name, and banner must not contain offensive or inappropriate content",
  "Projects must remain open source even after being listed on ossium.in",
  "Only main projects with proper icons will be considered",
];

function CriterionCard({
  item,
  index,
}: {
  item: Criterion;
  index: number;
}) {
  const Icon = item.icon;
  return (
    <OssCard
      variant="panel"
      className="h-full flex flex-col gap-3 hover:bg-[#1A1A1A]"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-neutral-700/60 bg-[#0E0F10] text-yellow-400/90">
          <Icon size={18} aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-[10px] font-medium uppercase tracking-wider text-neutral-500">
            Criterion {index + 1}
          </p>
          <h2 className="text-base font-semibold text-white leading-snug">
            {item.title}
          </h2>
        </div>
      </div>
      <p className="text-sm text-neutral-500 leading-relaxed">{item.body}</p>
      <ul className="mt-auto space-y-2 pt-1">
        {item.points.map((point) => (
          <li
            key={point}
            className="flex gap-2 text-sm text-neutral-300 leading-snug"
          >
            <Check
              size={14}
              className="text-emerald-400/90 shrink-0 mt-0.5"
              aria-hidden
            />
            <span>{point}</span>
          </li>
        ))}
      </ul>
    </OssCard>
  );
}

export default function EligibilityClient() {
  return (
    <div className="min-h-screen bg-[#0E0F10] text-white flex flex-col">
      <Navbar />
      <main className="flex-1 pt-24 pb-16 sm:pb-20">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <header className="mb-10 sm:mb-12 max-w-3xl">
            <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-yellow-400/90 mb-4">
              <Sparkles size={14} className="shrink-0" aria-hidden />
              Listing criteria
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight mb-4">
              OSS Eligibility Criteria
            </h1>
            <p className="text-neutral-400 text-base sm:text-lg leading-relaxed">
              Requirements for adding your open source project to ossium.in.
              Meet these guidelines and{" "}
              <Link
                href="/submit-oss"
                className="text-yellow-400/90 hover:text-yellow-300 underline underline-offset-2"
              >
                submit your project
              </Link>{" "}
              for review.
            </p>
          </header>

          <section
            aria-label="Eligibility criteria"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5 mb-6 md:mb-8"
          >
            {CRITERIA.map((item, i) => (
              <CriterionCard key={item.title} item={item} index={i} />
            ))}
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-5 gap-4 md:gap-5">
            <OssCard variant="panel" className="lg:col-span-3">
              <div className="flex items-center gap-2 mb-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-neutral-700/60 bg-[#0E0F10] text-sky-400/90">
                  <Info size={18} aria-hidden />
                </span>
                <h2 className="text-base font-semibold text-white">
                  Additional notes
                </h2>
              </div>
              <ul className="space-y-2.5">
                {NOTES.map((note) => (
                  <li
                    key={note}
                    className="flex gap-2 text-sm text-neutral-300 leading-snug"
                  >
                    <Check
                      size={14}
                      className="text-sky-400/80 shrink-0 mt-0.5"
                      aria-hidden
                    />
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </OssCard>

            <OssCard
              variant="panel"
              className="lg:col-span-2 flex flex-col gap-4 hover:bg-[#1A1A1A]"
            >
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
                  <Send size={18} aria-hidden />
                </span>
                <h2 className="text-base font-semibold text-white">
                  Ready to list?
                </h2>
              </div>
              <p className="text-sm text-neutral-400 leading-relaxed">
                If your project meets the criteria above, submit it for review.
                We only list main projects with proper icons.
              </p>
              <Link
                href="/submit-oss"
                className="inline-flex items-center justify-center gap-2 w-full px-5 py-2.5 rounded-md bg-[#006239] text-white text-sm font-medium hover:bg-[#006239db] transition border border-[#3ecf8e4d] mt-auto"
              >
                Submit your project
                <ArrowRight size={16} aria-hidden />
              </Link>
              <p className="text-xs text-neutral-500 flex items-center gap-1.5 flex-wrap">
                <Mail size={12} className="shrink-0" aria-hidden />
                Questions?{" "}
                <Link
                  href="mailto:help@ossium.in"
                  className="text-neutral-400 hover:text-white underline underline-offset-2"
                >
                  help@ossium.in
                </Link>
              </p>
            </OssCard>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
