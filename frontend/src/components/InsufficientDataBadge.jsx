import { WarningAmberIcon } from './icons';

export default function InsufficientDataBadge({ className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 shadow-xs ${className}`}
    >
      <WarningAmberIcon sx={{ fontSize: 14 }} className="text-amber-600 shrink-0" />
      <span>Sparse dataset (&lt; 5 reviews)</span>
    </span>
  );
}
