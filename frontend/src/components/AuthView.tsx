import { FormEvent, useState } from 'react';
import {
  ArrowRight,
  CalendarCheck,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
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
  if (!password) return { score: 0, label: '', barClass: 'bg-white/10' };
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/[\d\W]/.test(password)) score += 1;

  if (score <= 1) return { score: 1, label: 'Weak', barClass: 'bg-rose-500' };
  if (score === 2) return { score: 2, label: 'Fair', barClass: 'bg-amber-500' };
  if (score === 3) return { score: 3, label: 'Good', barClass: 'bg-[#8B5CF6]' };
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
    <div className="grid min-h-screen bg-[#09090D] text-white lg:grid-cols-12">
      {/* Left District Cosmic Showcase */}
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-white/[0.07] bg-[#0B0A12] p-12 lg:col-span-6 lg:flex xl:p-16">
        <div className="pointer-events-none absolute -right-28 -top-28 h-[420px] w-[420px] rounded-full bg-[#7C3AED]/25 blur-[130px]" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-[#A855F7]/15 blur-[120px]" />

        <div className="relative flex items-center gap-3">
          <BrandLogo variant="on-dark" />
          <span className="hidden items-center gap-1 rounded-full border border-[#8B5CF6]/30 bg-[#7C3AED]/15 px-3 py-1 text-[11px] font-bold text-[#C4B5FD] sm:inline-flex">
            <Sparkles className="h-3 w-3" />
            Going-Out &amp; Live Events
          </span>
        </div>

        <div className="relative my-auto max-w-lg space-y-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-[#C4B5FD]">
            Enter the District
          </span>
          <h1 className="text-5xl font-extrabold leading-[1.06] tracking-tight text-white">
            Your pass to the city&apos;s finest live nights.
          </h1>
          <p className="text-base text-slate-400">
            Concerts, stadium showdowns, AI summits &amp; stage theatre — discover shows and lock seats in seconds.
          </p>

          {/* District Vertical Poster Cards Preview */}
          <div className="relative grid grid-cols-2 gap-4 pt-2">
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#14131D] shadow-2xl">
              <div className="relative h-36">
                <img
                  src="/images/concert.jpg"
                  alt="Live music concert"
                  className="h-full w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#14131D] via-transparent to-transparent" />
                <span className="absolute left-2.5 top-2.5 rounded-full bg-[#7C3AED] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                  Live Concert
                </span>
              </div>
              <div className="p-3.5">
                <p className="text-sm font-bold text-white">Symphony Under Stars</p>
                <p className="mt-0.5 text-xs font-bold text-[#A78BFA]">From ₹2,499 / seat</p>
              </div>
            </div>

            <div className="translate-y-4 overflow-hidden rounded-2xl border border-white/10 bg-[#14131D] shadow-2xl">
              <div className="relative h-36">
                <img
                  src="/images/sports.jpg"
                  alt="Stadium clash"
                  className="h-full w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#14131D] via-transparent to-transparent" />
                <span className="absolute left-2.5 top-2.5 rounded-full bg-amber-500 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-black">
                  Filling Fast
                </span>
              </div>
              <div className="p-3.5">
                <p className="text-sm font-bold text-white">Champions T20 Clash</p>
                <p className="mt-0.5 text-xs font-bold text-[#A78BFA]">Wankhede Stadium</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-4">
            <div className="flex items-center gap-2.5 rounded-2xl border border-white/[0.08] bg-white/[0.03] px-4 py-3 backdrop-blur-sm">
              <CalendarCheck className="h-4 w-4 shrink-0 text-[#A78BFA]" />
              <span className="text-xs font-semibold text-slate-200">Zero-Overbooking Lock</span>
            </div>
            <div className="flex items-center gap-2.5 rounded-2xl border border-white/[0.08] bg-white/[0.03] px-4 py-3 backdrop-blur-sm">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
              <span className="text-xs font-semibold text-slate-200">Free Pre-Event Cancel</span>
            </div>
          </div>
        </div>

        <p className="relative text-xs text-slate-500">
          Secured with Argon2id · HS256 JWT · HttpOnly Cookie + CSRF
        </p>
      </aside>

      {/* Right District Auth Card */}
      <main className="flex items-center justify-center px-4 py-12 sm:px-8 lg:col-span-6">
        <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#14131D] p-8 shadow-2xl">
          <div className="mb-6 flex items-center lg:hidden">
            <BrandLogo variant="on-dark" size="sm" />
          </div>

          <div className="mb-6">
            <span className="text-xs font-bold uppercase tracking-widest text-[#A78BFA]">
              {mode === 'login' ? 'Welcome back' : 'Join the District'}
            </span>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-white">
              {mode === 'login' ? 'Sign in to EventPulse' : 'Create your account'}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              {mode === 'login'
                ? 'Access curated live shows, seat maps, and digital gate passes.'
                : 'Register once to reserve seats and receive instant scannable passes.'}
            </p>
          </div>

          <div className="mb-6 grid grid-cols-2 rounded-full border border-white/[0.08] bg-[#0B0A11] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`cursor-pointer rounded-full py-2 text-xs font-bold uppercase tracking-wider transition ${
                mode === 'login'
                  ? 'bg-[#7C3AED] text-white shadow-md shadow-[#7C3AED]/30'
                  : 'text-slate-400 hover:text-white'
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
              className={`cursor-pointer rounded-full py-2 text-xs font-bold uppercase tracking-wider transition ${
                mode === 'register'
                  ? 'bg-[#7C3AED] text-white shadow-md shadow-[#7C3AED]/30'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Register
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-300"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-300"
                >
                  Full Name
                </label>
                <div className="relative">
                  <UserIcon className="pointer-events-none absolute left-4 top-3.5 h-4 w-4 text-slate-500" />
                  <input
                    id="auth-name"
                    type="text"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full rounded-full border border-white/10 bg-[#0B0A11] py-3 pl-11 pr-4 text-sm text-white placeholder-slate-500 transition focus:border-[#8B5CF6] focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-300"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-4 top-3.5 h-4 w-4 text-slate-500" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-full border border-white/10 bg-[#0B0A11] py-3 pl-11 pr-4 text-sm text-white placeholder-slate-500 transition focus:border-[#8B5CF6] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-300"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-4 top-3.5 h-4 w-4 text-slate-500" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={mode === 'register' ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? 'Minimum 8 characters' : 'Enter your password'}
                  className="w-full rounded-full border border-white/10 bg-[#0B0A11] py-3 pl-11 pr-11 text-sm text-white placeholder-slate-500 transition focus:border-[#8B5CF6] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3.5 top-3 cursor-pointer rounded-full p-1 text-slate-500 hover:text-[#A78BFA]"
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
                          strength.score >= step ? strength.barClass : 'bg-white/10'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-slate-400">
                    {strength.label ? (
                      <>
                        Strength: <span className="font-semibold text-white">{strength.label}</span> ·{' '}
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
              className="turie-btn-primary mt-2 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#7C3AED] py-3.5 text-sm font-bold text-white shadow-lg shadow-[#7C3AED]/30 hover:bg-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6] focus:ring-offset-2 focus:ring-offset-[#14131D] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-500">
            Seeded development accounts are documented in <span className="font-mono font-semibold text-slate-300">README.md</span>.
          </p>
        </div>
      </main>
    </div>
  );
}
