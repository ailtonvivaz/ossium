import Link from 'next/link';
import React from 'react';

interface ButtonProps {
    href: string;
    children: React.ReactNode;
    className?: string;
    noBg?: boolean;
}

export default function Button({ href, children, className, noBg }: ButtonProps) {
    // Conditional class for no background
    const noBgClass = noBg ? 'no-bg' : '';
    return (
        <Link
            href={href}
            className={`card-title${noBgClass ? ` ${noBgClass}` : ''}${className ? ` ${className}` : ''}`.trim()}
        >
            <div className="corner top left"></div>
            <div className="corner top right"></div>
            <div className="corner bottom left"></div>
            <div className="corner bottom right"></div>
            {children}
        </Link>
    );
}
