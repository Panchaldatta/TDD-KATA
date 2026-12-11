import { FormEvent, useState } from 'react';
import {
  ArrowRight,
  CalendarCheck,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Ticket,
  User as UserIcon,
} from 'lucide-react';
import { ApiError, authApi } from '../api/client';
import type { User } from '../types';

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
  if (score === 2) return { score: 2, label: 'Fair', barClass: 'bg-[#FFA33B]' };
  if (score === 3) return { score: 3, label: 'Good', barClass: 'bg-blue-500' };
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
    <div className="grid min-h-screen bg-[#F7F9F9] lg:grid-cols-12">
      {/* Left Turie Coral Hero Showcase (#FD4621) */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#FD4621] p-12 text-white lg:col-span-6 lg:flex xl:p-16">
        <div className="pointer-events-none absolute -right-28 -top-28 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-[#071516]/20 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#FD4621] shadow-lg">
            <Ticket className="h-5 w-5" />
          </div>
          <div>
            <span className="text-xl font-bold tracking-tight">EventPulse</span>
            <p className="text-xs text-white/80">Live Experiences Crafted Simply</p>
          </div>
        </div>

        <div className="relative my-auto max-w-lg space-y-6">
          <span className="turie-script inline-block text-2xl text-white/95">
            Welcome to EventPulse
          </span>
          <h1 className="text-5xl font-bold leading-[1.08] tracking-tight">
            The live event destinations
          </h1>
          <p className="text-base text-white/90">
            Exotic concerts, tech summits, sports finals & theatre shows — book seats with
            atomic precision.
          </p>

          {/* Turie Rotated Layered Photo Collage */}
          <div className="relative flex items-center gap-4 pt-3">
            <div className="w-52 -rotate-3 overflow-hidden rounded-2xl border-4 border-white bg-white shadow-2xl">
              <img
                src="/images/concert.jpg"
                alt="Live music concert"
                className="h-36 w-full object-cover"
              />
              <div className="p-2.5 text-[#071516]">
                <p className="text-xs font-bold">Symphony Under Stars</p>
                <p className="text-[11px] font-semibold text-[#FD4621]">From ₹2,499 / seat</p>
              </div>
            </div>
            <div className="w-48 translate-y-4 rotate-3 overflow-hidden rounded-2xl border-4 border-white bg-white shadow-2xl">
              <img
                src="/images/conference.jpg"
                alt="Tech summit"
                className="h-32 w-full object-cover"
              />
              <div className="p-2.5 text-[#071516]">
                <p className="text-xs font-bold">FastAPI & AI Summit</p>
                <p className="text-[11px] font-semibold text-[#FD4621]">85 seats open</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-4">
            <div className="flex items-center gap-2.5 rounded-2xl bg-black/15 px-4 py-3 backdrop-blur-sm">
              <CalendarCheck className="h-4 w-4 shrink-0 text-white" />
              <span className="text-xs font-semibold">Zero-Overbooking Lock</span>
            </div>
            <div className="flex items-center gap-2.5 rounded-2xl bg-black/15 px-4 py-3 backdrop-blur-sm">
              <ShieldCheck className="h-4 w-4 shrink-0 text-white" />
              <span className="text-xs font-semibold">Free Pre-Event Cancel</span>
            </div>
          </div>
        </div>

        <p className="relative text-xs text-white/75">
          Secured with Argon2id · HS256 JWT · HttpOnly Cookie + CSRF
        </p>
      </aside>

      {/* Right Clean Auth Card */}
      <main className="flex items-center justify-center px-4 py-12 sm:px-8 lg:col-span-6">
        <div className="w-full max-w-md rounded-3xl border border-[#071516]/5 bg-white p-8 turie-card-shadow">
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FD4621] text-white shadow">
              <Ticket className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#071516]">EventPulse</h2>
              <p className="text-xs text-[#5F556A]">Live Events & Passes</p>
            </div>
          </div>

          <div className="mb-6">
            <span className="turie-script text-lg text-[#FD4621]">
              {mode === 'login' ? 'Welcome back' : 'Start your journey'}
            </span>
            <h2 className="mt-0.5 text-2xl font-bold tracking-tight text-[#071516]">
              {mode === 'login' ? 'Sign in to EventPulse' : 'Create your account'}
            </h2>
            <p className="mt-1 text-sm text-[#5F556A]">
              {mode === 'login'
                ? 'Enter your credentials to explore and book upcoming events.'
                : 'Register once to reserve seats and access instant digital passes.'}
            </p>
          </div>

          <div className="mb-6 grid grid-cols-2 rounded-full bg-[#F2F5F5] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`cursor-pointer rounded-full py-2 text-xs font-bold uppercase tracking-wide transition ${
                mode === 'login'
                  ? 'bg-[#071516] text-white shadow-sm'
                  : 'text-[#5F556A] hover:text-[#071516]'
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
              className={`cursor-pointer rounded-full py-2 text-xs font-bold uppercase tracking-wide transition ${
                mode === 'register'
                  ? 'bg-[#071516] text-white shadow-sm'
                  : 'text-[#5F556A] hover:text-[#071516]'
              }`}
            >
              Register
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#071516]"
                >
                  Full Name
                </label>
                <div className="relative">
                  <UserIcon className="pointer-events-none absolute left-4 top-3.5 h-4 w-4 text-slate-400" />
                  <input
                    id="auth-name"
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full rounded-full border border-slate-200 bg-[#F7F9F9] py-3 pl-11 pr-4 text-sm text-[#071516] transition focus:border-[#FD4621] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#071516]"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-4 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-full border border-slate-200 bg-[#F7F9F9] py-3 pl-11 pr-4 text-sm text-[#071516] transition focus:border-[#FD4621] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#071516]"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-4 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={mode === 'register' ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? 'Minimum 8 characters' : 'Enter your password'}
                  className="w-full rounded-full border border-slate-200 bg-[#F7F9F9] py-3 pl-11 pr-11 text-sm text-[#071516] transition focus:border-[#FD4621] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3.5 top-3 cursor-pointer rounded-full p-1 text-slate-400 hover:text-[#FD4621]"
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
                  <p className="text-xs text-[#5F556A]">
                    {strength.label ? (
                      <>
                        Strength: <span className="font-semibold text-[#071516]">{strength.label}</span> ·{' '}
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
              className="mt-2 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#FD4621] py-3.5 text-sm font-bold text-white shadow-md shadow-[#FD4621]/25 transition hover:bg-[#E52700] focus:outline-none focus:ring-2 focus:ring-[#FD4621] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-[#5F556A]">
            Seeded development accounts are documented in <span className="font-mono font-semibold">README.md</span>.
          </p>
        </div>
      </main>
    </div>
  );
}
