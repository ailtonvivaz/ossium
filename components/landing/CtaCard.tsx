import Container, { SECTION_Y } from "@/components/ui/Container";
import DashedFrame from "@/components/landing/DashedFrame";
import SectionHeading from "@/components/landing/SectionHeading";
import Image from "next/image";
import Link from "next/link";

export default function CtaCard() {
  return (
    <section className="relative overflow-visible">
      <Container className={`relative ${SECTION_Y}`}>
        <div className="flex flex-col items-center text-center mb-6 sm:mb-8">
          <SectionHeading label="Get started" />
        </div>

        <DashedFrame
          className="overflow-visible"
          contentClassName="bg-[#0a0b0c]/60"
        >
          <div className="relative grid lg:grid-cols-[1.05fr_0.95fr]">
            {/* Left — copy */}
            <div className="relative z-10 flex flex-col justify-center px-6 py-12 sm:px-10 sm:py-16 md:px-12">
              <h2 className="text-[28px] sm:text-[30px] md:text-[32px] font-bold tracking-tight leading-tight text-[#E5E5E5]">
                Stand out in a crowded job market.
              </h2>

              <p className="mt-4 max-w-md text-sm sm:text-[15px] leading-relaxed text-neutral-400">
                Contribute to open source, build a portfolio that speaks louder
                than a resume, and show employers what you can actually do.
              </p>

              <div className="mt-8 flex flex-row flex-wrap items-center gap-2.5 sm:gap-3">
                <Link
                  href="/auth"
                  className="inline-flex h-8 sm:h-9 w-auto items-center justify-center rounded-full bg-[#E5E5E5] px-3.5 sm:px-5 text-xs sm:text-[13px] font-semibold text-black transition-colors duration-200 hover:bg-neutral-100"
                >
                  Log In
                </Link>
                <Link
                  href="/home"
                  className="inline-flex h-8 sm:h-9 w-auto items-center justify-center rounded-full bg-[#242424] px-3.5 sm:px-5 text-xs sm:text-[13px] font-medium text-[#E5E5E5] transition-colors duration-200 hover:bg-[#2e2e2e]"
                >
                  Discover Open Source Projects
                </Link>
              </div>
            </div>

            {/* Right — decorative graphic, blended into the card bg */}
            <div className="relative hidden min-h-[320px] overflow-hidden lg:block">
              <Image
                src="/cta-card-bg.webp"
                alt=""
                fill
                sizes="(min-width: 1024px) 44vw, 0vw"
                className="absolute object-cover object-[right_center] opacity-[0.85] brightness-[0.85] contrast-[1.1] saturate-[0.9]"
              />
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 z-[2]"
                style={{
                  background:
                    "linear-gradient(to right, #0c0d0e 0%, #0c0d0e 15%, transparent 55%)",
                }}
              />
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 z-[2]"
                style={{
                  background:
                    "radial-gradient(ellipse at left, #0c0d0e 0%, transparent 60%)",
                }}
              />
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 z-[2]"
                style={{ boxShadow: "inset 0 0 60px 30px #0c0d0e" }}
              />
              <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 top-0 z-[2] h-16 bg-gradient-to-b from-[#0c0d0e]/70 to-transparent"
              />
              <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-16 bg-gradient-to-t from-[#0c0d0e]/70 to-transparent"
              />
            </div>
          </div>
        </DashedFrame>
      </Container>
    </section>
  );
}
