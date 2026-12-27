"use client";

/**
 * Browser-friendly typing indicator (same visual language as @remocn/typing-indicator).
 * The registry version depends on Remotion's useCurrentFrame — CSS keeps it working
 * in a normal Next.js chat UI without a video player.
 */

export interface TypingIndicatorProps {
  /** Number of bouncing dots (default 3) */
  dotCount?: number;
  /** Dot color — defaults to currentColor */
  color?: string;
  /** Dot diameter in px (default 7) */
  size?: number;
  /** Gap between dots in px (default 5) */
  gap?: number;
  /** Bounce amplitude in px (default 4) */
  amplitude?: number;
  className?: string;
}

export function TypingIndicator({
  dotCount = 3,
  color = "currentColor",
  size = 7,
  gap = 5,
  amplitude = 4,
  className,
}: TypingIndicatorProps) {
  return (
    <div
      className={className}
      role="status"
      aria-label="Typing"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap,
        height: size + amplitude * 2,
        color,
      }}
    >
      {Array.from({ length: dotCount }, (_, i) => (
        <span
          key={i}
          style={{
            display: "inline-block",
            width: size,
            height: size,
            borderRadius: "50%",
            background: "currentColor",
            animation: "ossium-typing-bounce 1.15s ease-in-out infinite",
            animationDelay: `${i * 0.16}s`,
            // amplitude as CSS variable for keyframes
            ["--typing-amp" as string]: `${amplitude}px`,
          }}
        />
      ))}
    </div>
  );
}
