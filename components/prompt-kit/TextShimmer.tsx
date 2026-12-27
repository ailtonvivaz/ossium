"use client"

export type TextShimmerProps = {
  duration?: number
  spread?: number
  children: React.ReactNode
  className?: string
}

export function TextShimmer({
  duration = 4,
  spread = 20,
  children,
  className = "",
}: TextShimmerProps) {
  const dynamicSpread = Math.min(Math.max(spread, 5), 45)

  return (
    <span
      className={`bg-size-[200%_auto] bg-clip-text font-medium text-transparent animate-[shimmer_4s_infinite_linear] ${className}`}
      style={{
        backgroundImage: `linear-gradient(to right, var(--muted-foreground, #737373) ${50 - dynamicSpread}%, var(--foreground, #fafafa) 50%, var(--muted-foreground, #737373) ${50 + dynamicSpread}%)`,
        animationDuration: `${duration}s`,
      }}
    >
      {children}
    </span>
  )
}
