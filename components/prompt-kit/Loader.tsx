"use client"

export interface LoaderProps {
  variant?: "wave" | "dots" | "typing" | "circular" | "pulse"
  size?: "sm" | "md" | "lg"
  className?: string
}

export function WaveLoader({ className }: { className?: string }) {
  return (
    <div className={`flex items-center gap-0.5 h-5 ${className || ""}`}>
      {[8, 12, 16, 12, 8].map((h, i) => (
        <div
          key={i}
          className="w-0.5 bg-violet-400 rounded-full animate-[wave_1s_ease-in-out_infinite]"
          style={{
            animationDelay: `${i * 100}ms`,
            height: `${h}px`,
          }}
        />
      ))}
    </div>
  )
}

export function DotsLoader({ className }: { className?: string }) {
  return (
    <div className={`flex items-center gap-1.5 h-5 ${className || ""}`}>
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="w-2 h-2 bg-violet-400 rounded-full animate-[bounce-dots_1.4s_ease-in-out_infinite]"
          style={{ animationDelay: `${i * 160}ms` }}
        />
      ))}
    </div>
  )
}

function Loader({ variant = "wave", className }: LoaderProps) {
  switch (variant) {
    case "wave":
      return <WaveLoader className={className} />
    case "dots":
      return <DotsLoader className={className} />
    default:
      return <WaveLoader className={className} />
  }
}

export { Loader }
