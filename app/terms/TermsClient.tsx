import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import Link from "next/link";

export default function TermsClient() {
    return (
        <div className="min-h-screen bg-[#0E0F10] text-white flex flex-col">
            <Navbar />
            <main className="flex-1 w-full max-w-4xl mx-auto py-12 px-4 sm:px-6 pt-24">
                <h1 className="text-3xl font-bold mb-2">Terms of Service</h1>
                <p className="text-sm text-neutral-400 mb-8">
                    Last updated: July 12, 2026
                </p>

                <section className="space-y-4 text-neutral-200 leading-relaxed">
                    <p>
                        These Terms of Service (&quot;Terms&quot;) govern your access to and use
                        of{" "}
                        <Link href="/" className="text-neutral-100 underline underline-offset-2">
                            ossium.in
                        </Link>{" "}
                        and related services (the &quot;Service&quot;) operated by Ossium
                        (&quot;we&quot;, &quot;us&quot;, or &quot;our&quot;). By using the Service, you agree to
                        these Terms. If you do not agree, do not use the Service.
                    </p>

                    <h2 className="text-xl font-semibold mt-8 text-white">1. The Service</h2>
                    <p>
                        Ossium helps developers discover open source projects, track pull
                        requests and issues, explore programs such as GSoC, use community
                        features (for example forum), and related tools. Core discovery
                        features may be available without an account; personalized features
                        require sign-in.
                    </p>
                    <p>
                        The application source is licensed under MIT. Third-party open source projects
                        listed or linked from Ossium remain the property of their respective
                        owners.
                    </p>

                    <h2 className="text-xl font-semibold mt-8 text-white">2. Eligibility</h2>
                    <p>
                        You must be able to form a binding contract in your jurisdiction and
                        meet any minimum age required by law (and at least 13 years old, or
                        higher where required). You are responsible for compliance with local
                        laws when using the Service.
                    </p>

                    <h2 className="text-xl font-semibold mt-8 text-white">3. Accounts</h2>
                    <ul className="list-disc pl-5 space-y-2">
                        <li>
                            You may sign in using supported authentication methods (for
                            example GitHub).
                        </li>
                        <li>
                            You are responsible for activity under your account and for keeping
                            credentials secure.
                        </li>
                        <li>
                            Provide accurate information and update it when it changes.
                        </li>
                        <li>
                            We may suspend or terminate accounts that violate these Terms or
                            harm the Service or other users.
                        </li>
                    </ul>

                    <h2 className="text-xl font-semibold mt-8 text-white">
                        4. Acceptable use
                    </h2>
                    <p>You agree not to:</p>
                    <ul className="list-disc pl-5 space-y-2">
                        <li>
                            Use the Service for unlawful, harmful, fraudulent, or abusive
                            purposes
                        </li>
                        <li>
                            Scrape, overload, or reverse engineer the Service in a way that
                            violates these Terms or applicable law
                        </li>
                        <li>
                            Attempt to bypass rate limits, security controls, or access
                            restrictions
                        </li>
                        <li>
                            Post spam, malware, hate speech, harassment, or content that
                            infringes others&apos; rights
                        </li>
                        <li>
                            Misrepresent your identity or affiliation in a deceptive way
                        </li>
                        <li>
                            Interfere with analytics or other technical systems of the
                            Service
                        </li>
                    </ul>

                    <h2 className="text-xl font-semibold mt-8 text-white">
                        5. User content
                    </h2>
                    <p>
                        You retain ownership of content you submit (for example forum posts,
                        profile text, notes). By submitting content, you grant Ossium a
                        worldwide, non-exclusive, royalty-free license to host, store,
                        display, and distribute that content as needed to operate and improve
                        the Service.
                    </p>
                    <p>
                        You represent that you have the rights to submit the content and that
                        it does not violate law or third-party rights. We may remove content
                        that violates these Terms.
                    </p>

                    <h2 className="text-xl font-semibold mt-8 text-white">
                        6. Third-party services and links
                    </h2>
                    <p>
                        The Service may link to GitHub, project websites, sponsors, and other
                        third parties. We do not control third-party sites and are not
                        responsible for their content, policies, or practices. Use of
                        third-party services is subject to their terms.
                    </p>
                    <p>
                        Data shown from public sources (for example GitHub metrics) is provided
                        for convenience and may be incomplete or delayed.
                    </p>

                    <h2 className="text-xl font-semibold mt-8 text-white">
                        8. Intellectual property
                    </h2>
                    <p>
                        The application source is available under the MIT License.
                        Branding and other materials may have separate rights. Third-party
                        materials remain subject to their own terms.
                    </p>

                    <h2 className="text-xl font-semibold mt-8 text-white">
                        9. Disclaimers
                    </h2>
                    <p>
                        THE SERVICE IS PROVIDED &quot;AS IS&quot; AND &quot;AS AVAILABLE&quot; WITHOUT
                        WARRANTIES OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING MERCHANTABILITY,
                        FITNESS FOR A PARTICULAR PURPOSE, AND NON-INFRINGEMENT. We do not
                        guarantee uninterrupted access, perfect accuracy of third-party data,
                        or that the Service will meet all of your requirements.
                    </p>

                    <h2 className="text-xl font-semibold mt-8 text-white">
                        10. Limitation of liability
                    </h2>
                    <p>
                        TO THE MAXIMUM EXTENT PERMITTED BY LAW, OSSIUM AND ITS OPERATORS WILL
                        NOT BE LIABLE FOR INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR
                        PUNITIVE DAMAGES, OR ANY LOSS OF PROFITS, DATA, OR GOODWILL, ARISING
                        FROM YOUR USE OF THE SERVICE. OUR TOTAL LIABILITY FOR ANY CLAIM
                        RELATED TO THE SERVICE WILL NOT EXCEED ONE HUNDRED US DOLLARS (US $100).
                    </p>

                    <h2 className="text-xl font-semibold mt-8 text-white">
                        12. Indemnity
                    </h2>
                    <p>
                        You agree to defend and indemnify Ossium and its operators against
                        claims, damages, and expenses (including reasonable legal fees)
                        arising from your use of the Service, your content, or your violation
                        of these Terms or applicable law.
                    </p>

                    <h2 className="text-xl font-semibold mt-8 text-white">
                        12. Termination
                    </h2>
                    <p>
                        You may stop using the Service at any time. We may suspend or end
                        access if you violate these Terms, if required by law, or if we
                        discontinue the Service. Provisions that by nature should survive
                        (including intellectual property, disclaimers, and liability limits)
                        will survive termination.
                    </p>

                    <h2 className="text-xl font-semibold mt-8 text-white">
                        13. Changes to the Terms
                    </h2>
                    <p>
                        We may update these Terms by posting a revised version on this page
                        and updating the &quot;Last updated&quot; date. Continued use after changes
                        become effective constitutes acceptance, except where applicable law
                        requires otherwise.
                    </p>

                    <h2 className="text-xl font-semibold mt-8 text-white">
                        14. Governing law
                    </h2>
                    <p>
                        These Terms are governed by the laws applicable in the jurisdiction
                        where the Service operator is established, without regard to conflict
                        of law principles, unless mandatory consumer protections in your
                        country require otherwise.
                    </p>

                    <h2 className="text-xl font-semibold mt-8 text-white">16. Contact</h2>
                    <p>
                        Questions about these Terms:{" "}
                        <a
                            href="mailto:help@ossium.in"
                            className="text-neutral-100 underline underline-offset-2"
                        >
                            help@ossium.in
                        </a>{" "}
                        or{" "}
                        <Link href="/contact" className="text-neutral-100 underline underline-offset-2">
                            /contact
                        </Link>
                        .
                    </p>

                    <p className="pt-4 text-sm text-neutral-400">
                        Related:{" "}
                        <Link href="/privacy" className="underline underline-offset-2">
                            Privacy Policy
                        </Link>
                        {" · "}
                        <Link href="/about" className="underline underline-offset-2">
                            About Ossium
                        </Link>
                    </p>
                </section>
            </main>
            <Footer />
        </div>
    );
}
