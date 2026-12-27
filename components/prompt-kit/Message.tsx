"use client"

import React from "react"
import { cn } from "@/lib/utils"
import Image from "next/image"
import { Copy, Check } from "lucide-react"
import { useState } from "react"

export function Message({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex gap-3", className)}>
      {children}
    </div>
  )
}

export function MessageAvatar({ src, alt, className }: { src: string; alt: string; className?: string }) {
  return (
    <div className={cn("w-8 h-8 rounded-full overflow-hidden shrink-0", className)}>
      <Image src={src} alt={alt} width={32} height={32} className="w-full h-full object-cover" />
    </div>
  )
}

export function MessageContent({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      {children}
    </div>
  )
}

export function MessageActions({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center gap-1 mt-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-150", className)}>
      {children}
    </div>
  )
}

export function CopyButton({ text, className }: { text: string; className?: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch { /* noop */ }
  }

  return (
    <button
      onClick={handleCopy}
      className={cn("p-1.5 rounded-md hover:bg-neutral-800 text-neutral-500 hover:text-neutral-300 transition-colors", className)}
      title="Copy"
    >
      {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
    </button>
  )
}
