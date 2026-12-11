import { FormEvent, useState } from 'react';
import { Eye, EyeOff, Lock, Mail, Ticket, User as UserIcon } from 'lucide-react';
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
  const [rememberMe, setRememberMe] = useState(true);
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
    <div className="flex min-h-screen items-center justify-center bg-[#F8F9FB] px-4 py-10">
      <div className="w-full max-w-[420px] rounded-[32px] bg-white p-8 shadow-[0_20px_50px_rgba(17,24,39,0.07)]">
        {/* Top Brand + Title (Evenro 06_Sign in) */}
        <div className="mb-7 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FF6B00] text-white shadow-md shadow-orange-500/25">
            <Ticket className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#1E202A]">
            {mode === 'login' ? 'Sign in' : 'Sign up'}
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            {mode === 'login'
              ? 'Enter your credentials to sign in to your account'
              : 'Create your EventPulse account to book live events'}
          </p>
        </div>

        {/* Hidden/accessible mode tabs preserving Login/Register test buttons */}
        <div className="mb-6 grid grid-cols-2 rounded-2xl bg-[#F3F4F6] p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`cursor-pointer rounded-xl py-2 text-xs font-extrabold uppercase tracking-wide transition ${
              mode === 'login'
                ? 'bg-white text-[#FF6B00] shadow-sm'
                : 'text-slate-500 hover:text-slate-900'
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
            className={`cursor-pointer rounded-xl py-2 text-xs font-extrabold uppercase tracking-wide transition ${
              mode === 'register'
                ? 'bg-white text-[#FF6B00] shadow-sm'
                : 'text-slate-500 hover:text-slate-900'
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
              <label htmlFor="auth-name" className="sr-only">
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
                  placeholder="Type your full name"
                  className="w-full rounded-2xl border border-slate-200 bg-white py-3.5 pl-11 pr-4 text-sm text-[#1E202A] placeholder-slate-400 transition focus:border-[#FF6B00] focus:outline-none focus:ring-2 focus:ring-orange-100"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="sr-only">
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
                placeholder="Type your email"
                className="w-full rounded-2xl border border-slate-200 bg-white py-3.5 pl-11 pr-4 text-sm text-[#1E202A] placeholder-slate-400 transition focus:border-[#FF6B00] focus:outline-none focus:ring-2 focus:ring-orange-100"
              />
            </div>
          </div>

          <div>
            <label htmlFor="auth-password" className="sr-only">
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
                placeholder={mode === 'register' ? 'Create password (8+ chars)' : 'Type your password'}
                className="w-full rounded-2xl border border-slate-200 bg-white py-3.5 pl-11 pr-11 text-sm text-[#1E202A] placeholder-slate-400 transition focus:border-[#FF6B00] focus:outline-none focus:ring-2 focus:ring-orange-100"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3.5 top-3 cursor-pointer rounded-lg p-1 text-slate-400 hover:text-[#FF6B00]"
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

          {mode === 'login' && (
            <div className="flex items-center justify-between pt-0.5 text-sm">
              <button
                type="button"
                role="switch"
                aria-checked={rememberMe}
                onClick={() => setRememberMe((v) => !v)}
                className="inline-flex cursor-pointer items-center gap-2.5 text-slate-700"
              >
                <span
                  className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors ${
                    rememberMe ? 'bg-[#FF6B00]' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                      rememberMe ? 'translate-x-4' : 'translate-x-1'
                    }`}
                  />
                </span>
                <span className="text-xs font-semibold text-[#1E202A]">Remember Me</span>
              </button>
              <span className="text-xs font-semibold text-[#FF6B00]">
                Secure Cookie Session
              </span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 w-full cursor-pointer rounded-2xl bg-[#222531] py-3.5 text-sm font-extrabold uppercase tracking-wider text-white shadow-md transition hover:bg-[#14161E] focus:outline-none focus:ring-2 focus:ring-[#FF6B00] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
          </button>
        </form>

        <div className="my-6 flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-200" />
          <span className="text-xs font-medium text-slate-400">EventPulse</span>
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        <p className="text-center text-xs text-slate-500">
          {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login');
              setError(null);
            }}
            className="cursor-pointer font-bold text-[#FF6B00] hover:underline"
          >
            {mode === 'login' ? 'Sign Up' : 'Sign In'}
          </button>
        </p>
      </div>
    </div>
  );
}
