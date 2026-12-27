"use client";

import {
  Calendar,
  Clock,
  DollarSign,
  ExternalLink,
  CodeXml,
  MapPin,
} from "lucide-react";
import Image from "next/image";
import { useMemo, useState } from "react";
import ossPrograms, { OSSProgram } from "@/lib/data/oss-programs";
import { ossCardBanner } from "@/lib/theme/card-styles";

export default function OssProgramsClient() {
  const [search, setSearch] = useState("");

  // Efficient filtering
  const filteredPrograms = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return ossPrograms;
    return ossPrograms.filter((p) => {
      return (
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.region.toLowerCase().includes(q) ||
        p.when.toLowerCase().includes(q) ||
        (p.stipend && p.stipend.toLowerCase().includes(q))
      );
    });
  }, [search]);

  return (
    <div className="relative w-full min-h-full bg-[#0E0F10] p-4 sm:p-6 lg:p-8 z-10 overflow-x-hidden">
      {/* Header + Search */}
      <div className="flex flex-col gap-5 w-full z-10 mb-8">
        <div className="flex flex-col gap-5 w-full">
          <div className="text-2xl flex items-center gap-2 sm:text-3xl md:text-4xl lg:text-4xl font-medium leading-[100%]">
            <CodeXml className="w-8 h-8 text-neutral-400" />
            <span>OSS Programs</span>
          </div>

          {/* Search bar - matches other pages exactly */}
          <div className="relative w-full max-w-88">
            <svg
              className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 font-medium text-neutral-500 pointer-events-none"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z"
              />
            </svg>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search programs, regions, stipend..."
              aria-label="Search OSS programs"
              className="pl-8 pr-2 py-1 w-full text-sm text-neutral-500 tracking-tight border-2 bg-transparent focus:outline-none focus:ring-1 transition"
              style={{
                borderImage:
                  "conic-gradient(#d4d4d4 0deg, #171717 90deg, #d4d4d4 180deg, #171717 270deg, #d4d4d4 360deg) 1",
              }}
            />
          </div>
        </div>

        {!search && (
          <div className="text-sm text-neutral-400">
            {ossPrograms.length} programs • Open source internships &amp;
            mentorships
          </div>
        )}
        {search && filteredPrograms.length > 0 && (
          <div className="text-sm text-neutral-400">
            {filteredPrograms.length} result
            {filteredPrograms.length !== 1 ? "s" : ""} for &ldquo;{search}
            &rdquo;
          </div>
        )}
      </div>

      {/* Programs Grid */}
      {filteredPrograms.length === 0 ? (
        <div className="text-center py-16 bg-[#181819] backdrop-blur-sm border border-neutral-800/50 rounded">
          <CodeXml className="w-12 h-12 mx-auto mb-4 text-neutral-600" />
          <p className="text-neutral-400 font-medium text-base mb-2">
            No programs found
          </p>
          <p className="text-sm text-neutral-500">Try adjusting your search</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 min-[1700px]:grid-cols-4 gap-4 md:gap-6">
          {filteredPrograms.map((program) => (
            <ProgramCard key={program.id} program={program} />
          ))}
        </div>
      )}
    </div>
  );
}

function ProgramCard({ program }: { program: OSSProgram }) {
  return (
    <div className={ossCardBanner}>
      {/* Banner + Logo Overlay (social profile style) */}
      <div className="relative h-[108px] sm:h-[116px] md:h-[130px] lg:h-[140px] w-full bg-neutral-900 shrink-0">
        <Image
          src={program.banner}
          alt={`${program.name} banner`}
          fill
          className="object-cover"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        />
        {/* Dark gradient at bottom of banner for logo readability */}
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/70 to-transparent" />

        {/* Logo - bottom left, overlapping banner (profile style) */}
        <div className="absolute -bottom-7 left-4 w-14 h-14 sm:w-16 sm:h-16 rounded-lg overflow-hidden border-[3px] border-[#0E0F10] bg-[#0E0F10] shadow-lg ring-1 ring-neutral-800/50">
          <Image
            src={program.logo}
            alt={`${program.name} logo`}
            fill
            className="object-contain p-0 bg-transparent"
            sizes="64px"
          />
        </div>
      </div>

      {/* Content below banner (offset for logo) */}
      <div className="flex-1 flex flex-col pt-9 sm:pt-10 px-4 pb-4 gap-3">
        {/* Name - now the link with icon */}
        <a
          href={program.website}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-white text-[15px] sm:text-base leading-tight pr-1 hover:text-neutral-100 transition-colors inline-flex items-center gap-1.5 group/name"
        >
          {program.name}
          <ExternalLink className="w-3.5 h-3.5 text-neutral-500 group-hover/name:text-neutral-300 shrink-0 transition-colors" />
        </a>

        <p className="text-xs sm:text-[13px] text-neutral-400 leading-snug line-clamp-3">
          {program.description}
        </p>

        {/* Meta info - profile style chips (anchored at bottom) */}
        <div className="flex flex-wrap gap-1.5 mt-auto pt-1">
          <div className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded bg-neutral-800/70 text-neutral-300 border border-neutral-700/40">
            <MapPin className="w-3 h-3" />
            <span>{program.region}</span>
          </div>
          <div className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded bg-neutral-800/70 text-neutral-300 border border-neutral-700/40">
            <Clock className="w-3 h-3" />
            <span>{program.duration}</span>
          </div>
          {program.stipend && (
            <div className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded bg-neutral-800/70 text-neutral-300 border border-neutral-700/40">
              <DollarSign className="w-3 h-3" />
              <span>{program.stipend}</span>
            </div>
          )}
          <div className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded bg-neutral-800/70 text-neutral-300 border border-neutral-700/40">
            <Calendar className="w-3 h-3" />
            <span>{program.when}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
