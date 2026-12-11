import { FormEvent, useState } from 'react';
import {
  Calendar,
  CalendarCheck,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MapPin,
  ShieldCheck,
  Sparkles,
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
  if (score === 2) return { score: 2, label: 'Fair', barClass: 'bg-amber-500' };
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
    <div className="grid min-h-screen bg-[#F8F9FB] lg:grid-cols-12">
      {/* Left Brand Showcase (Evenro Dark Charcoal + Orange) */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#1B1D28] via-[#222531] to-[#2C3042] p-10 text-white lg:col-span-6 lg:flex xl:p-14">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#FF6B00]/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-orange-400/15 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FF6B00] text-white shadow-lg">
            <Ticket className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xl font-extrabold tracking-tight">EventPulse</span>
            <p className="text-xs text-slate-300">Live Events & Digital Passes</p>
          </div>
        </div>

        <div className="relative my-auto max-w-lg space-y-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-semibold text-orange-300 backdrop-blur">
            <Sparkles className="h-3.5 w-3.5" />
            Concerts · Conferences · Sports · Theatre
          </span>

          <h1 className="text-4xl font-extrabold leading-tight tracking-tight">
            Find amazing events & book your pass in seconds.
          </h1>
          <p className="text-base leading-relaxed text-slate-300">
            Browse curated live shows, filter by city, category, date, or budget, and unlock
            instant perforated digital passes.
          </p>

          {/* Evenro Featured Card Preview */}
          <div className="overflow-hidden rounded-3xl bg-white p-4 text-[#1E202A] shadow-2xl">
            <div className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-[#FF6B00] via-orange-500 to-rose-500 px-5 py-4 text-white">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-white/85">
                  Popular Tonight
                </span>
                <h2 className="mt-0.5 text-lg font-extrabold">Symphony Under the Stars</h2>
              </div>
              <span className="rounded-lg bg-black/25 px-2.5 py-1 font-mono text-xs font-semibold">
                CONC-2026-AR
              </span>
            </div>
            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 px-1">
              <div className="space-y-1 text-xs text-slate-600">
                <p className="flex items-center gap-1.5 font-medium">
                  <MapPin className="h-3.5 w-3.5 text-[#FF6B00]" />
                  Jawaharlal Nehru Stadium, New Delhi
                </p>
                <p className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[#FF6B00]" />
                  120 seats available · Instant Pass
                </p>
              </div>
              <span className="rounded-xl bg-[#FFF1E6] px-3 py-1.5 text-sm font-extrabold text-[#FF6B00]">
                ₹2,499
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="flex items-center gap-2.5 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
              <CalendarCheck className="h-4 w-4 shrink-0 text-[#FF6B00]" />
              <span className="text-xs font-medium text-slate-200">
                Atomic Seat Guarantee
              </span>
            </div>
            <div className="flex items-center gap-2.5 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
              <span className="text-xs font-medium text-slate-200">
                Pre-Showtime Cancellation
              </span>
            </div>
          </div>
        </div>

        <p className="relative text-xs text-slate-400">
          Secured with Argon2id, HttpOnly JWT Sessions & CSRF Protection
        </p>
      </aside>

      {/* Right Auth Form Panel (Evenro 06_Sign in style) */}
      <main className="flex items-center justify-center px-4 py-12 sm:px-8 lg:col-span-6">
        <div className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-8 shadow-[0_12px_36px_rgba(17,24,39,0.06)]">
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#222531] text-white shadow">
              <Ticket className="h-5 w-5 text-[#FF6B00]" />
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-[#1E202A]">EventPulse</h2>
              <p className="text-xs text-slate-500">Live Events & Digital Passes</p>
            </div>
          </div>

          <div className="mb-6">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#1E202A]">
              {mode === 'login' ? 'Sign in' : 'Create account'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {mode === 'login'
                ? 'Enter your credentials to sign in to your account.'
                : 'Join EventPulse to book tickets and manage passes.'}
            </p>
          </div>

          <div className="mb-6 grid grid-cols-2 rounded-2xl bg-[#F3F4F6] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`cursor-pointer rounded-xl py-2 text-sm font-bold transition ${
                mode === 'login'
                  ? 'bg-white text-[#FF6B00] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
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
              className={`cursor-pointer rounded-xl py-2 text-sm font-bold transition ${
                mode === 'register'
                  ? 'bg-white text-[#FF6B00] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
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
                  className="mb-1.5 block text-sm font-semibold text-[#1E202A]"
                >
                  Full Name
                </label>
                <div className="relative">
                  <UserIcon className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                  <input
                    id="auth-name"
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full rounded-2xl border border-slate-200 bg-[#F8F9FB] py-3 pl-10 pr-3.5 text-sm transition focus:border-[#FF6B00] focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-200"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="mb-1.5 block text-sm font-semibold text-[#1E202A]"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Type your email"
                  className="w-full rounded-2xl border border-slate-200 bg-[#F8F9FB] py-3 pl-10 pr-3.5 text-sm transition focus:border-[#FF6B00] focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-200"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="mb-1.5 block text-sm font-semibold text-[#1E202A]"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={mode === 'register' ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? 'Minimum 8 characters' : 'Type your password'}
                  className="w-full rounded-2xl border border-slate-200 bg-[#F8F9FB] py-3 pl-10 pr-10 text-sm transition focus:border-[#FF6B00] focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-200"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-3 cursor-pointer rounded-lg p-1 text-slate-400 hover:text-[#FF6B00]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {mode === 'register' && (
                <div className="mt-2 space-y-1.5">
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
                  <p className="text-xs text-slate-500">
                    {strength.label ? (
                      <>
                        Strength: <span className="font-semibold text-[#1E202A]">{strength.label}</span> ·{' '}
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
              className="w-full cursor-pointer rounded-2xl bg-[#222531] py-3.5 text-sm font-bold tracking-wide text-white shadow-sm transition hover:bg-[#161822] focus:outline-none focus:ring-2 focus:ring-[#FF6B00] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-400">
            Seeded development accounts are documented in <span className="font-mono">README.md</span>.
          </p>
        </div>
      </main>
    </div>
  );
}
