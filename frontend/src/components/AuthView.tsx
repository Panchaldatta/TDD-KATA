import { FormEvent, useState } from 'react';
import {
  ArrowRight,
  CalendarCheck,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { ApiError, authApi } from '../api/client';
import type { User } from '../types';
import { BrandLogo } from './BrandLogo';

interface AuthViewProps {
  onAuthenticated: (user: User) => void;
}

function getPasswordStrength(password: string): {
  score: number;
  label: string;
  barClass: string;
} {
  if (!password) return { score: 0, label: '', barClass: 'bg-slate-200' };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/[\d\W]/.test(password)) score += 1;

  if (score <= 1) return { score: 1, label: 'Weak', barClass: 'bg-rose-500' };
  if (score === 2) return { score: 2, label: 'Fair', barClass: 'bg-amber-500' };
  if (score === 3) return { score: 3, label: 'Good', barClass: 'bg-[#6445F5]' };
  return { score: 4, label: 'Strong', barClass: 'bg-emerald-500' };
}

export function AuthView({ onAuthenticated }: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const strength = getPasswordStrength(password);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (mode === 'register' && password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      const result =
        mode === 'login'
          ? await authApi.login({ email, password })
          : await authApi.register({ name, email, password });
      onAuthenticated(result.user);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Unable to reach server. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-[#F8F8FB] text-[#131316] lg:grid-cols-12">
      {/* Left District Soft Atmospheric Editorial Showcase */}
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-[#E6E6EB] bg-gradient-to-br from-[#EFEAF9] via-[#F7F6FA] to-white p-12 lg:col-span-6 lg:flex xl:p-16">
        <div className="relative flex items-center gap-3">
          <BrandLogo variant="on-light" />
          <span className="rounded-full border border-[#E2E2EA] bg-white px-3 py-1 text-[11px] font-bold text-[#6445F5]">
            Events · Concerts · Sports
          </span>
        </div>

        <div className="relative my-auto max-w-lg space-y-6">
          <p className="text-xs font-bold uppercase tracking-widest text-[#6445F5]">
            Discover &amp; Go Out
          </p>
          <h1 className="text-5xl font-extrabold leading-[1.08] tracking-tight text-[#131316]">
            Book upcoming live events effortlessly.
          </h1>
          <p className="text-base text-[#545459]">
            Explore live concerts, stadium matches, conferences &amp; plays with instant seat lock and scannable digital passes.
          </p>

          {/* Clean District Poster Cards */}
          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="overflow-hidden rounded-2xl border border-[#E6E6EB] bg-white shadow-md">
              <img
                src="/images/concert.jpg"
                alt="Live music concert"
                className="h-44 w-full object-cover"
              />
              <div className="p-3.5">
                <p className="text-[11px] font-semibold text-[#9C721A]">23 Dec, 1:25 PM</p>
                <p className="mt-0.5 text-sm font-bold text-[#131316]">Symphony Under Stars</p>
                <p className="mt-0.5 text-xs text-[#6E6E77]">₹2,499 onwards</p>
              </div>
            </div>

            <div className="translate-y-4 overflow-hidden rounded-2xl border border-[#E6E6EB] bg-white shadow-md">
              <img
                src="/images/sports.jpg"
                alt="Stadium clash"
                className="h-44 w-full object-cover"
              />
              <div className="p-3.5">
                <p className="text-[11px] font-semibold text-[#9C721A]">19 Dec, 3:25 PM</p>
                <p className="mt-0.5 text-sm font-bold text-[#131316]">Champions T20 Clash</p>
                <p className="mt-0.5 text-xs text-[#6E6E77]">₹1,200 onwards</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-4">
            <div className="flex items-center gap-2.5 rounded-2xl border border-[#E6E6EB] bg-white px-4 py-3">
              <CalendarCheck className="h-4 w-4 shrink-0 text-[#6445F5]" />
              <span className="text-xs font-semibold text-[#131316]">Zero-Overbooking Lock</span>
            </div>
            <div className="flex items-center gap-2.5 rounded-2xl border border-[#E6E6EB] bg-white px-4 py-3">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
              <span className="text-xs font-semibold text-[#131316]">Free Pre-Event Cancel</span>
            </div>
          </div>
        </div>

        <p className="relative text-xs text-[#6E6E77]">
          Secured with Argon2id · HS256 JWT · HttpOnly Cookie + CSRF
        </p>
      </aside>

      {/* Right District White Card */}
      <main className="flex items-center justify-center bg-white px-4 py-12 sm:px-8 lg:col-span-6">
        <div className="w-full max-w-md rounded-3xl border border-[#E6E6EB] bg-white p-8 shadow-xl shadow-slate-900/5">
          <div className="mb-6 flex items-center lg:hidden">
            <BrandLogo variant="on-light" size="sm" />
          </div>

          <div className="mb-6">
            <span className="text-xs font-bold uppercase tracking-widest text-[#6445F5]">
              {mode === 'login' ? 'Welcome back' : 'Create profile'}
            </span>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#131316]">
              {mode === 'login' ? 'Sign in to EventPulse' : 'Create your account'}
            </h2>
            <p className="mt-1 text-sm text-[#6E6E77]">
              {mode === 'login'
                ? 'Enter your credentials to explore upcoming live events.'
                : 'Register once to reserve seats and get instant digital passes.'}
            </p>
          </div>

          <div className="mb-6 grid grid-cols-2 rounded-xl bg-[#F4F4F8] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`cursor-pointer rounded-lg py-2 text-xs font-bold uppercase tracking-wider transition ${
                mode === 'login'
                  ? 'bg-[#131316] text-white shadow-sm'
                  : 'text-[#6E6E77] hover:text-[#131316]'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`cursor-pointer rounded-lg py-2 text-xs font-bold uppercase tracking-wider transition ${
                mode === 'register'
                  ? 'bg-[#131316] text-white shadow-sm'
                  : 'text-[#6E6E77] hover:text-[#131316]'
              }`}
            >
              Register
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#131316]"
                >
                  Full Name
                </label>
                <div className="relative">
                  <UserIcon className="pointer-events-none absolute left-4 top-3.5 h-4 w-4 text-[#6E6E77]" />
                  <input
                    id="auth-name"
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full rounded-xl border border-[#E2E2EA] bg-[#FAFAFC] py-3 pl-11 pr-4 text-sm text-[#131316] transition focus:border-[#6445F5] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#131316]"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-4 top-3.5 h-4 w-4 text-[#6E6E77]" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-[#E2E2EA] bg-[#FAFAFC] py-3 pl-11 pr-4 text-sm text-[#131316] transition focus:border-[#6445F5] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-[#131316]"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-4 top-3.5 h-4 w-4 text-[#6E6E77]" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={mode === 'register' ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? 'Minimum 8 characters' : 'Enter your password'}
                  className="w-full rounded-xl border border-[#E2E2EA] bg-[#FAFAFC] py-3 pl-11 pr-11 text-sm text-[#131316] transition focus:border-[#6445F5] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3.5 top-3 cursor-pointer rounded-full p-1 text-[#6E6E77] hover:text-[#6445F5]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {mode === 'register' && (
                <div className="mt-2 space-y-1.5 px-1">
                  <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
                    {[1, 2, 3, 4].map((step) => (
                      <div
                        key={step}
                        className={`h-1.5 rounded-full transition-colors ${
                          strength.score >= step ? strength.barClass : 'bg-slate-200'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-[#6E6E77]">
                    {strength.label ? (
                      <>
                        Strength: <span className="font-semibold text-[#131316]">{strength.label}</span> ·{' '}
                      </>
                    ) : null}
                    Minimum 8 characters required.
                  </p>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="turie-btn-primary mt-2 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#131316] py-3.5 text-sm font-bold text-white hover:bg-[#27272D] focus:outline-none focus:ring-2 focus:ring-[#6445F5] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-[#6E6E77]">
            Seeded development accounts are documented in <span className="font-mono font-semibold text-[#131316]">README.md</span>.
          </p>
        </div>
      </main>
    </div>
  );
}
