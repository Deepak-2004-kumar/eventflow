import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { User, Mail, Lock, Building2, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../services/api';
import AuthSplitLayout from '../../components/layout/AuthSplitLayout';

const schema = z
  .object({
    full_name: z.string().min(2, 'Full name is required'),
    email: z.string().email('Enter a valid email address'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Za-z]/, 'Include at least one letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
    role: z.enum(['attendee', 'organizer']),
    organization_name: z.string().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export default function RegisterPage() {
  const { register: registerUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { role: 'attendee' },
  });

  const selectedRole = watch('role');

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const { confirmPassword: _cp, ...payload } = values;
      const user = await registerUser(payload);
      toast.success('Account created! Welcome to EventFlow.');
      navigate(
        user.role === 'organizer' ? '/organizer/dashboard' : '/attendee/dashboard',
        { replace: true }
      );
    } catch (err) {
      setServerError(getErrorMessage(err));
    }
  };

  return (
    <AuthSplitLayout
      title="Create your account"
      subtitle="Join EventFlow to discover curated experiences or host your own events."
    >
      {serverError && (
        <div className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          {[
            { value: 'attendee', title: 'Attendee', desc: 'Discover & book tickets' },
            { value: 'organizer', title: 'Organizer', desc: 'Create & manage events' },
          ].map((opt) => (
            <label
              key={opt.value}
              className={`cursor-pointer rounded-[14px] border p-3.5 transition ${
                selectedRole === opt.value
                  ? 'border-[#6366F1] bg-indigo-50/50 ring-2 ring-[#6366F1]/15'
                  : 'border-[#E2E8F0] hover:border-slate-300'
              }`}
            >
              <input type="radio" value={opt.value} {...register('role')} className="sr-only" />
              <p className="text-sm font-bold text-[#0F172A]">{opt.title}</p>
              <p className="text-xs text-[#64748B]">{opt.desc}</p>
            </label>
          ))}
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#0F172A]">Full Name</label>
          <div className="relative mt-1.5">
            <User className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input type="text" {...register('full_name')} placeholder="Alex Morgan" className="input-field pl-10" />
          </div>
          {errors.full_name && <p className="mt-1 text-xs text-rose-600">{errors.full_name.message}</p>}
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#0F172A]">Email Address</label>
          <div className="relative mt-1.5">
            <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input type="email" {...register('email')} placeholder="alex@company.com" className="input-field pl-10" />
          </div>
          {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email.message}</p>}
        </div>

        {selectedRole === 'organizer' && (
          <div>
            <label className="block text-xs font-semibold text-[#0F172A]">Organization Name</label>
            <div className="relative mt-1.5">
              <Building2 className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                {...register('organization_name')}
                placeholder="Summit Collective LLC"
                className="input-field pl-10"
              />
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-[#0F172A]">Password</label>
          <div className="relative mt-1.5">
            <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type={showPassword ? 'text' : 'password'}
              {...register('password')}
              placeholder="Min 8 chars, letters & numbers"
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

        <div>
          <label className="block text-xs font-semibold text-[#0F172A]">Confirm Password</label>
          <div className="relative mt-1.5">
            <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type={showPassword ? 'text' : 'password'}
              {...register('confirmPassword')}
              placeholder="Re-enter password"
              className="input-field pl-10"
            />
          </div>
          {errors.confirmPassword && (
            <p className="mt-1 text-xs text-rose-600">{errors.confirmPassword.message}</p>
          )}
        </div>

        <button type="submit" disabled={isSubmitting} className="btn-primary w-full py-3">
          {isSubmitting ? 'Creating Account...' : 'Create Account'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-[#64748B]">
        Already registered?{' '}
        <Link to="/login" className="font-semibold text-[#6366F1] hover:underline">
          Sign in
        </Link>
      </p>
    </AuthSplitLayout>
  );
}
