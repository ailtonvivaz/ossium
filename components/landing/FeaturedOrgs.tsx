"use client";

import Container from "@/components/ui/Container";
import { ExternalLink } from "lucide-react";
import Image from "next/image";

interface FeaturedOrg {
  name: string;
  description: string;
  url: string;
  logo?: string;
  banner?: string;
}

const featuredOrgs: FeaturedOrg[] = [
  {
    name: "Repolyze",
    description: "Understand Any Codebase In Seconds, Not in Hours.",
    url: "https://repolyze.mxcorp.in/?ref=ossium.in",
    logo: "https://repolyze.mxcorp.in/icon.svg",
    banner: "https://repolyze.mxcorp.in/icon.svg",
  },
  {
    name: "Mx Icons",
    description: "Open-source icon library for React.",
    url: "https://mxicons.mxcorp.in/?ref=ossium.in",
    logo: "https://mxicons.vercel.app/mx-icons.png",
    banner: "https://mxicons.vercel.app/mx-icons.png",
  },
];

export default function FeaturedOrgs() {
  const cardShadow = {
    border: "none",
    borderRadius: "6px",
    boxShadow:
      "0 32px 64px -16px #0006, 0 16px 32px -8px #0006, 0 8px 16px -4px #0004, 0 4px 8px -2px #0004, 0 -8px 16px -1px #0003, 0 2px 4px -1px #0004, 0 0 0 1px #000, inset 0 0 0 1px #ffffff14, inset 0 1px #fff3",
  };

  return (
    <main
      id="featured"
      className="relative w-full bg-[#0E0F10] text-[#E5E5E5] overflow-hidden"
    >
      <section className="relative w-full py-8 sm:py-12 md:py-16">
        <Container className="flex flex-col gap-5">
          <div className="relative z-10 flex flex-col gap-3 items-center text-center max-w-3xl mx-auto">
            <span
              className="px-3 py-1 text-[11px] uppercase tracking-[0.28em] text-yellow-300/90"
              style={cardShadow}
            >
              <span className="text-xs">$</span> Promoted organizations
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-semibold leading-tight">
              Promoted organizations &amp; projects
            </h2>
            <p className="text-neutral-400 max-w-2xl text-xs sm:text-sm">
              Paid promotions for organizations and projects looking to reach the OSS community.
            </p>
          </div>

          {/* ONE CARD containing all featured orgs */}
          <div
            className="relative z-10 border border-white/10 bg-[#0E0F10] p-4 sm:p-5 flex flex-col gap-3 w-full"
            style={cardShadow}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {featuredOrgs.map((org) => {
                const visual = org.banner || org.logo;
                return (
                  <a
                    key={org.name}
                    href={org.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group block rounded-[4px] hover:bg-white/[0.015] transition-colors"
                  >
                    {/* Banner / Logo header (compact preview like allshadcn.com) */}
                    <div className="relative h-14 sm:h-[56px] w-full overflow-hidden rounded-[4px] bg-[#0A0B0C] flex items-center justify-center border border-white/5">
                      {visual ? (
                        <Image
                          src={visual}
                          alt={org.name}
                          width={140}
                          height={36}
                          className="max-h-[78%] w-auto object-contain opacity-90 group-hover:opacity-100 transition"
                          unoptimized
                        />
                      ) : (
                        <span className="text-[10px] text-neutral-500">{org.name}</span>
                      )}
                      <ExternalLink className="absolute top-1.5 right-1.5 h-3 w-3 text-neutral-500 group-hover:text-neutral-300" />
                    </div>

                    {/* name + desc */}
                    <div className="mt-2 px-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-sm text-[#E5E5E5] group-hover:text-yellow-300 transition truncate">
                          {org.name}
                        </span>
                        <span className="text-[10px] text-neutral-500 group-hover:text-neutral-400">↗</span>
                      </div>
                      <p className="text-[11px] text-neutral-400 leading-snug line-clamp-1 mt-0.5 pr-1">
                        {org.description}
                      </p>
                    </div>
                  </a>
                );
              })}
            </div>

            <div className="pt-1 text-[10px] text-center text-neutral-500">
              Want to promote your org?{" "}
              <a
                href="mailto:help@ossium.in"
                className="text-yellow-300/80 hover:text-yellow-300 underline underline-offset-1"
              >
                Contact us
              </a>
            </div>
          </div>
        </Container>
      </section>
    </main>
  );
}
