"use client";

import { Twitter } from "@/components/brand-icons";
import Link from "next/link";


export default function TwitterButton() {
  return (
    <Link
      href="https://x.com/ossium_inc"
      target="_blank"
      rel="noopener noreferrer"
      className="group relative flex items-center justify-center gap-2 w-fit max-w-full sm:max-w-[16rem] whitespace-nowrap border border-white/10 px-3 py-2 text-xs sm:text-sm text-white/90 font-mono rounded-md transition-all duration-700 ease-out overflow-hidden"
    >
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-out pointer-events-none z-0" />

      <div className="flex items-center gap-1.5 z-10">
        <Twitter
          className="w-3.5 h-3.5 text-white/40 group-hover:text-sky-400 transition duration-300"
          strokeWidth={2}
        />
        <span className="tracking-tight transition group-hover:text-white">
          follow on twitter
        </span>
      </div>
    </Link>
  );
}