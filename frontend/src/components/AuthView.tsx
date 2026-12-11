import { FormEvent, useState } from 'react';
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Lock,
  Mail,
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
  if (!password) return { score: 0, label: '', barClass: 'bg-[#E6E6EB]' };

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

  function switchMode(next: 'login' | 'register') {
    setMode(next);
    setError(null);
  }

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
    <div className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-gradient-to-b from-[#FFFFFF] via-[#FAFAFC] to-[#F6F5F1] text-[#131316]">
      {/* Subtle District Ambient Aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_70%_55%_at_50%_0%,rgba(100,69,245,0.09),transparent_72%)]"
      />

      {/* Minimal Top Navigation Bar matching Site Header */}
      <header className="relative mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5 sm:px-8">
        <BrandLogo variant="on-light" />
        <span className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-[#E6E6EB] bg-white px-3.5 py-1.5 text-xs font-medium text-[#545459] shadow-sm">
          <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
          <span className="hidden sm:inline">All box-office systems operational</span>
          <span className="sm:hidden">Box-office live</span>
        </span>
      </header>

      {/* Centered Clean District Auth Card */}
      <main className="relative mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center px-4 py-6">
        <div className="rounded-[28px] border border-[#E6E6EB] bg-white p-7 shadow-[0_24px_60px_-24px_rgba(19,19,22,0.12)] sm:p-9">
          {/* Fanned Event Poster Trio */}
          <div className="mb-5 flex items-center gap-3">
            <div className="flex items-center -space-x-2.5" aria-hidden="true">
              <img
                src="/images/concert.jpg"
                alt=""
                className="h-10 w-8 -rotate-6 rounded-lg border-2 border-white object-cover shadow-sm"
              />
              <img
                src="/images/sports.jpg"
                alt=""
                className="relative z-10 h-10 w-8 rounded-lg border-2 border-white object-cover shadow-sm"
              />
              <img
                src="/images/theatre.jpg"
                alt=""
                className="h-10 w-8 rotate-6 rounded-lg border-2 border-white object-cover shadow-sm"
              />
            </div>
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6445F5]">
              Concerts · Sports · Theatre
            </span>
          </div>

          <div key={mode} className="turie-slide-text">
            <h1 className="text-2xl font-extrabold tracking-tight text-[#131316] sm:text-[26px]">
              {mode === 'login' ? 'Sign in to EventPulse' : 'Create your account'}
            </h1>
            <p className="mt-1.5 text-sm text-[#6E6E77]">
              {mode === 'login'
                ? 'Manage your bookings, scannable passes, and upcoming shows.'
                : 'One account to book upcoming seats with instant QR passes.'}
            </p>
          </div>

          {/* Underline Tabs Matching Main Navbar Style */}
          <div
            className="mb-6 mt-5 flex gap-6 border-b border-[#ECECF2]"
            role="tablist"
            aria-label="Authentication mode"
          >
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`relative cursor-pointer pb-3 text-sm font-bold transition ${
                mode === 'login' ? 'text-[#6445F5]' : 'text-[#6E6E77] hover:text-[#131316]'
              }`}
            >
              Login
              {mode === 'login' && (
                <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-[#6445F5]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`relative cursor-pointer pb-3 text-sm font-bold transition ${
                mode === 'register' ? 'text-[#6445F5]' : 'text-[#6E6E77] hover:text-[#131316]'
              }`}
            >
              Register
              {mode === 'register' && (
                <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-[#6445F5]" />
              )}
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
                  className="mb-1.5 block text-xs font-semibold text-[#131316]"
                >
                  Full Name
                </label>
                <div className="relative">
                  <UserIcon className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#6E6E77]" />
                  <input
                    id="auth-name"
                    type="text"
                    required
                    minLength={2}
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="h-11 w-full rounded-xl border border-[#E2E2EA] bg-[#FAFAFC] pl-10 pr-4 text-sm text-[#131316] transition placeholder:text-[#9898A3] focus:border-[#6445F5] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#6445F5]/10"
                  />
                </div>
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="mb-1.5 block text-xs font-semibold text-[#131316]"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#6E6E77]" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-11 w-full rounded-xl border border-[#E2E2EA] bg-[#FAFAFC] pl-10 pr-4 text-sm text-[#131316] transition placeholder:text-[#9898A3] focus:border-[#6445F5] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#6445F5]/10"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="mb-1.5 block text-xs font-semibold text-[#131316]"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#6E6E77]" />
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  minLength={mode === 'register' ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'register' ? 'Minimum 8 characters' : 'Enter your password'}
                  className="h-11 w-full rounded-xl border border-[#E2E2EA] bg-[#FAFAFC] pl-10 pr-11 text-sm text-[#131316] transition placeholder:text-[#9898A3] focus:border-[#6445F5] focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#6445F5]/10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-2.5 cursor-pointer rounded-full p-1 text-[#6E6E77] transition hover:text-[#6445F5]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              {mode === 'register' && (
                <div className="mt-2.5 space-y-1.5">
                  <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
                    {[1, 2, 3, 4].map((step) => (
                      <div
                        key={step}
                        className={`h-1 rounded-full transition-colors ${
                          strength.score >= step ? strength.barClass : 'bg-[#E6E6EB]'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#6E6E77]">
                    <span className="inline-flex items-center gap-1">
                      <Check
                        className={`h-3 w-3 ${
                          password.length >= 8 ? 'text-emerald-600' : 'text-[#A1A1AE]'
                        }`}
                      />
                      At least 8 characters
                    </span>
                    {strength.label && (
                      <span className="font-semibold text-[#131316]">{strength.label}</span>
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="turie-btn-primary mt-2 inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#131316] text-sm font-bold text-white hover:bg-[#6445F5] focus:outline-none focus:ring-2 focus:ring-[#6445F5] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-[#6E6E77]">
            {mode === 'login' ? (
              <>
                New to EventPulse?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className="cursor-pointer font-bold text-[#6445F5] hover:underline"
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="cursor-pointer font-bold text-[#6445F5] hover:underline"
                >
                  Sign in
                </button>
              </>
            )}
          </p>
        </div>
      </main>

      {/* Clean Minimal Bottom Footer */}
      <footer className="relative mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-2 px-6 py-5 text-xs text-[#6E6E77] sm:flex-row sm:px-8">
        <span>Instant Digital Passes · Atomic Seat Lock · Free Cancellation</span>
        <span className="font-mono">© 2026 EventPulse Ticketing</span>
      </footer>
    </div>
  );
}
