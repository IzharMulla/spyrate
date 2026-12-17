import { Link } from 'react-router-dom';
import { ShieldCheck, Search, Mail } from 'lucide-react';

export function Footer() {
  return (
    <footer className="mt-20 bg-[#C1DCDC] text-[#1E1E1E]">
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="flex flex-col justify-between gap-10 md:flex-row">
          <div className="max-w-xs">
            <Link to="/" className="font-serif text-xl font-bold tracking-wider uppercase">
              SPYRATE
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-[#1E1E1E]/60">
              We help shoppers verify social-commerce sellers before sending money.
            </p>
            <div className="mt-5 flex items-center gap-3">
              <Link
                to="/"
                aria-label="Lookup"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#1E1E1E]/40 text-[#1E1E1E] transition hover:bg-[#1E1E1E] hover:text-white"
              >
                <Search className="h-4 w-4" />
              </Link>
              <a
                href="#how-it-works"
                aria-label="How SpyRate Works"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#1E1E1E]/40 text-[#1E1E1E] transition hover:bg-[#1E1E1E] hover:text-white"
              >
                <ShieldCheck className="h-4 w-4" />
              </a>
              <Link
                to="/login"
                aria-label="Account"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#1E1E1E]/40 text-[#1E1E1E] transition hover:bg-[#1E1E1E] hover:text-white"
              >
                <Mail className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-10 text-sm sm:grid-cols-3">
            <div>
              <h3 className="font-semibold text-[#1E1E1E]">Platform</h3>
              <ul className="mt-4 space-y-2.5 text-[#1E1E1E]/60">
                <li>
                  <Link to="/" className="hover:text-[#1E1E1E]">
                    Seller Lookup
                  </Link>
                </li>
                <li>
                  <a href="/#how-it-works" className="hover:text-[#1E1E1E]">
                    How It Works
                  </a>
                </li>
                <li>
                  <Link to="/register" className="hover:text-[#1E1E1E]">
                    Join Community
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold text-[#1E1E1E]">Trust Engine</h3>
              <ul className="mt-4 space-y-2.5 text-[#1E1E1E]/60">
                <li>Handle Normalization</li>
                <li>Evidence Verification</li>
                <li>Risk Scoring</li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold text-[#1E1E1E]">Account</h3>
              <ul className="mt-4 space-y-2.5 text-[#1E1E1E]/60">
                <li>
                  <Link to="/login" className="hover:text-[#1E1E1E]">
                    Sign In
                  </Link>
                </li>
                <li>
                  <Link to="/admin" className="hover:text-[#1E1E1E]">
                    Moderation Queue
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <p className="mt-12 text-xs text-[#1E1E1E]/55">
          {new Date().getFullYear()} SpyRate • Community Trust Intelligence Platform
        </p>
      </div>
    </footer>
  );
}
