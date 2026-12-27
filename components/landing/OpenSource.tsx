import { Github } from "@/components/brand-icons";
import DashedFrame, {
  DashedEdge,
} from "@/components/landing/DashedFrame";
import SectionHeading from "@/components/landing/SectionHeading";
import Container, { SECTION_Y } from "@/components/ui/Container";
import { OSS_CONTRIBUTING_URL, OSS_REPO_URL } from "@/lib/constants";
import { Star } from "lucide-react";

const quickStart: [string, string][] = [
  ["git clone", "https://github.com/ig-imanish/ossium.git"],
  ["cd", "ossium"],
  ["pnpm", "install"],
  ["pnpm", "dev"],
];

export default function OpenSource() {
  return (
    <section
      id="open-source"
      aria-labelledby="open-source-heading"
      className="relative w-full overflow-hidden bg-transparent text-[#E5E5E5]"
    >
      <Container className={`relative ${SECTION_Y}`}>
        <div className="flex flex-col items-center text-center mb-8 sm:mb-10">
          <SectionHeading label="Open source" />
          <h2
            id="open-source-heading"
            className="text-balance text-3xl sm:text-4xl md:text-[2.75rem] font-bold tracking-tight leading-[1.15] max-w-3xl text-white"
            style={{ textWrap: "balance" }}
          >
            Ossium is <span className="text-[#09AE5B]">open source</span>
          </h2>
          <p className="mt-3 text-sm text-neutral-500 max-w-md font-normal">
            Read the source on GitHub. Issues and pull requests are welcome.
          </p>
        </div>

        <DashedFrame
          className="overflow-visible"
          contentClassName="bg-[#0a0b0c]/60"
        >
          <div className="relative grid xl:grid-cols-[1.05fr_0.95fr]">
            {/* Left — copy */}
            <div className="relative z-10 flex flex-col justify-center px-6 py-10 sm:px-10 sm:py-12 md:px-12">
              <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[#3a3a3a] bg-[#0e0f10] px-3 py-1 text-xs font-medium text-neutral-300">
                <Github className="h-3.5 w-3.5 shrink-0" aria-hidden />
                <span className="font-mono">ig-imanish/ossium</span>
              </span>

              <h3 className="mt-5 max-w-lg text-[22px] sm:text-2xl md:text-[26px] font-semibold tracking-tight leading-tight text-[#E5E5E5]">
                Built in public.
              </h3>

              <p className="mt-4 max-w-md text-sm sm:text-[15px] leading-relaxed text-neutral-400">
                Ossium is open source under the MIT license. If it helped you
                find a project or an issue, give the repo a star. You can also
                open an issue or send a pull request.
              </p>

              <div className="mt-8 flex flex-row flex-wrap items-center gap-2.5 sm:gap-3">
                <a
                  href={OSS_REPO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 sm:h-9 w-auto items-center justify-center gap-1.5 rounded-full bg-[#E5E5E5] px-3.5 sm:px-5 text-xs sm:text-[13px] font-semibold text-black transition-colors duration-200 hover:bg-neutral-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0E0F10]"
                >
                  <Star
                    className="h-3.5 w-3.5 shrink-0"
                    strokeWidth={2}
                    aria-hidden
                  />
                  Star on GitHub
                </a>
                <a
                  href={OSS_CONTRIBUTING_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 sm:h-9 w-auto items-center justify-center rounded-full bg-[#242424] px-3.5 sm:px-5 text-xs sm:text-[13px] font-medium text-[#E5E5E5] transition-colors duration-200 hover:bg-[#2e2e2e] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0E0F10]"
                >
                  Start contributing
                </a>
              </div>
            </div>

            {/* Right — quickstart terminal */}
            <div className="relative hidden min-h-[320px] items-center px-6 py-10 sm:px-10 xl:flex">
              <DashedEdge side="left" className="hidden xl:block" />
              <div className="w-full max-w-md">
                <div className="overflow-hidden rounded-lg border border-[#2a2a2a] bg-[#0E0F10]">
                  <div className="flex items-center justify-between gap-3 border-b border-[#2a2a2a] px-4 py-2.5">
                    <span className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">
                      Quick start
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-neutral-500">
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-[#09AE5B]"
                        aria-hidden
                      />
                      MIT
                    </span>
                  </div>
                  <div className="px-4 py-4 font-mono text-[12px] leading-6 text-neutral-300">
                    {quickStart.map(([cmd, arg]) => (
                      <p
                        key={`${cmd}-${arg}`}
                        className="whitespace-pre-wrap break-words"
                      >
                        <span className="select-none text-[#09AE5B]">$ </span>
                        <span className="text-white">{cmd}</span>{" "}
                        <span className="text-neutral-400">{arg}</span>
                      </p>
                    ))}
                  </div>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-neutral-500">
                  Setup details and environment variables are in the README.
                </p>
              </div>
            </div>
          </div>
        </DashedFrame>
      </Container>
    </section>
  );
}
