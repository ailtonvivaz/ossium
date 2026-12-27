"use client";

import { useEffect, useId, useRef, useState } from "react";
import OssCard from "@/components/ui/OssCard";
import { cn } from "@/lib/utils";

interface MermaidDiagramProps {
  code: string;
  title?: string;
  className?: string;
}

export function MermaidDiagram({ code, title, className }: MermaidDiagramProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const reactId = useId().replace(/:/g, "");

  useEffect(() => {
    let cancelled = false;

    async function render() {
      if (!code || !containerRef.current) return;
      setLoading(true);
      setError(null);

      try {
        const mermaid = (await import("mermaid")).default;
        mermaid.initialize({
          startOnLoad: false,
          theme: "dark",
          securityLevel: "loose",
          fontFamily: "ui-sans-serif, system-ui, sans-serif",
        });

        // Unescape JSON-escaped newlines if present
        const normalized = code.replace(/\\n/g, "\n");
        const id = `mermaid-${reactId}-${Date.now()}`;
        const { svg } = await mermaid.render(id, normalized);

        if (!cancelled && containerRef.current) {
          containerRef.current.innerHTML = svg;
          setLoading(false);
        }
      } catch (err) {
        console.error("Mermaid render error:", err);
        if (!cancelled) {
          setError("Could not render diagram");
          setLoading(false);
        }
      }
    }

    render();
    return () => {
      cancelled = true;
    };
  }, [code, reactId]);

  return (
    <OssCard className={cn("p-3 sm:p-5 min-w-0 w-full overflow-hidden", className)}>
      {title && (
        <h3 className="text-sm font-semibold text-white mb-3">{title}</h3>
      )}
      {loading && (
        <div className="h-40 flex items-center justify-center text-xs text-neutral-500">
          Rendering diagram…
        </div>
      )}
      {error && (
        <div className="h-24 flex items-center justify-center text-xs text-red-400">
          {error}
        </div>
      )}
      <div
        ref={containerRef}
        className={cn(
          "overflow-x-auto max-w-full mermaid-container",
          "[&_svg]:max-w-full [&_svg]:h-auto",
          (loading || error) && "hidden",
        )}
      />
    </OssCard>
  );
}
