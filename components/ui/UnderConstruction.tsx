"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Construction, ArrowLeft, Home } from "lucide-react";

interface UnderConstructionProps {
    pageName?: string;
    description?: string;
    showBackButton?: boolean;
}

export default function UnderConstruction({
    pageName = "This Page",
    description = "We're working hard to bring you something amazing. Check back soon!",
    showBackButton = true,
}: UnderConstructionProps) {
    const router = useRouter();

    return (
        <div className="min-h-screen bg-[#0E0F10] text-white flex flex-col items-center justify-center px-4 py-12">
            <div
                className="absolute inset-0 z-0 pointer-events-none opacity-30"
                style={{
                    backgroundImage: `
            repeating-linear-gradient(0deg, transparent, transparent 19px, rgba(75, 85, 99, 0.08) 19px, rgba(75, 85, 99, 0.08) 20px),
            repeating-linear-gradient(90deg, transparent, transparent 19px, rgba(75, 85, 99, 0.08) 19px, rgba(75, 85, 99, 0.08) 20px)
          `,
                    backgroundSize: "40px 40px",
                }}
            />

            <div className="relative z-10 max-w-2xl mx-auto text-center space-y-8 animate-fadeIn">
                <div className="flex justify-center mb-6">
                    <div className="relative">
                        <div className="absolute inset-0 bg-yellow-500/20 blur-2xl rounded-full animate-pulse" />
                        <div className="relative bg-yellow-500/10 border border-yellow-500/20 rounded-full p-6">
                            <Construction size={64} className="text-yellow-500" />
                        </div>
                    </div>
                </div>

                {/* Heading */}
                <div className="space-y-4">
                    <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight">
                        {pageName} is
                        <br />
                        <span className="text-yellow-500">Under Construction</span>
                    </h1>
                    <div className="flex items-center justify-center gap-2 text-neutral-400">
                        <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse" />
                        <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse [animation-delay:200ms]" />
                        <div className="w-2 h-2 bg-yellow-500 rounded-full animate-pulse [animation-delay:400ms]" />
                    </div>
                </div>

                <p className="text-neutral-400 text-base sm:text-lg leading-relaxed max-w-xl mx-auto">
                    {description}
                </p>

                <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
                    <Link
                        href="/home"
                        className="inline-flex items-center gap-2 px-6 py-3 bg-yellow-500 hover:bg-yellow-400 text-black font-bold rounded transition-colors shadow-lg"
                    >
                        <Home size={18} />
                        Go to Home
                    </Link>
                    {showBackButton && (
                        <button
                            onClick={() => router.back()}
                            className="inline-flex items-center gap-2 px-6 py-3 bg-neutral-800 hover:bg-neutral-700 hover:cursor-pointer text-white font-medium rounded transition-colors"
                        >
                            <ArrowLeft size={18} />
                            Go Back
                        </button>
                    )}
                </div>

                {/* Additional Info */}
                <div className="pt-8 border-t border-neutral-800">
                    <p className="text-neutral-500 text-sm">
                        Want to stay updated?{" "}
                        <Link href="https://x.com/ossium_inc" className="text-yellow-500 hover:underline">
                            Follow our progress
                        </Link>
                    </p>
                </div>
            </div>

            <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fadeIn {
          animation: fadeIn 0.6s ease-out;
        }
      `}</style>
        </div>
    );
}
