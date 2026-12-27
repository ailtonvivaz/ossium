import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import Link from "next/link";

export default function PrivacyClient() {
    return (
        <div className="min-h-screen bg-[#0E0F10] text-white flex flex-col">
            <Navbar />
            <main className="flex-1 w-full max-w-4xl mx-auto py-12 px-4 sm:px-6 pt-24">
                <h1 className="text-3xl font-bold mb-2">Privacy Policy</h1>
                <p className="text-sm text-neutral-400 mb-8">
                    Last updated: July 12, 2026
                </p>

                <section className="space-y-4 text-neutral-200 leading-relaxed">
                    <p>
                        This Privacy Policy describes how Ossium (&quot;Ossium&quot;,
                        &quot;we&quot;, &quot;us&quot;, or &quot;our&quot;) collects, uses, and protects
                        information when you use{" "}
                        <Link href="/" className="text-neutral-100 underline underline-offset-2">
                            ossium.in
                        </Link>{" "}
                        and related services (the &quot;Service&quot;).
                    </p>

                    <h2 className="text-xl font-semibold mt-8 text-white">1. Who we are</h2>
                    <p>
                        Ossium is a developer platform for discovering open source
                        projects, tracking contributions, and finding opportunities such as
                        GSoC organizations and issues. Contact:{" "}
                        <a
                            href="mailto:help@ossium.in"
                            className="text-neutral-100 underline underline-offset-2"
                        >
                            help@ossium.in
                        </a>
                        . See also our{" "}
                        <Link href="/about" className="text-neutral-100 underline underline-offset-2">
                            About
                        </Link>{" "}
                        page and{" "}
                        <Link href="/contact" className="text-neutral-100 underline underline-offset-2">
                            Contact
                        </Link>{" "}
                        form.
                    </p>

                    <h2 className="text-xl font-semibold mt-8 text-white">
                        2. Information we collect
                    </h2>
                    <p>Depending on how you use the Service, we may collect:</p>
                    <ul className="list-disc pl-5 space-y-2">
                        <li>
                            <strong className="text-white">Account information:</strong>{" "}
                            when you sign in (for example via GitHub OAuth), we may receive
                            your name, email address, username, profile image, and related
                            identity data provided by the authentication provider.
                        </li>
                        <li>
                            <strong className="text-white">Profile and product data:</strong>{" "}
                            display name, bio, status, forum posts, preferences,
                            and similar content you submit.
                        </li>
                        <li>
                            <strong className="text-white">Usage and device data:</strong>{" "}
                            pages visited, approximate location derived from IP, browser
                            type, device type, referring URLs, and diagnostic logs needed to
                            operate and secure the Service.
                        </li>
                        <li>
                            <strong className="text-white">Communications:</strong> messages
                            you send via contact forms, email, or support channels.
                        </li>
                    </ul>

                    <h2 className="text-xl font-semibold mt-8 text-white">
                        3. How we use information
                    </h2>
                    <ul className="list-disc pl-5 space-y-2">
                        <li>Provide, maintain, and improve the Service</li>
                        <li>Authenticate users and personalize product experiences</li>
                        <li>Send service-related notices (for example alerts you configure)</li>
                        <li>Analyze usage to improve reliability and features</li>
                        <li>Detect abuse, enforce policies, and protect security</li>
                        <li>Comply with legal obligations</li>
                    </ul>

                    <h2 className="text-xl font-semibold mt-8 text-white">
                        4. Cookies, local storage, and similar technologies
                    </h2>
                    <p>
                        We and our partners use cookies, local storage, and similar
                        technologies to:
                    </p>
                    <ul className="list-disc pl-5 space-y-2">
                        <li>Keep you signed in and remember preferences</li>
                        <li>Measure traffic and performance (for example analytics)</li>
                        <li>Optional functional tools such as live chat, when enabled</li>
                    </ul>
                    <p>
                        When you first visit, a cookie banner lets you{" "}
                        <strong className="text-white">Accept all</strong>,{" "}
                        <strong className="text-white">Accept necessary</strong>, or
                        customize categories. Necessary cookies are always enabled and cannot
                        be turned off. Your choice is stored in local storage
                        (<code className="text-xs text-neutral-400"> ossium:cookie-consent</code>
                        ). You can clear site data in your browser to see the banner again.
                        Blocking necessary cookies may affect login or other features.
                    </p>

                    <h2 className="text-xl font-semibold mt-8 text-white">
                        5. Third-party services
                    </h2>
                    <p>
                        We use trusted third parties to operate the Service. They process
                        data only as needed to provide their services, under their own
                        privacy policies. Categories may include:
                    </p>
                    <ul className="list-disc pl-5 space-y-2">
                        <li>Authentication (for example GitHub OAuth / auth providers)</li>
                        <li>Hosting, databases, and caching infrastructure</li>
                        <li>Analytics (for example privacy-friendly or standard analytics)</li>
                        <li>Email delivery and customer support tools</li>
                    </ul>

                    <h2 className="text-xl font-semibold mt-8 text-white">
                        6. How we share information
                    </h2>
                    <p>We do not sell your personal information. We may share data with:</p>
                    <ul className="list-disc pl-5 space-y-2">
                        <li>Service providers who help us run Ossium</li>
                        <li>Analytics providers as described above</li>
                        <li>
                            Authorities when required by law or to protect rights, safety, or
                            security
                        </li>
                        <li>
                            A successor entity if we are involved in a merger, acquisition, or
                            asset transfer (you will be notified where required)
                        </li>
                    </ul>
                    <p>
                        Content you choose to make public (for example forum posts or public
                        profile fields) may be visible to other users and search engines.
                    </p>

                    <h2 className="text-xl font-semibold mt-8 text-white">
                        7. Data retention
                    </h2>
                    <p>
                        We retain personal information for as long as your account is active
                        or as needed to provide the Service, resolve disputes, enforce
                        agreements, and meet legal obligations. You may request deletion of
                        your account data as described below.
                    </p>

                    <h2 className="text-xl font-semibold mt-8 text-white">
                        8. Your choices and rights
                    </h2>
                    <ul className="list-disc pl-5 space-y-2">
                        <li>
                            Update profile information in account settings where available
                        </li>
                        <li>
                            Request access, correction, or deletion of personal data by
                            emailing{" "}
                            <a
                                href="mailto:help@ossium.in"
                                className="text-neutral-100 underline underline-offset-2"
                            >
                                help@ossium.in
                            </a>
                        </li>
                        <li>Control cookies in your browser</li>
                    </ul>
                    <p>
                        Depending on your location, you may have additional rights under
                        applicable law (for example access, erasure, or portability). We will
                        respond to valid requests within a reasonable time.
                    </p>

                    <h2 className="text-xl font-semibold mt-8 text-white">
                        9. Children&apos;s privacy
                    </h2>
                    <p>
                        The Service is not directed to children under 13 (or the minimum age
                        required in your jurisdiction). We do not knowingly collect personal
                        information from children. If you believe a child has provided us
                        data, contact us and we will take appropriate steps to delete it.
                    </p>

                    <h2 className="text-xl font-semibold mt-8 text-white">
                        11. Security
                    </h2>
                    <p>
                        We use reasonable technical and organizational measures to protect
                        information. No method of transmission or storage is 100% secure;
                        please use a strong unique password for linked accounts and contact
                        us if you suspect unauthorized access.
                    </p>

                    <h2 className="text-xl font-semibold mt-8 text-white">
                        12. International transfers
                    </h2>
                    <p>
                        Ossium may be hosted and processed in countries other than where you
                        live. By using the Service, you understand that your information may
                        be transferred to and processed in those locations subject to this
                        policy and applicable law.
                    </p>

                    <h2 className="text-xl font-semibold mt-8 text-white">
                        12. Changes to this policy
                    </h2>
                    <p>
                        We may update this Privacy Policy from time to time. We will post the
                        updated version on this page and revise the &quot;Last updated&quot; date.
                        Continued use of the Service after changes means you accept the
                        updated policy where permitted by law.
                    </p>

                    <h2 className="text-xl font-semibold mt-8 text-white">14. Contact us</h2>
                    <p>
                        Questions about this Privacy Policy or your data:{" "}
                        <a
                            href="mailto:help@ossium.in"
                            className="text-neutral-100 underline underline-offset-2"
                        >
                            help@ossium.in
                        </a>{" "}
                        or our{" "}
                        <Link href="/contact" className="text-neutral-100 underline underline-offset-2">
                            contact form
                        </Link>
                        .
                    </p>

                    <p className="pt-4 text-sm text-neutral-400">
                        Related:{" "}
                        <Link href="/terms" className="underline underline-offset-2">
                            Terms of Service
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
