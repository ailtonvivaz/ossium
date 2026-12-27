"use client"

import { useState } from "react"
import Image from "next/image"

export type SourceChipProps = {
  href: string
  title: string
  description?: string
  className?: string
}

export function SourceChip({
  href,
  title,
  description,
  className,
}: SourceChipProps) {
  const [hovered, setHovered] = useState(false)
  let domain = ""
  try {
    domain = new URL(href).hostname.replace("www.", "")
  } catch {
    domain = href
  }

  return (
    <div
      className="relative inline-block"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-neutral-800/60 border border-neutral-700/40 text-xs text-neutral-300 hover:text-white hover:border-neutral-600/60 hover:bg-neutral-800 transition-all duration-150 no-underline ${className || ""}`}
      >
        <Image
          src={`https://www.google.com/s2/favicons?sz=64&domain_url=${encodeURIComponent(href)}`}
          alt=""
          width={12}
          height={12}
          unoptimized
          className="size-3 rounded-full shrink-0"
        />
        <span className="truncate max-w-[120px]">{title || domain}</span>
      </a>
      {hovered && description && (
        <div className="absolute bottom-full left-0 mb-2 w-72 p-3 bg-[#1a1b1e] border border-neutral-700/50 rounded-lg shadow-xl z-50 pointer-events-none">
          <div className="flex items-center gap-1.5 mb-1.5">
            <Image
              src={`https://www.google.com/s2/favicons?sz=64&domain_url=${encodeURIComponent(href)}`}
              alt=""
              width={14}
              height={14}
              unoptimized
              className="size-3.5 rounded-full"
            />
            <span className="text-xs text-neutral-400">{domain}</span>
          </div>
          <p className="text-xs text-neutral-300 font-medium mb-1">{title}</p>
          <p className="text-[11px] text-neutral-500 line-clamp-2">{description}</p>
        </div>
      )}
    </div>
  )
}
