import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getScoreColorClass, getVerdictStyles } from '../lib/analysis';
import { WarningAmberIcon } from './icons';

export default function TrustScoreMeter({ score, verdict, fakeCount, realCount, totalReviews }) {
  const numericScore = Math.round(Number(score || 0));
  const [animatedScore, setAnimatedScore] = useState(0);
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (animatedScore / 100) * circumference;

  const count = typeof totalReviews === 'number' ? totalReviews : (fakeCount || 0) + (realCount || 0);
  const isInsufficient = count < 5;

  useEffect(() => {
    if (!isInsufficient) {
      const timer = setTimeout(() => setAnimatedScore(numericScore), 100);
      return () => clearTimeout(timer);
    }
  }, [numericScore, isInsufficient]);

  const colorStyle = getScoreColorClass(numericScore);
  const verdictStyle = getVerdictStyles(verdict);

  return (
    <div className="overflow-hidden rounded-[30px] border border-[var(--line)] bg-[rgba(255,255,255,0.78)] p-6 text-center shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm uppercase tracking-[0.18em] text-[var(--ink-soft)]">Trust score</p>
        {isInsufficient && (
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-amber-800">
            Unreliable (&lt; 5 reviews)
          </span>
        )}
      </div>

      <AnimatePresence mode="wait">
        {isInsufficient ? (
          <motion.div
            key="insufficient-warning"
            initial={{ opacity: 0, scale: 0.95, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -8 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="my-5 flex flex-col items-center justify-center rounded-[24px] border border-amber-200/90 bg-gradient-to-b from-amber-50/90 to-amber-100/50 p-5"
          >
            <motion.div
              animate={{ scale: [1, 1.08, 1] }}
              transition={{ repeat: Infinity, duration: 2.5, ease: 'easeInOut' }}
              className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-amber-600 shadow-inner"
            >
              <WarningAmberIcon sx={{ fontSize: 36 }} />
            </motion.div>

            <div className="mb-2 inline-flex rounded-full border border-amber-300 bg-amber-200/80 px-3.5 py-1 text-xs font-semibold text-amber-900">
              Sparse Dataset Warning
            </div>

            <p className="max-w-xs text-sm font-medium leading-relaxed text-amber-950">
              Not enough reviews to calculate a reliable Trust Score. Read with caution.
            </p>
          </motion.div>
        ) : (
          <motion.div
            key="standard-score-meter"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
          >
            <div className="relative mx-auto mb-6 mt-5 h-36 w-36">
              <svg className="h-full w-full -rotate-90 transform" viewBox="0 0 100 100">
                <circle className="stroke-[var(--surface-muted)]" strokeWidth="8" fill="transparent" r={radius} cx="50" cy="50" />
                <circle
                  className={`transition-all duration-1000 ease-out ${colorStyle.split(' ')[1]}`}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  fill="transparent"
                  r={radius}
                  cx="50"
                  cy="50"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className={`text-5xl font-semibold tracking-tight ${colorStyle.split(' ')[0]}`}>{animatedScore}</span>
                <span className="text-xs uppercase tracking-[0.16em] text-[var(--ink-soft)]">out of 100</span>
              </div>
            </div>

            <div className={`mx-auto mb-4 inline-flex rounded-full border px-4 py-2 text-sm font-semibold ${verdictStyle.badge}`}>
              {verdictStyle.title}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-3 gap-3 text-left">
        <div className="rounded-[20px] border border-[var(--line)] bg-white px-4 py-4">
          <p className="text-[11px] uppercase tracking-[0.16em] text-[var(--ink-soft)]">Fake</p>
          <p className="mt-2 text-2xl font-semibold text-rose-600">{fakeCount ?? 0}</p>
        </div>
        <div className="rounded-[20px] border border-[var(--line)] bg-white px-4 py-4">
          <p className="text-[11px] uppercase tracking-[0.16em] text-[var(--ink-soft)]">Real</p>
          <p className="mt-2 text-2xl font-semibold text-emerald-600">{realCount ?? 0}</p>
        </div>
        <div className="rounded-[20px] border border-[var(--line)] bg-white px-4 py-4">
          <p className="text-[11px] uppercase tracking-[0.16em] text-[var(--ink-soft)]">Total</p>
          <p className="mt-2 text-2xl font-semibold text-[var(--ink)]">{count ?? 0}</p>
        </div>
      </div>
    </div>
  );
}
