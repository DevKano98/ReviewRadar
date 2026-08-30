import { useState } from 'react';
import { StarIcon, VerifiedIcon, ExpandMoreIcon, FlagIcon } from './icons';
import { submitReport } from '../lib/api';

export default function ReviewCard({ review }) {
  const [expanded, setExpanded] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [reported, setReported] = useState(false);

  const isFake = review.is_fake;
  const confidenceBase = Number(review.fake_confidence ?? review.confidence ?? 0);
  const confidence = Math.round((isFake ? confidenceBase : 1 - confidenceBase) * 100);

  const handleConfirmReport = async () => {
    setIsSubmitting(true);
    try {
      await submitReport({
        review_id: review.id || null,
        original_text: review.body || '',
        ml_prediction: Boolean(isFake),
        user_correction: !Boolean(isFake),
      });
      setReported(true);
    } catch (err) {
      console.error('Error submitting report:', err);
    } finally {
      setIsSubmitting(false);
      setShowConfirmModal(false);
    }
  };

  return (
    <div className="relative rounded-[28px] border border-[var(--line)] bg-white p-5 shadow-sm transition hover:-translate-y-0.5">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[var(--ink)]">{review.reviewer_name || 'Anonymous'}</span>
            <VerifiedIcon className="text-[var(--accent)]" sx={{ fontSize: 16 }} />
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-[var(--ink-soft)]">
            <div className="flex text-amber-500">
              {[...Array(5)].map((_, index) => (
                <StarIcon
                  key={index}
                  sx={{ fontSize: 14 }}
                  className={index < review.rating ? 'opacity-100' : 'opacity-25'}
                />
              ))}
            </div>
            <span>{review.date || 'Recent'}</span>
          </div>
        </div>

        <div className="flex flex-col items-end gap-1.5">
          <div className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${isFake ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>
            {isFake ? 'Fake' : 'Real'} {Number.isFinite(confidence) ? `${confidence}%` : '--'}
          </div>

          <button
            onClick={() => !reported && setShowConfirmModal(true)}
            disabled={reported}
            title={reported ? 'Report submitted' : 'Report classification error'}
            className={`flex items-center gap-1 text-xs font-medium transition ${
              reported
                ? 'text-slate-400 cursor-default opacity-80'
                : 'text-[var(--ink-soft)] hover:text-rose-600'
            }`}
          >
            <FlagIcon sx={{ fontSize: 13 }} className={reported ? 'text-slate-400' : ''} />
            <span>{reported ? 'Reported ✓' : 'Report Error'}</span>
          </button>
        </div>
      </div>

      <div>
        <h4 className="mb-2 text-lg font-semibold tracking-tight text-[var(--ink)]">{review.title || 'Untitled review'}</h4>
        <p className={`text-sm leading-7 text-[var(--ink-soft)] ${!expanded ? 'line-clamp-4' : ''}`}>
          {review.body}
        </p>
        {review.body?.length > 180 && (
          <button
            onClick={() => setExpanded((value) => !value)}
            className="mt-3 flex items-center gap-1 text-sm font-medium text-[var(--accent)]"
          >
            {expanded ? 'Show less' : 'Read more'}
            <ExpandMoreIcon sx={{ fontSize: 16 }} className={expanded ? 'rotate-180 transition-transform' : 'transition-transform'} />
          </button>
        )}
      </div>

      {isFake && review.reasons?.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-2 border-t border-[var(--line)] pt-4">
          {review.reasons.map((reason, index) => (
            <span key={index} className="rounded-full border border-[var(--line)] bg-[var(--surface-muted)] px-3 py-1 text-xs text-[var(--ink-soft)]">
              {reason}
            </span>
          ))}
        </div>
      )}

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-[var(--line)]">
            <div className="flex items-center gap-2 text-rose-600 font-semibold text-lg">
              <FlagIcon sx={{ fontSize: 20 }} />
              <h3>Report Misclassification</h3>
            </div>

            <p className="mt-3 text-sm text-[var(--ink-soft)] leading-relaxed">
              AI classified this review as <strong className="text-[var(--ink)]">{isFake ? 'Fake' : 'Real'}</strong>.
              <br />
              Do you confirm that you believe this review is actually <strong className="text-[var(--ink)]">{isFake ? 'Real' : 'Fake'}</strong>?
            </p>

            <div className="mt-4 rounded-lg bg-slate-50 p-3 text-xs text-slate-600 border border-slate-100 max-h-24 overflow-y-auto">
              "{review.body?.slice(0, 150)}{review.body?.length > 150 ? '...' : ''}"
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                disabled={isSubmitting}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReport}
                disabled={isSubmitting}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700 transition disabled:opacity-50"
              >
                {isSubmitting ? 'Submitting...' : 'Confirm Report'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

