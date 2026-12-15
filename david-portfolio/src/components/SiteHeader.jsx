import React from 'react';
import { siteLinks } from '../content/site-links';

export const ArrowUpRight = () => (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="M4 12L12 4M12 4H5M12 4V11" stroke="currentColor" strokeWidth="1.5"
            strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

const navLinks = ['Work', 'Services', 'About', 'Contact'];

/**
 * Fixed bar (Blu Edge P25): the mark left, the links in the middle, one call to talk on the
 * right. Clear over the hero, a soft paper surface once the page moves, out of the way while
 * reading down and back on the first scroll up. data-header → engine.
 */
const SiteHeader = () => (
    <div className="site-header" data-header>
        <nav className="nav">
            <span className="nav__status">
                <span className="nav__dot" aria-hidden="true"></span>
                <span className="nav__status-label">Available for new projects</span>
            </span>

            <ul className="nav__links">
                {navLinks.map((link) => (
                    <li key={link}><a href={`#${link.toLowerCase()}`}>{link}</a></li>
                ))}
            </ul>

            <div className="nav__actions">
                <a className="nav__cta" href="mailto:david@gehalb.com">
                    Let's talk <ArrowUpRight />
                </a>
                {/* the mark sits at the far left on screen (CSS order); here it keeps its old place in the text */}
                <a className="nav__logo" href="#top" aria-label="Back to top">D</a>
                {/* ≤1024px: the inline links are hidden, so a native
                    <details> menu takes over — no JS, no focus trap needed. */}
                <details className="nav__menu">
                    <summary aria-label="Open menu">Menu</summary>
                    <ul>
                        {navLinks.map((link) => (
                            <li key={link}><a href={`#${link.toLowerCase()}`}>{link}</a></li>
                        ))}
                        <li><a href="/ai-consulting-lebanon/">AI consulting</a></li>
                        <li><a href="/ai-solutions-lebanon/">AI solutions</a></li>
                        {siteLinks.guide && <li><a href={siteLinks.guide.href}>{siteLinks.guide.label}</a></li>}
                        <li><a href="https://wa.me/96176412978" target="_blank" rel="noopener noreferrer">WhatsApp</a></li>
                    </ul>
                </details>
            </div>
        </nav>
    </div>
);

export const WhatsAppIcon = () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 004.74 1.21c5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm0 18.15a8.2 8.2 0 01-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.23 8.23 0 01-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24 4.54 0 8.23 3.7 8.23 8.24 0 4.54-3.7 8.24-8.23 8.24zm4.52-6.16c-.25-.12-1.47-.72-1.7-.81-.23-.08-.39-.12-.56.13-.16.24-.64.8-.78.97-.14.16-.29.18-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.15.16-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.23.25-.87.85-.87 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.08.15-1.18-.06-.11-.22-.17-.47-.29z" />
    </svg>
);

/**
 * A WhatsApp button that adds nothing to what search engines read (docs/redesign-rules.md): it is a
 * <button>, not a new link, its label is drawn by CSS (not page text), and a click hands off to the real
 * WhatsApp link already on the page (the number in the footer), so the visit and the lead tracking go
 * through that same link.
 */
const openWhatsApp = () => {
    const link = document.querySelector('a[href^="https://wa.me/"]');
    if (link) link.click();
    else window.open('https://wa.me/96176412978', '_blank', 'noopener');
};
export const WhatsAppButton = ({ className = '' }) => (
    <button type="button" className={className} onClick={openWhatsApp} aria-label="WhatsApp David" data-magnetic>
        <WhatsAppIcon /><span className="drawn-label" data-label="WhatsApp David" aria-hidden="true"></span>
    </button>
);

export default SiteHeader;
