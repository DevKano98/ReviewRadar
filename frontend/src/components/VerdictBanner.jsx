import { getVerdictStyles } from '../lib/analysis';

export default function VerdictBanner({ verdict, oneLineSummary, trustScore, totalReviews }) {
  const isInsufficient = typeof totalReviews === 'number' && totalReviews < 5;
  const style = getVerdictStyles(verdict);

  if (isInsufficient) {
    return (
      <div className="rounded-[28px] border border-amber-200 bg-amber-50/90 px-6 py-6 transition-all duration-300 shadow-xs">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-100 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-amber-800">
              Limited Sample Size
            </div>
            <h2 className="text-3xl font-semibold tracking-tight text-amber-900">Insufficient Data</h2>
            <p className="mt-2 max-w-2xl text-base leading-7 text-amber-800/90">
              Not enough reviews to calculate a reliable Trust Score. Read with caution.
            </p>
          </div>
          <div className="rounded-[24px] border border-amber-200/80 bg-white/80 px-5 py-4 text-center shadow-xs min-w-[130px]">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-700/80">Trust score</p>
            <p className="mt-2 text-4xl font-semibold tracking-tight text-amber-600">—</p>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-600/80">Unreliable</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`rounded-[28px] border ${style.border} ${style.bg} px-6 py-6`}>
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--ink-soft)]">Final recommendation</p>
          <h2 className={`mt-2 text-3xl font-semibold tracking-tight ${style.text}`}>{style.title}</h2>
          <p className="mt-3 max-w-2xl text-base leading-7 text-[var(--ink-soft)]">{oneLineSummary}</p>
        </div>
        <div className="rounded-[24px] border border-white/70 bg-white/70 px-5 py-4 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ink-soft)]">Trust score</p>
          <p className={`mt-2 text-4xl font-semibold tracking-tight ${style.text}`}>{Math.round(Number(trustScore || 0))}</p>
        </div>
      </div>
    </div>
  );
}
