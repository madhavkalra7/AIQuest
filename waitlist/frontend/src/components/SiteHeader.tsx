import { NavLink, Link } from 'react-router-dom';
import { asset } from '../lib/asset';

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 parchment-header">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-3 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group no-underline">
          <img
            src={asset('2dassets/logo.png')}
            alt="AIQuest"
            className="w-9 h-9 brightness-95 saturate-50 contrast-125 transition-transform group-hover:scale-105"
          />
          <span className="font-serif font-extrabold text-lg tracking-wider text-[#3c2f1f]">
            AIQUEST
          </span>
        </Link>

        <nav className="flex items-center gap-6 sm:gap-8">
          <NavLink
            to="/about"
            className={({ isActive }) =>
              `no-underline text-xs sm:text-sm font-bold uppercase tracking-widest transition parchment-link ${
                isActive ? 'active' : ''
              }`
            }
          >
            About
          </NavLink>
          
          <NavLink
            to="/faq"
            className={({ isActive }) =>
              `no-underline text-xs sm:text-sm font-bold uppercase tracking-widest transition parchment-link ${
                isActive ? 'active' : ''
              }`
            }
          >
            FAQ
          </NavLink>

          <Link
            to="/#signup-form"
            className="scroll-banner-btn px-6 sm:px-8 py-2 text-xs sm:text-sm tracking-widest uppercase mx-3"
          >
            <div className="scroll-roller-left"></div>
            <span>Join Waitlist</span>
            <div className="scroll-roller-right"></div>
          </Link>
        </nav>
      </div>
    </header>
  );
}
