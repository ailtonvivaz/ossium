import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import Link from "next/link";

export default function AboutClient() {
    return (
        <div className="min-h-screen bg-[#0E0F10] text-white flex flex-col">
            <Navbar />
            <main className="flex-1 w-full max-w-4xl mx-auto py-12 px-4 sm:px-6 pt-24">
                <h1 className="text-3xl font-bold mb-2">About Ossium</h1>
                <p className="text-sm text-neutral-400 mb-8">
                    Transparent info about who we are and what we build.
                </p>

                <section className="space-y-4 text-neutral-200 leading-relaxed">
                    <p>
                        <strong className="text-white">Ossium</strong> is a platform for
                        open source contributors. We help developers discover quality
                        projects, find good first issues, explore GSoC organizations and
                        OSS programs, and grow through community features like the forum
                        and resources.
                    </p>

                    <h2 className="text-xl font-semibold mt-8 text-white">Our mission</h2>
                    <p>
                        Contributing to open source should not mean losing context across
                        dozens of GitHub tabs. Ossium brings discovery and opportunity
                        browsing into a single workflow—with a free core that does not
                        require login for most exploration features.
                    </p>

                    <h2 className="text-xl font-semibold mt-8 text-white">Who built Ossium</h2>
                    <p>
                        Ossium was founded and is primarily developed by{" "}
                        <strong className="text-white">Manish Kumar</strong>. It is a
                        founder-built product (not an official GitHub or Google product).
                        Day-to-day product, engineering, and support are led by the founder
                        with feedback from the community.
                    </p>
                    <ul className="list-disc pl-5 space-y-2">
                        <li>
                            Product:{" "}
                            <Link href="/" className="text-neutral-100 underline underline-offset-2">
                                ossium.in
                            </Link>
                        </li>
                        <li>
                            Product updates:{" "}
                            <a
                                href="https://x.com/ossium_inc"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-neutral-100 underline underline-offset-2"
                            >
                                @ossium_inc
                            </a>
                        </li>
                        <li>
                            Instagram:{" "}
                            <a
                                href="https://www.instagram.com/manixh.dev/"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-neutral-100 underline underline-offset-2"
                            >
                                @manixh.dev
                            </a>
                        </li>
                        <li>
                            LinkedIn:{" "}
                            <a
                                href="https://www.linkedin.com/company/mxcorpin"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-neutral-100 underline underline-offset-2"
                            >
                                Mx Corp
                            </a>
                        </li>
                        <li>
                            Founder:{" "}
                            <a
                                href="https://x.com/Manixh02"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-neutral-100 underline underline-offset-2"
                            >
                                @Manixh02
                            </a>
                        </li>
                    </ul>

                    <h2 className="text-xl font-semibold mt-8 text-white">What you can do</h2>
                    <ul className="list-disc pl-5 space-y-2">
                        <li>
                            <Link href="/home" className="text-neutral-100 underline underline-offset-2">
                                Discover
                            </Link>{" "}
                            open source projects and trending repositories
                        </li>
                        <li>
                            <Link href="/home/issues" className="text-neutral-100 underline underline-offset-2">
                                Browse issues
                            </Link>{" "}
                            including beginner-friendly labels
                        </li>
                        <li>
                            Explore{" "}
                            <Link href="/home/gsoc" className="text-neutral-100 underline underline-offset-2">
                                GSoC organizations
                            </Link>{" "}
                            and{" "}
                            <Link href="/home/oss-programs" className="text-neutral-100 underline underline-offset-2">
                                OSS programs
                            </Link>
                        </li>
                        <li>
                            Read guides on the{" "}
                            <a
                                href="https://blog.ossium.in/"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-neutral-100 underline underline-offset-2"
                            >
                                blog
                            </a>
                        </li>
                    </ul>

                    <p>Ossium is free to use.</p>

                    <h2 className="text-xl font-semibold mt-8 text-white">Contact</h2>
                    <ul className="list-disc pl-5 space-y-2">
                        <li>
                            Email:{" "}
                            <a
                                href="mailto:help@ossium.in"
                                className="text-neutral-100 underline underline-offset-2"
                            >
                                help@ossium.in
                            </a>
                        </li>
                        <li>
                            Form:{" "}
                            <Link href="/contact" className="text-neutral-100 underline underline-offset-2">
                                /contact
                            </Link>
                        </li>
                        <li>
                            Forum:{" "}
                            <Link href="/home/forum" className="text-neutral-100 underline underline-offset-2">
                                /home/forum
                            </Link>
                        </li>
                        <li>
                            Status:{" "}
                            <a
                                href="https://status.ossium.in/"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-neutral-100 underline underline-offset-2"
                            >
                                status.ossium.in
                            </a>
                        </li>
                    </ul>

                    <p className="pt-4 text-sm text-neutral-400">
                        Legal:{" "}
                        <Link href="/privacy" className="underline underline-offset-2">
                            Privacy Policy
                        </Link>
                        {" · "}
                        <Link href="/terms" className="underline underline-offset-2">
                            Terms of Service
                        </Link>
                    </p>
                </section>
            </main>
            <Footer />
        </div>
    );
}
