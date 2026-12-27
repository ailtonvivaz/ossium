"use client";
import Image from "next/image";
import Link from "next/link";
import { Menu, Mail } from "lucide-react";

interface NavbarProps { onMenuClick?: () => void; isSidebarOpen?: boolean }
export default function Navbar({ onMenuClick }: NavbarProps) {
  return <header className="flex h-16 items-center justify-between border-b border-white/10 px-4">
    <button type="button" onClick={onMenuClick} aria-label="Open menu" className="md:hidden"><Menu size={20}/></button>
    <Link href="/" aria-label="Ossium home"><Image src="/logo/ossium_fullname_logo.webp" alt="Ossium" width={160} height={40} className="h-7 w-auto"/></Link>
    <a href="mailto:help@ossium.in" aria-label="Email Ossium" className="text-neutral-400 hover:text-white"><Mail size={18}/></a>
  </header>;
}
