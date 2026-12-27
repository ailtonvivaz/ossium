"use client";

import { Instagram, Linkedin, Twitter } from "@/components/brand-icons";
import Footer from "@/components/landing/Footer";
import Navbar from "@/components/landing/Navbar";
import { Mail, MessageCircle, Send, Users } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { datasite } from "@/lib/datasite";
import { ossCardVariants } from "@/lib/theme/oss-card-variants";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const inputClass =
  "w-full bg-transparent border border-neutral-800 rounded-lg px-4 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:outline-none focus:border-neutral-600 focus:ring-1 focus:ring-neutral-600 transition-colors";

const labelClass = "block text-sm font-medium text-neutral-300 mb-1.5";

export default function ContactClient() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
    setServerError("");
  };

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = "Name is required";
    else if (form.name.length > 100) errs.name = "Name is too long";

    if (!form.email.trim()) errs.email = "Email is required";
    else if (!EMAIL_REGEX.test(form.email)) errs.email = "Invalid email address";

    if (!form.subject) errs.subject = "Please select a subject";

    if (!form.message.trim()) errs.message = "Message is required";
    else if (form.message.length < 20)
      errs.message = "Message must be at least 20 characters";
    else if (form.message.length > 5000) errs.message = "Message is too long";

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSending(true);
    setServerError("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setServerError(data.error || "Something went wrong");
        return;
      }
      setSubmitted(true);
      datasite.track("contact_form_submitted");
    } catch {
      setServerError("Network error. Please try again.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0E0F10] text-white flex flex-col">
      <Navbar />
      <main className="flex-1 pt-24 pb-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h1 className="text-4xl sm:text-5xl font-bold mb-4">Get in Touch</h1>
            <p className="text-neutral-400 text-lg max-w-xl mx-auto">
              Have a question, idea, or just want to say hi? We&apos;d love to
              hear from you.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 lg:gap-8">
            <div className="lg:col-span-3">
              {submitted ? (
                <div
                  className={cn(
                    ossCardVariants.panel,
                    "p-8 text-center gap-3"
                  )}
                >
                  <div className="w-14 h-14 rounded-full border border-neutral-800 bg-white/[0.03] flex items-center justify-center mx-auto">
                    <Send className="w-6 h-6 text-neutral-200" />
                  </div>
                  <h3 className="text-xl font-semibold">Message Sent!</h3>
                  <p className="text-neutral-400 text-sm">
                    Thanks for reaching out. We&apos;ll get back to you as soon
                    as possible.
                  </p>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className={cn(
                    ossCardVariants.panel,
                    "p-5 sm:p-6 space-y-5 gap-0"
                  )}
                >
                  {serverError && (
                    <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm rounded-lg px-4 py-3">
                      {serverError}
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label htmlFor="name" className={labelClass}>
                        Name
                      </label>
                      <input
                        id="name"
                        name="name"
                        type="text"
                        value={form.name}
                        onChange={handleChange}
                        placeholder="John Doe"
                        className={cn(
                          inputClass,
                          errors.name && "border-red-500/50"
                        )}
                      />
                      {errors.name && (
                        <p className="text-red-400 text-xs mt-1">
                          {errors.name}
                        </p>
                      )}
                    </div>
                    <div>
                      <label htmlFor="email" className={labelClass}>
                        Email
                      </label>
                      <input
                        id="email"
                        name="email"
                        type="email"
                        value={form.email}
                        onChange={handleChange}
                        placeholder="john@example.com"
                        className={cn(
                          inputClass,
                          errors.email && "border-red-500/50"
                        )}
                      />
                      {errors.email && (
                        <p className="text-red-400 text-xs mt-1">
                          {errors.email}
                        </p>
                      )}
                    </div>
                  </div>
                  <div>
                    <label htmlFor="subject" className={labelClass}>
                      Subject
                    </label>
                    <select
                      id="subject"
                      name="subject"
                      value={form.subject}
                      onChange={handleChange}
                      className={cn(
                        inputClass,
                        "[&>option]:bg-neutral-900",
                        errors.subject && "border-red-500/50"
                      )}
                    >
                      <option value="" disabled>
                        Select a subject
                      </option>
                      <option value="General Inquiry">General Inquiry</option>
                      <option value="Bug Report">Bug Report</option>
                      <option value="Feature Request">Feature Request</option>
                      <option value="Collaboration">Collaboration</option>
                      <option value="Other">Other</option>
                    </select>
                    {errors.subject && (
                      <p className="text-red-400 text-xs mt-1">
                        {errors.subject}
                      </p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="message" className={labelClass}>
                      Message
                    </label>
                    <textarea
                      id="message"
                      name="message"
                      rows={5}
                      value={form.message}
                      onChange={handleChange}
                      placeholder="Tell us what's on your mind..."
                      className={cn(
                        inputClass,
                        "resize-y min-h-[120px]",
                        errors.message && "border-red-500/50"
                      )}
                    />
                    <div className="flex justify-between items-center mt-1">
                      {errors.message ? (
                        <p className="text-red-400 text-xs">{errors.message}</p>
                      ) : (
                        <span />
                      )}
                      <span
                        className={cn(
                          "text-xs",
                          form.message.length > 5000
                            ? "text-red-400"
                            : "text-neutral-500"
                        )}
                      >
                        {form.message.length}/5000
                      </span>
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={sending || submitted}
                    className="relative z-[2] w-full font-medium py-2.5 px-4 rounded-md text-sm transition-opacity disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    style={{
                      backgroundColor: "#006239",
                      color: "#fafafa",
                      border: "1px solid rgba(62, 207, 142, 0.3)",
                    }}
                  >
                    {sending ? (
                      <span className="flex items-center justify-center gap-2">
                        <span className="animate-spin h-3 w-3 border-2 border-white/30 border-t-white rounded-full block" />
                        Sending...
                      </span>
                    ) : (
                      "Send Message"
                    )}
                  </button>
                </form>
              )}
            </div>

            <div className="lg:col-span-2 space-y-4">
              <div className={cn(ossCardVariants.panel, "p-5 sm:p-6 gap-4")}>
                <h3 className="text-base font-semibold text-white">
                  Contact Info
                </h3>
                <div className="space-y-3">
                  {(
                    [
                      {
                        href: "mailto:help@ossium.in",
                        external: false,
                        icon: Mail,
                        label: "Email",
                        value: "help@ossium.in",
                      },
                      {
                        href: "https://x.com/Manixh02",
                        external: true,
                        icon: Twitter,
                        label: "Twitter",
                        value: "@Manixh02",
                      },
                      {
                        href: "https://www.instagram.com/manixh.dev/",
                        external: true,
                        icon: Instagram,
                        label: "Instagram",
                        value: "@manixh.dev",
                      },
                      {
                        href: "https://www.linkedin.com/company/mxcorpin",
                        external: true,
                        icon: Linkedin,
                        label: "LinkedIn",
                        value: "Mx Corp",
                      },
                      {
                        href: "https://discord.gg/5p4PeZ37H",
                        external: true,
                        icon: Users,
                        label: "Discord",
                        value: "Join our server",
                      },
                      {
                        href: "https://ossium.in/home/forum",
                        external: true,
                        icon: MessageCircle,
                        label: "Discussions",
                        value: "Ossium Forum",
                      },
                    ] as const
                  ).map((item) => (
                    <a
                      key={item.href}
                      href={item.href}
                      {...(item.external
                        ? { target: "_blank", rel: "noopener noreferrer" }
                        : {})}
                      className="flex items-center gap-3 text-neutral-300 hover:text-white transition-colors group"
                    >
                      <div className="w-10 h-10 rounded-lg border border-neutral-800 bg-transparent flex items-center justify-center shrink-0 group-hover:border-neutral-600 transition-colors">
                        <item.icon className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs text-neutral-500">
                          {item.label}
                        </div>
                        <div className="text-sm">{item.value}</div>
                      </div>
                    </a>
                  ))}
                </div>
              </div>

              <div className={cn(ossCardVariants.panel, "p-5 sm:p-6 gap-2")}>
                <h3 className="text-base font-semibold text-white">
                  Response Time
                </h3>
                <p className="text-sm text-neutral-400 leading-relaxed">
                  We typically respond within{" "}
                  <span className="text-neutral-200">24 hours</span> during
                  weekdays. For urgent matters, reach us on Twitter or Join our
                  Discord server.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
