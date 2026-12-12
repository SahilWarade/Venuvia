import { CheckCircle2, Eye, EyeOff, UserPlus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ApiClientError } from '../services/api';

export function RegisterPage() {
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [createdEmail, setCreatedEmail] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFieldError(null);
    setApiError(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      setFieldError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFieldError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setFieldError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setFieldError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await register(trimmedName, trimmedEmail, password);
      setCreatedEmail(user.email);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setApiError(err.message);
      } else {
        setApiError('Unable to create your account right now.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (createdEmail) {
    return (
      <section className="max-w-md mx-auto my-14 px-4">
        <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-8 text-center space-y-4">
          <div className="mx-auto w-12 h-12 rounded-full bg-emerald-50 text-brand-emerald flex items-center justify-center">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold text-brand-navy">
            Account Created
          </h1>
          <p className="text-sm text-brand-muted">
            Your Venuvia account for{' '}
            <strong className="text-brand-navy">{createdEmail}</strong> is
            ready. Sign in to explore upcoming events and book tickets.
          </p>
          <Link
            to="/login"
            className="inline-flex w-full justify-center items-center px-5 py-3 rounded-xl bg-brand-primary hover:bg-brand-primaryHover text-white text-sm font-semibold transition-colors"
          >
            Continue to Login
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-md mx-auto my-12 px-4">
      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-8 space-y-6">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 text-brand-primary text-sm font-semibold">
            <UserPlus className="w-4 h-4" />
            Join Venuvia
          </div>
          <h1 className="text-2xl font-bold text-brand-navy">
            Create your Venuvia account
          </h1>
          <p className="text-sm text-brand-muted">
            Discover and book live experiences across India.
          </p>
        </div>

        {(fieldError || apiError) && (
          <div
            role="alert"
            className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-brand-error"
          >
            {fieldError ?? apiError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="register-name"
              className="block text-sm font-medium text-brand-navy"
            >
              Full name
            </label>
            <input
              id="register-name"
              type="text"
              required
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Aarav Kulkarni"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-violet focus:border-brand-violet"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="register-email"
              className="block text-sm font-medium text-brand-navy"
            >
              Email address
            </label>
            <input
              id="register-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-violet focus:border-brand-violet"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="register-password"
              className="block text-sm font-medium text-brand-navy"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="register-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-11 text-sm text-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-violet focus:border-brand-violet"
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-brand-muted hover:text-brand-navy"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="register-confirm-password"
              className="block text-sm font-medium text-brand-navy"
            >
              Confirm password
            </label>
            <div className="relative">
              <input
                id="register-confirm-password"
                type={showConfirm ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-11 text-sm text-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-violet focus:border-brand-violet"
              />
              <button
                type="button"
                aria-label={
                  showConfirm ? 'Hide confirmation' : 'Show confirmation'
                }
                onClick={() => setShowConfirm((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-brand-muted hover:text-brand-navy"
              >
                {showConfirm ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-brand-primary hover:bg-brand-primaryHover text-white text-sm font-semibold transition-colors disabled:opacity-60"
          >
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="text-center text-sm text-brand-muted">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-brand-primary hover:underline"
          >
            Login here
          </Link>
        </p>
      </div>
    </section>
  );
}
