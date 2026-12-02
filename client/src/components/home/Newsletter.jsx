import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Mail, Sparkles } from 'lucide-react';
import { api, getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';

export default function Newsletter() {
  const [email, setEmail] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const toast = useToast();

  const mutation = useMutation({
    mutationFn: (addr) => api.post('/public/newsletter', { email: addr }),
    onSuccess: (res) => {
      toast.success(res.data.message);
      setEmail('');
      setErrorMsg('');
    },
    onError: (err) => {
      const msg = getErrorMessage(err);
      setErrorMsg(msg);
      toast.error(msg);
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    mutation.mutate(trimmed);
  };

  return (
    <section className="bg-[#07051A] px-4 pb-20 pt-6 sm:px-6 lg:px-8">
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[26px] border border-purple-400/35 bg-gradient-to-r from-[#1E1148] via-[#4C1D95] to-[#831843] px-6 py-12 text-white shadow-[0_0_50px_-10px_rgba(168,85,247,0.5)] sm:px-12">
        <div className="pointer-events-none absolute -right-14 -top-14 h-64 w-64 rounded-full bg-[#EC4899]/35 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-14 left-1/4 h-64 w-64 rounded-full bg-[#06B6D4]/25 blur-3xl" />

        <div className="relative z-10 flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-semibold text-purple-100">
              <Sparkles className="h-3.5 w-3.5 text-[#EC4899]" /> Weekly Event Dispatch
            </span>
            <h2 className="mt-3 font-display text-3xl font-extrabold sm:text-4xl">
              Stay Updated
            </h2>
            <p className="mt-2 text-sm text-purple-100/90 sm:text-base">
              Get early access to live concerts, AI summits, and exclusive city drops directly in your inbox.
            </p>
          </div>

          <div className="w-full max-w-md">
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Mail className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-purple-200" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email..."
                  className="w-full rounded-2xl border border-white/25 bg-[#07051A]/60 py-3 pl-10 pr-4 text-sm text-white placeholder-purple-200/70 backdrop-blur focus:border-pink-400 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={mutation.isPending}
                className="shrink-0 rounded-2xl bg-gradient-to-r from-[#06B6D4] to-[#7C3AED] px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:brightness-110 disabled:opacity-60"
              >
                {mutation.isPending ? 'Subscribing...' : 'Subscribe'}
              </button>
            </form>
            {errorMsg && <p className="mt-2 text-xs font-semibold text-rose-300">{errorMsg}</p>}
          </div>
        </div>
      </div>
    </section>
  );
}
