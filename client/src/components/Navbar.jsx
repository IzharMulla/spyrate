import { Link, NavLink, useNavigate } from 'react-router-dom';
import { LogOut, Search, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  return (
    <header className="sticky top-0 z-20 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-10">
          <Link
            to="/"
            className="font-serif text-xl font-bold tracking-wider uppercase text-[#1E1E1E]"
          >
            SPYRATE
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-medium sm:flex">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                isActive ? 'text-[#1E1E1E]' : 'text-[#1E1E1E]/50 hover:text-[#1E1E1E]'
              }
            >
              Home
            </NavLink>
            <a
              href="/#how-it-works"
              className="text-[#1E1E1E]/50 transition hover:text-[#1E1E1E]"
            >
              How It Works
            </a>
            {user?.role === 'admin' && (
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 transition ${
                    isActive
                      ? 'bg-[#C1DCDC] text-[#1E1E1E]'
                      : 'text-[#1E1E1E]/70 hover:bg-[#C1DCDC]/50 hover:text-[#1E1E1E]'
                  }`
                }
              >
                <ShieldCheck className="h-4 w-4" />
                Moderation
              </NavLink>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-4">
          <Link
            to="/"
            title="Lookup Sellers"
            className="rounded-lg p-2 text-[#1E1E1E] transition hover:bg-[#C1DCDC]/45"
          >
            <Search className="h-5 w-5 stroke-[1.75]" />
          </Link>

          <span className="h-5 w-px bg-[#1E1E1E]/25" aria-hidden="true" />

          {user ? (
            <div className="flex items-center gap-3">
              <span className="hidden text-xs font-medium text-[#1E1E1E]/60 sm:inline">
                {user.name} ({user.role})
              </span>
              <button
                onClick={handleLogout}
                title="Logout"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#C1DCDC] px-3 py-1.5 text-xs font-medium text-[#1E1E1E] transition hover:bg-[#b0d1d1]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Logout</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                title="Login"
                className="inline-flex items-center gap-1.5 rounded-lg p-2 text-sm font-medium text-[#1E1E1E] transition hover:bg-[#C1DCDC]/45"
              >
                <User className="h-5 w-5 stroke-[1.75]" />
                <span className="hidden sm:inline">Login</span>
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-[#C1DCDC] px-3.5 py-2 text-xs font-medium text-[#1E1E1E] transition hover:bg-[#b0d1d1]"
              >
                Sign Up
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
