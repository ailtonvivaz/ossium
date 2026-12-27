"use client";

import Container, { SECTION_Y } from "@/components/ui/Container";
import DashedFrame, { DashedRule } from "@/components/landing/DashedFrame";
import SectionHeading from "@/components/landing/SectionHeading";
import { OSS_REPO_URL } from "@/lib/constants";
import { ChevronDown } from "lucide-react";
import { useState, type ReactNode } from "react";

const DISCORD_URL = "https://discord.gg/5p4PeZ37H";

const faqs: { question: string; answer: ReactNode }[] = [
  {
    question: "What is Ossium?",
    answer:
      "Ossium is a platform built to help developers discover and contribute to meaningful open source projects. It features curated feeds, powerful search and filters, a GSoC-focused discovery, issue exploration (especially good-first-issues), bounties, programs, and a community forum to share experiences and get help.",
  },
  {
    question: "How can I find open source projects to contribute to?",
    answer:
      "Start on the Home page for trending and recommended projects. Use the powerful search and filters (by language, topics, stars, recency, etc.). The Issues page highlights beginner-friendly issues tagged 'good first issue' or 'help wanted'.",
  },
  {
    question: "Is Ossium really free?",
    answer:
      "Yes. Ossium is free to use. You don't need an account to explore projects; sign in for personalized features.",
  },
  {
    question: "Is Ossium open source?",
    answer: (
      <>
        Yes. Ossium is open source under the MIT license. You can read the code,
        report issues, and contribute on{" "}
        <a
          href={OSS_REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="text-neutral-200 underline underline-offset-2 hover:text-white"
        >
          GitHub
        </a>
        . If Ossium is useful to you, give the repository a star.
      </>
    ),
  },
  {
    question: "How does Ossium rank or recommend projects?",
    answer:
      "We combine GitHub metrics (stars, recent activity, forks), contribution opportunities, freshness, and community signals. The goal is to surface high-quality, active projects—especially those welcoming new contributors—rather than just the most popular ones.",
  },
  {
    question: "Can I add my own open source project to Ossium?",
    answer:
      "Yes! Go to the Eligibility page, review the guidelines, and submit your project. We manually review submissions for quality and active maintenance before listing them so the platform stays valuable for everyone.",
  },
  {
    question: "How do I get started with contributing to open source?",
    answer:
      "1. Browse the Home feed and Issues page to find projects and tasks that match your skills. 2. Open work on GitHub and use GitHub’s notifications for your PRs and issues. 3. Join the Community Forum to ask questions. Start small—documentation fixes, bug reports, or small features are great first steps.",
  },
  {
    question: "How can I suggest new features or improvements?",
    answer:
      "The best way is to post in the Community Forum—the community can discuss and upvote ideas. You can also email help@ossium.in. We review suggestions and prioritize the most requested and impactful ones.",
  },
  {
    question: "Is there a community for developers to join?",
    answer: (
      <>
        Yes! Join our Discord community to connect with fellow developers, share
        projects, ask questions, and collaborate on open source. Hop in at{" "}
        <a
          href={DISCORD_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="text-neutral-200 underline underline-offset-2 hover:text-white"
        >
          discord.gg/5p4PeZ37H
        </a>
        . You can also share experiences and get help in the Community Forum on
        Ossium.
      </>
    ),
  },
];

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const toggle = (i: number) => setOpenIndex(openIndex === i ? null : i);

  return (
    <section className="relative overflow-visible bg-transparent">
      <Container className={`relative ${SECTION_Y}`}>
        <div className="flex flex-col items-center text-center mb-10 sm:mb-12">
          <SectionHeading label="FAQ" />
          <h2 className="text-3xl sm:text-4xl font-bold text-white">
            Frequently Asked Questions
          </h2>
          <p className="mt-3 text-sm text-neutral-400 max-w-xl mx-auto font-normal">
            Common questions about Ossium. Need more help?{" "}
            <a
              href="/contact"
              className="text-neutral-300 underline underline-offset-2 hover:text-white"
            >
              Contact us
            </a>
            .
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
          {faqs.map((faq, i) => {
            const isOpen = openIndex === i;
            return (
              <DashedFrame key={faq.question}>
                <div
                  className="p-4 sm:p-5 cursor-pointer transition-colors hover:bg-white/[0.02] active:scale-[0.995]"
                  onClick={() => toggle(i)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      toggle(i);
                    }
                  }}
                  aria-expanded={isOpen}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm sm:text-[15px] font-semibold text-white leading-snug pr-2">
                        {faq.question}
                      </p>
                    </div>
                    <ChevronDown
                      size={14}
                      className={`text-neutral-500 shrink-0 mt-0.5 transition-transform duration-300 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                      aria-hidden
                    />
                  </div>

                  <div
                    className={`overflow-hidden transition-[max-height,opacity] duration-300 ease-out ${
                      isOpen ? "max-h-[500px] opacity-100" : "max-h-0 opacity-0"
                    }`}
                  >
                    <DashedRule className="mt-3 mb-3" />
                    <p className="text-sm font-normal text-neutral-400 leading-relaxed">
                      {faq.answer}
                    </p>
                  </div>
                </div>
              </DashedFrame>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
