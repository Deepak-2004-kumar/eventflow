import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Lock, Mail, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../services/api';
import AuthSplitLayout from '../../components/layout/AuthSplitLayout';

const schema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.boolean().optional(),
});

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { rememberMe: true },
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const user = await login({ email: values.email, password: values.password });
      toast.success(`Welcome back, ${user.full_name}!`);
      const from = location.state?.from?.pathname;
      if (from) return navigate(from, { replace: true });
      if (user.role === 'admin') navigate('/admin/dashboard', { replace: true });
      else if (user.role === 'organizer') navigate('/organizer/dashboard', { replace: true });
      else navigate('/attendee/dashboard', { replace: true });
    } catch (err) {
      setServerError(getErrorMessage(err, 'Invalid credentials'));
    }
  };

  const fillDemo = (email) => {
    setValue('email', email);
    setValue('password', 'EventFlow@2026!');
  };

  return (
    <AuthSplitLayout
      title="Welcome back"
      subtitle="Sign in to access your QR tickets, organizer studio, or admin console."
    >
      {serverError && (
        <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-[#0F172A]">Email Address</label>
          <div className="relative mt-1.5">
            <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="email"
              {...register('email')}
              placeholder="you@example.com"
              className="input-field pl-10"
            />
          </div>
          {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label className="block text-xs font-semibold text-[#0F172A]">Password</label>
            <Link to="/forgot-password" className="text-xs font-semibold text-[#6366F1] hover:underline">
              Forgot password?
            </Link>
          </div>
          <div className="relative mt-1.5">
            <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type={showPassword ? 'text' : 'password'}
              {...register('password')}
              placeholder="••••••••"
              className="input-field pl-10 pr-10"
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-2.5 rounded p-0.5 text-slate-400 hover:text-[#0F172A]"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password.message}</p>}
        </div>

        <label className="flex items-center gap-2 text-xs text-[#64748B]">
          <input
            type="checkbox"
            {...register('rememberMe')}
            className="h-4 w-4 rounded border-[#E2E8F0] text-[#6366F1] focus:ring-[#6366F1]"
          />
          <span>Remember me on this device</span>
        </label>

        <button type="submit" disabled={isSubmitting} className="btn-primary w-full py-3">
          {isSubmitting ? 'Signing in...' : 'Sign In'}
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>

      <div className="mt-6 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
          Demo Accounts (Password: EventFlow@2026!)
        </p>
        <div className="mt-2.5 grid grid-cols-3 gap-2">
          {[
            { label: 'Attendee', email: 'attendee@eventflow.io' },
            { label: 'Organizer', email: 'organizer@eventflow.io' },
            { label: 'Admin', email: 'admin@eventflow.io' },
          ].map((demo) => (
            <button
              key={demo.label}
              type="button"
              onClick={() => fillDemo(demo.email)}
              className="rounded-xl border border-[#E2E8F0] bg-white px-2.5 py-2 text-xs font-semibold text-[#0F172A] transition hover:border-indigo-300 hover:text-[#6366F1]"
            >
              {demo.label}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-6 text-center text-sm text-[#64748B]">
        New to EventFlow?{' '}
        <Link to="/register" className="font-semibold text-[#6366F1] hover:underline">
          Create an account
        </Link>
      </p>
    </AuthSplitLayout>
  );
}
