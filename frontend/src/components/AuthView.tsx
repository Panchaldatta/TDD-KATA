import { FormEvent, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Check,
  Drama,
  Eye,
  EyeOff,
  Home,
  Lock,
  Mail,
  Music,
  QrCode,
  ShieldCheck,
  Trophy,
  User as UserIcon,
} from 'lucide-react';
import { ApiError, authApi } from '../api/client';
import type { User } from '../types';

interface AuthViewProps {
  onAuthenticated: (user: User) => void;
  portal?: 'user' | 'admin';
  initialMode?: 'login' | 'register';
  onSwitchPortal?: (portal: 'user' | 'admin') => void;
}

const SHOWCASE_CATEGORIES = [
  { label: 'Concerts', icon: Music },
  { label: 'Sports', icon: Trophy },
  { label: 'Theatre', icon: Drama },
  { label: 'Festivals', icon: Calendar },
];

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
  if (score === 3) return { score: 3, label: 'Good', barClass: 'bg-[#7C3AED]' };
  return { score: 4, label: 'Strong', barClass: 'bg-emerald-500' };
}

export function AuthView({
  onAuthenticated,
  portal = 'user',
  initialMode = 'login',
  onSwitchPortal,
}: AuthViewProps) {
  const isAdminPortal = portal === 'admin';
  const [mode, setMode] = useState<'login' | 'register'>(
    isAdminPortal ? 'login' : initialMode
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [infoNote, setInfoNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const strength = getPasswordStrength(password);

  function switchMode(next: 'login' | 'register') {
    if (isAdminPortal && next === 'register') return;
    setMode(next);
    setError(null);
    setInfoNote(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setInfoNote(null);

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
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-[#EFEBF9] via-[#E9E4F7] to-[#DFD9F4] p-3 sm:p-6 lg:p-10">
      {/* Main Split Card (locked desktop height so Sign In and Sign Up never jump size) */}
      <div className="relative grid w-full max-w-[1040px] overflow-hidden rounded-[28px] bg-white shadow-[0_32px_90px_-24px_rgba(67,44,132,0.28)] ring-1 ring-black/5 lg:h-[720px] lg:grid-cols-12">
        {/* LEFT PANE: Full-bleed Live Stage Video Showcase */}
        <section className="relative flex min-h-[250px] flex-col justify-between overflow-hidden bg-[#190F33] p-6 text-white sm:p-8 lg:col-span-6 lg:p-10">
          <video
            src="/videos/sign-up.mp4"
            poster="/images/concert.jpg"
            autoPlay
            muted
            loop
            playsInline
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          {/* Moody stage scrim for razor-sharp contrast */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1D103D]/95 via-[#131316]/30 to-[#131316]/45"
          />

          {/* Top Left Purple Ticket Brand Mark */}
          <div className="relative flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#6D28D9] text-white shadow-lg shadow-purple-900/40">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M4 7.5A2.5 2.5 0 0 1 6.5 5h11A2.5 2.5 0 0 1 20 7.5v2a2 2 0 1 0 0 4v3a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5v-3a2 2 0 1 0 0-4v-2Z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <path
                  d="M9.5 12h1.3l1-2.2 1.4 4.2 1-2h1.3"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span className="text-xl font-extrabold tracking-tight text-white">
              EventPulse<span className="text-[#A78BFA]">.</span>
            </span>
          </div>

          {/* Bottom Hero Copy + 4 Glass Category Tiles */}
          <div className="relative mt-auto pt-12">
            <div className="flex items-center gap-3">
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/80">
                Experience the extraordinary
              </span>
              <span className="h-[1.5px] w-12 bg-[#8B5CF6]" aria-hidden="true" />
            </div>

            <h2 className="mt-2.5 text-3xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-[38px]">
              {isAdminPortal ? (
                <>
                  Command every live
                  <br />
                  <span className="text-[#A78BFA]">venue &amp; drop.</span>
                </>
              ) : mode === 'login' ? (
                <>
                  Good to have you
                  <br />
                  <span className="text-[#A78BFA]">back in the crowd.</span>
                </>
              ) : (
                <>
                  Join the front row
                  <br />
                  <span className="text-[#A78BFA]">of live culture.</span>
                </>
              )}
            </h2>

            <p className="mt-3 text-xs font-medium text-white/75 sm:text-sm">
              More moments. More memories. More live events.
            </p>

            {/* 4 Frosted Category Icons */}
            <div className="mt-6 grid grid-cols-4 gap-2.5 sm:max-w-sm">
              {SHOWCASE_CATEGORIES.map(({ label, icon: Icon }) => (
                <div key={label} className="flex flex-col items-center gap-1.5 text-center">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white backdrop-blur-md transition hover:bg-white/20">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="text-[11px] font-semibold text-white/85">{label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* RIGHT PANE: Bright White Daylight Form Sanctuary */}
        <section className="relative flex flex-col justify-between overflow-hidden bg-white px-6 pb-28 pt-6 sm:px-10 sm:pb-32 sm:pt-7 lg:col-span-6 lg:h-[720px] lg:px-12 lg:pb-28 lg:pt-6">
          {/* Subtle decorative blobs matching reference */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 top-1/4 h-36 w-28 rotate-12 rounded-full bg-[#F3EFFE]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-8 top-0 h-28 w-28 rounded-full bg-[#F8F6FE]"
          />

          {/* Festival tent, Ferris wheel & crowd artwork anchored dead-flush along bottom edge */}
          <img
            src="/images/auth-festival-artwork.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 w-full select-none object-cover object-bottom opacity-85"
          />

          {/* Top Bar */}
          <div className="relative z-10 flex items-center justify-between gap-2">
            {onSwitchPortal ? (
              <button
                type="button"
                onClick={() => onSwitchPortal(isAdminPortal ? 'user' : 'admin')}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E6E0FC] bg-[#F6F3FF] px-3 py-1.5 text-[11px] font-bold text-[#6D28D9] transition hover:border-[#7C3AED] hover:bg-[#EDE7FE]"
              >
                <span>{isAdminPortal ? '← User Portal' : 'Admin Portal'}</span>
              </button>
            ) : (
              <span />
            )}

            <button
              type="button"
              onClick={() => {
                if (isAdminPortal && onSwitchPortal) {
                  onSwitchPortal('user');
                } else {
                  switchMode('login');
                }
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E6E6EB] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#131316] shadow-sm transition hover:border-[#7C3AED] hover:text-[#7C3AED]"
            >
              <Home className="h-3.5 w-3.5 text-[#545459]" />
              <span>Back to Home</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#7C3AED]" />
            </button>
          </div>

          {/* Center Form Block */}
          <div className="relative z-10 mx-auto my-auto w-full max-w-[390px] py-2">
            <div key={`${portal}-${mode}`} className="turie-slide-text">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#7C3AED]">
                {isAdminPortal
                  ? 'Admin Studio · /admin'
                  : mode === 'login'
                    ? 'Welcome back'
                    : 'Create profile'}
              </p>
              <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-[#131316] sm:text-[34px]">
                {isAdminPortal ? (
                  <>
                    Admin{' '}
                    <span className="relative inline-block text-[#7C3AED]">
                      access.
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 84 12"
                        className="absolute -bottom-1.5 left-0 w-full text-[#7C3AED]"
                        fill="none"
                      >
                        <path
                          d="M2 9.5C24 2.5 56 2.5 82 6.5"
                          stroke="currentColor"
                          strokeWidth="3.2"
                          strokeLinecap="round"
                        />
                      </svg>
                    </span>
                  </>
                ) : mode === 'login' ? (
                  <>
                    Let&apos;s go{' '}
                    <span className="relative inline-block text-[#7C3AED]">
                      live.
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 84 12"
                        className="absolute -bottom-1.5 left-0 w-full text-[#7C3AED]"
                        fill="none"
                      >
                        <path
                          d="M2 9.5C24 2.5 56 2.5 82 6.5"
                          stroke="currentColor"
                          strokeWidth="3.2"
                          strokeLinecap="round"
                        />
                      </svg>
                    </span>
                  </>
                ) : (
                  <>
                    Grab your{' '}
                    <span className="relative inline-block text-[#7C3AED]">
                      pass.
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 84 12"
                        className="absolute -bottom-1.5 left-0 w-full text-[#7C3AED]"
                        fill="none"
                      >
                        <path
                          d="M2 9.5C24 2.5 56 2.5 82 6.5"
                          stroke="currentColor"
                          strokeWidth="3.2"
                          strokeLinecap="round"
                        />
                      </svg>
                    </span>
                  </>
                )}
              </h1>
              <p className="mt-2.5 text-sm text-[#6E6E77]">
                {isAdminPortal
                  ? 'Sign in with an administrator account to manage events & seat inventory.'
                  : mode === 'login'
                    ? 'Sign in to discover your next unforgettable experience.'
                    : 'Create your account for concerts, stadium matches & theatre passes.'}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700"
              >
                {error}
              </div>
            )}

            {infoNote && (
              <div className="mt-4 rounded-xl border border-[#DDD6FE] bg-[#F5F3FF] px-4 py-2.5 text-xs font-medium text-[#5B21B6]">
                {infoNote}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              {mode === 'register' && (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#131316]"
                  >
                    <UserIcon className="h-3.5 w-3.5 text-[#545459]" />
                    <span>Full Name</span>
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    minLength={2}
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="h-11 w-full rounded-xl border border-[#E2E2EA] bg-white px-4 text-sm text-[#131316] transition placeholder:text-[#9898A3] focus:border-[#7C3AED] focus:outline-none focus:ring-4 focus:ring-[#7C3AED]/10"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#131316]"
                >
                  <Mail className="h-3.5 w-3.5 text-[#545459]" />
                  <span>Email Address</span>
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-11 w-full rounded-xl border border-[#E2E2EA] bg-white px-4 text-sm text-[#131316] transition placeholder:text-[#9898A3] focus:border-[#7C3AED] focus:outline-none focus:ring-4 focus:ring-[#7C3AED]/10"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-[#131316]"
                >
                  <Lock className="h-3.5 w-3.5 text-[#545459]" />
                  <span>Password</span>
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    minLength={mode === 'register' ? 8 : 1}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      mode === 'register' ? 'Minimum 8 characters' : 'Enter your password'
                    }
                    className="h-11 w-full rounded-xl border border-[#E2E2EA] bg-white pl-4 pr-11 text-sm text-[#131316] transition placeholder:text-[#9898A3] focus:border-[#7C3AED] focus:outline-none focus:ring-4 focus:ring-[#7C3AED]/10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-2.5 cursor-pointer rounded-full p-1 text-[#6E6E77] transition hover:text-[#7C3AED]"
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
                        Minimum 8 characters
                      </span>
                      {strength.label && (
                        <span className="font-semibold text-[#131316]">{strength.label}</span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {mode === 'login' && (
                <div className="flex items-center justify-between pt-0.5 text-xs">
                  <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-[#545459]">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 cursor-pointer rounded border-[#D4D4DD] accent-[#7C3AED]"
                    />
                    Remember me
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setInfoNote(
                        'Password resets are managed by your EventPulse admin or register a fresh account below.'
                      )
                    }
                    className="cursor-pointer font-semibold text-[#7C3AED] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="turie-btn-primary inline-flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] text-sm font-bold text-white shadow-[0_12px_28px_-8px_rgba(124,58,237,0.55)] hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-[#7C3AED] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting
                  ? 'Please wait...'
                  : mode === 'login'
                    ? 'Sign In'
                    : 'Create Account'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {/* Bottom Divider + Box-Office Guarantees */}
            <div className="my-4 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#ECECF2]" />
              <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#8E8E99]">
                Guaranteed Access
              </span>
              <div className="h-px flex-1 bg-[#ECECF2]" />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="flex items-center justify-center gap-2 rounded-xl border border-[#E6E6EB] bg-white px-3 py-2 text-xs font-semibold text-[#131316]">
                <QrCode className="h-3.5 w-3.5 text-[#7C3AED]" />
                Instant QR Pass
              </div>
              <div className="flex items-center justify-center gap-2 rounded-xl border border-[#E6E6EB] bg-white px-3 py-2 text-xs font-semibold text-[#131316]">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                Atomic Seat Lock
              </div>
            </div>

            <p className="mt-3.5 text-center text-xs text-[#6E6E77]">
              {isAdminPortal ? (
                onSwitchPortal ? (
                  <>
                    Looking for event tickets?{' '}
                    <button
                      type="button"
                      onClick={() => onSwitchPortal('user')}
                      className="cursor-pointer font-bold text-[#7C3AED] hover:underline"
                    >
                      Go to Customer Sign In
                    </button>
                  </>
                ) : (
                  'Protected administrator portal'
                )
              ) : mode === 'login' ? (
                <>
                  New to EventPulse?{' '}
                  <button
                    type="button"
                    aria-label="Register"
                    onClick={() => switchMode('register')}
                    className="cursor-pointer font-bold text-[#7C3AED] hover:underline"
                  >
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{' '}
                  <button
                    type="button"
                    aria-label="Login"
                    onClick={() => switchMode('login')}
                    className="cursor-pointer font-bold text-[#7C3AED] hover:underline"
                  >
                    Sign in
                  </button>
                </>
              )}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
