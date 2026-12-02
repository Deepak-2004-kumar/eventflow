import { STATUS_STYLES, getStatusLabel } from '../../utils/format';

export default function StatusBadge({ status, className = '' }) {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border border-slate-200';
  return <span className={`badge ${style} ${className}`}>{getStatusLabel(status)}</span>;
}
