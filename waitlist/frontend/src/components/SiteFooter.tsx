import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';

export default function SiteFooter() {
  return (
    <footer className="border-t border-border-color mt-16">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-text-secondary">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          <span>
            AIQuest — the{' '}
            <span className="text-text-primary font-semibold">Scratch + Roblox Studio</span> for AI
            native builders.
          </span>
        </div>
        <div className="flex items-center gap-5">
          <Link to="/" className="no-underline hover:text-primary transition">
            Join
          </Link>
          <Link to="/about" className="no-underline hover:text-primary transition">
            About
          </Link>
          <Link to="/faq" className="no-underline hover:text-primary transition">
            FAQ
          </Link>
        </div>
        <span className="font-mono text-xs">© AIQuest</span>
      </div>
    </footer>
  );
}
