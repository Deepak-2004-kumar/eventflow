import { format, formatDistanceToNow, isValid } from 'date-fns';

export function formatEventDate(value, pattern = 'EEE, MMM d, yyyy • h:mm a') {
  if (!value) return '';
  const date = new Date(value);
  return isValid(date) ? format(date, pattern) : '';
}

export function formatShortDate(value) {
  return formatEventDate(value, 'MMM d, yyyy');
}

export function formatRelativeTime(value) {
  if (!value) return '';
  const date = new Date(value);
  return isValid(date) ? formatDistanceToNow(date, { addSuffix: true }) : '';
}

export function formatCurrency(amount, currency = 'USD') {
  const num = Number(amount || 0);
  if (num === 0) return 'Free';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
  }).format(num);
}

export function formatMoney(amount, currency = 'USD') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(Number(amount || 0));
}

export const STATUS_STYLES = {
  published: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  confirmed: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  approved: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  valid: 'bg-indigo-50 text-indigo-700 border border-indigo-200',
  checked_in: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  active: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  pending_approval: 'bg-amber-50 text-amber-700 border border-amber-200',
  pending: 'bg-amber-50 text-amber-700 border border-amber-200',
  draft: 'bg-slate-100 text-slate-700 border border-slate-200',
  completed: 'bg-indigo-50 text-indigo-700 border border-indigo-200',
  cancelled: 'bg-rose-50 text-rose-700 border border-rose-200',
  suspended: 'bg-rose-50 text-rose-700 border border-rose-200',
  rejected: 'bg-rose-50 text-rose-700 border border-rose-200',
  refunded: 'bg-orange-50 text-orange-700 border border-orange-200',
};

export function getStatusLabel(status) {
  if (!status) return '';
  return status.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase());
}
