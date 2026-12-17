import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export function AuthPage({ mode = 'login' }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/';

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (isRegister) {
        await register({ name, email, password });
      } else {
        await login({ email, password });
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto mt-12 max-w-md px-6">
      <div className="rounded-3xl border border-[#1E1E1E]/10 bg-white p-7 shadow-sm">
        <span className="inline-block rounded-full bg-[#C1DCDC] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#1E1E1E]">
          SpyRate Account
        </span>
        <h1 className="mt-3 text-2xl font-bold text-[#1E1E1E]">
          {isRegister ? 'Create Account' : 'Welcome Back'}
        </h1>
        <p className="mt-1 text-xs text-[#1E1E1E]/55">
          {isRegister
            ? 'Join the community to report suspicious social-commerce sellers.'
            : 'Session is secured via an httpOnly JWT cookie.'}
        </p>

        {!isRegister && (
          <div className="mt-5 flex gap-2">
            <button
              type="button"
              onClick={() => {
                setEmail('user@spyrate.dev');
                setPassword('User@12345');
              }}
              className="flex-1 rounded-lg bg-[#C1DCDC]/60 py-2 text-xs font-semibold text-[#1E1E1E] hover:bg-[#C1DCDC]"
            >
              Demo User
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail('admin@spyrate.dev');
                setPassword('Admin@12345');
              }}
              className="flex-1 rounded-lg bg-[#1E1E1E] py-2 text-xs font-semibold text-white hover:bg-[#1E1E1E]/90"
            >
              Demo Admin
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          {isRegister && (
            <div>
              <label className="text-xs font-medium text-[#1E1E1E]/75">Full Name</label>
              <input
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#1E1E1E]/15 bg-white px-3 py-2 text-sm text-[#1E1E1E]"
              />
            </div>
          )}

          <div>
            <label className="text-xs font-medium text-[#1E1E1E]/75">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#1E1E1E]/15 bg-white px-3 py-2 text-sm text-[#1E1E1E]"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-[#1E1E1E]/75">Password</label>
            <input
              type="password"
              required
              minLength={isRegister ? 8 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#1E1E1E]/15 bg-white px-3 py-2 text-sm text-[#1E1E1E]"
            />
          </div>

          {error && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-[#C1DCDC] py-2.5 text-sm font-semibold text-[#1E1E1E] transition hover:bg-[#b0d1d1] disabled:opacity-50"
          >
            {submitting ? 'Please wait...' : isRegister ? 'Create Account' : 'Sign In'}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-[#1E1E1E]/60">
          {isRegister ? (
            <>
              Already registered?{' '}
              <Link to="/login" className="font-semibold text-[#1E1E1E] underline">
                Sign in
              </Link>
            </>
          ) : (
            <>
              New to SpyRate?{' '}
              <Link to="/register" className="font-semibold text-[#1E1E1E] underline">
                Create an account
              </Link>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
