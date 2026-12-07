import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Award,
  BookmarkCheck,
  CalendarClock,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Copy,
  HelpCircle,
  Layers,
  ListChecks,
  Loader2,
  PackagePlus,
  Printer,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Terminal,
  XCircle,
} from 'lucide-react';
import {
  type AuditResult,
  type ChecklistItem,
  type ItemStatus,
  type ItemTier,
  type ReadinessStatus,
  calculateReadiness,
  getEffectiveStatus,
} from '../types/andambag';

interface ResultsPanelProps {
  isAnalyzing: boolean;
  liveStreamText: string;
  apiError: string | null;
  result: AuditResult | null;
  answeredModel: string | null;
  confirmedIndices: number[];
  onToggleConfirm: (index: number) => void;
  onSaveChecklist: () => void;
  onRetry: () => void;
  canRetry?: boolean;
  onReplacePhoto: () => void;
  onNewCheck: () => void;
  justSaved: boolean;
  loadedFromStorageAt: string | null;
}

const READINESS_META: Record<
  ReadinessStatus,
  {
    label: string;
    ringStrokeClass: string;
    scoreTextClass: string;
    innerLabelClass: string;
    badgeClass: string;
    Icon: typeof CheckCircle2;
  }
> = {
  critical_gaps: {
    label: 'Critical gaps',
    ringStrokeClass: 'stroke-rose-600 dark:stroke-rose-400',
    scoreTextClass: 'text-rose-700 dark:text-rose-400',
    innerLabelClass: 'text-rose-800 dark:text-rose-300',
    badgeClass:
      'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/50 dark:text-rose-400',
    Icon: AlertTriangle,
  },
  basic_ready: {
    label: 'Basic ready',
    ringStrokeClass: 'stroke-amber-500 dark:stroke-amber-400',
    scoreTextClass: 'text-amber-700 dark:text-amber-400',
    innerLabelClass: 'text-amber-900 dark:text-amber-300',
    badgeClass:
      'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/50 dark:text-amber-400',
    Icon: AlertCircle,
  },
  '72_hour_ready': {
    label: '72-hour ready',
    ringStrokeClass: 'stroke-emerald-600 dark:stroke-emerald-400',
    scoreTextClass: 'text-emerald-700 dark:text-emerald-400',
    innerLabelClass: 'text-emerald-800 dark:text-emerald-300',
    badgeClass:
      'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/50 dark:text-emerald-400',
    Icon: CheckCircle2,
  },
};

const ITEM_STATUS_META: Record<
  ItemStatus,
  { label: string; chipClass: string; cardBorderClass: string; Icon: typeof CheckCircle2 }
> = {
  verified: {
    label: 'Verified',
    chipClass:
      'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/50 dark:text-emerald-400',
    cardBorderClass:
      'border-slate-200 bg-slate-50/40 hover:border-emerald-300/80 dark:border-slate-800 dark:bg-slate-950/50 dark:hover:border-emerald-500/40',
    Icon: CheckCircle2,
  },
  needs_confirmation: {
    label: 'Needs confirmation',
    chipClass:
      'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/50 dark:text-amber-400',
    cardBorderClass:
      'border-amber-200/80 bg-amber-50/25 hover:border-amber-300 dark:border-amber-500/30 dark:bg-amber-950/20 dark:hover:border-amber-500/50',
    Icon: HelpCircle,
  },
  not_detected: {
    label: 'Not detected',
    chipClass:
      'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/50 dark:text-rose-400',
    cardBorderClass:
      'border-rose-200/70 bg-rose-50/20 hover:border-rose-300 dark:border-rose-500/30 dark:bg-rose-950/20 dark:hover:border-rose-500/50',
    Icon: XCircle,
  },
};

const TIER_TABS: Array<{
  id: ItemTier;
  label: string;
  subtitle: string;
  emptyText: string;
  Icon: typeof Layers;
}> = [
  {
    id: 'tier_1',
    label: 'Tier 1',
    subtitle: 'Life-safety essentials',
    emptyText: 'No Tier 1 items were listed in this audit.',
    Icon: ShieldAlert,
  },
  {
    id: 'tier_2',
    label: 'Tier 2',
    subtitle: '72-hour sustainment supplies',
    emptyText: 'No Tier 2 items were listed in this audit.',
    Icon: Layers,
  },
  {
    id: 'extra',
    label: 'Extra',
    subtitle: 'Household & additional items spotted',
    emptyText: 'No extra household items were spotted in this photo.',
    Icon: Sparkles,
  },
];

function formatSavedTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function addThreeMonths(date: Date): Date {
  const next = new Date(date.getTime());
  const originalDay = next.getDate();
  next.setDate(1);
  next.setMonth(next.getMonth() + 3);
  const daysInTargetMonth = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
  next.setDate(Math.min(originalDay, daysInTargetMonth));
  return next;
}

function getReminderDates(iso: string | null): { checkedLabel: string; nextDueLabel: string } | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  const fmt: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' };
  return {
    checkedLabel: parsed.toLocaleDateString(undefined, fmt),
    nextDueLabel: addThreeMonths(parsed).toLocaleDateString(undefined, fmt),
  };
}

function hasDisplayableCheckNote(note: string | undefined): boolean {
  const trimmed = (note ?? '').trim();
  if (!trimmed) return false;
  const normalized = trimmed.toLowerCase();
  return normalized !== 'none' && normalized !== 'n/a';
}

export function ResultsPanel({
  isAnalyzing,
  liveStreamText,
  apiError,
  result,
  answeredModel,
  confirmedIndices,
  onToggleConfirm,
  onSaveChecklist,
  onRetry,
  canRetry = true,
  onReplacePhoto,
  onNewCheck,
  justSaved,
  loadedFromStorageAt,
}: ResultsPanelProps) {
  const streamBoxRef = useRef<HTMLPreElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const [isChecklistOpen, setIsChecklistOpen] = useState(false);
  const [activeTier, setActiveTier] = useState<ItemTier>('tier_1');
  const [showRawOutput, setShowRawOutput] = useState(false);
  const [copiedPriorityList, setCopiedPriorityList] = useState(false);

  useEffect(() => {
    if (streamBoxRef.current) {
      streamBoxRef.current.scrollTop = streamBoxRef.current.scrollHeight;
    }
  }, [liveStreamText]);

  useEffect(() => {
    setShowRawOutput(false);
    setCopiedPriorityList(false);
    if (result?.items) {
      const hasTier1 = result.items.some((item) => item.tier === 'tier_1');
      const hasTier2 = result.items.some((item) => item.tier === 'tier_2');
      if (hasTier1) setActiveTier('tier_1');
      else if (hasTier2) setActiveTier('tier_2');
      else setActiveTier('extra');
    }
  }, [result]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopyPriorityList = async (items: string[]) => {
    const formatted = items.map((entry, idx) => `${idx + 1}. ${entry}`).join('\n');
    let copied = false;

    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(formatted);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied) {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = formatted;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        copied = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      setCopiedPriorityList(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedPriorityList(false);
      }, 2000);
    }
  };

  const cardClass =
    'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6';

  const cardIconBoxClass =
    'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950/70 dark:text-teal-400';

  const focusRingClass =
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:focus-visible:outline-teal-400';

  if (isAnalyzing) {
    return (
      <div className="space-y-5" aria-busy="true">
        {/* Live AI response box stays open while streaming */}
        <section className={cardClass}>
          <div className="flex items-start gap-3">
            <div className={cardIconBoxClass}>
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Checking your go bag...
              </h2>
              <p className="mt-0.5 text-xs leading-snug text-slate-600 dark:text-slate-400 sm:text-sm">
                Auditing visible items against the OCD preparedness checklist.
              </p>
            </div>
          </div>

          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Live AI response
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs text-teal-700 dark:text-teal-400">
                <span
                  className="h-2 w-2 rounded-full bg-teal-600 animate-pulse dark:bg-teal-400"
                  aria-hidden="true"
                />
                Streaming JSON
              </span>
            </div>
            <pre
              ref={streamBoxRef}
              className="font-mono max-h-64 min-h-[160px] overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-slate-200 bg-slate-950 p-4 text-xs leading-relaxed text-slate-100 dark:border-slate-800"
            >
              {liveStreamText || 'Waiting for model stream...'}
            </pre>
          </div>
        </section>

        {/* Skeleton placeholders while waiting for full audit results */}
        <section
          aria-label="Preparing readiness summary"
          className={cardClass}
        >
          <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
            <div className="h-40 w-40 shrink-0 animate-pulse rounded-full border-[12px] border-slate-200 bg-slate-100/60 dark:border-slate-800 dark:bg-slate-950/60" />
            <div className="w-full flex-1 space-y-3">
              <div className="h-4 w-32 animate-pulse rounded-md bg-slate-200 dark:bg-slate-800" />
              <div className="grid grid-cols-3 gap-2.5">
                <div className="h-18 animate-pulse rounded-xl bg-slate-200/80 dark:bg-slate-800" />
                <div className="h-18 animate-pulse rounded-xl bg-slate-200/80 dark:bg-slate-800" />
                <div className="h-18 animate-pulse rounded-xl bg-slate-200/80 dark:bg-slate-800" />
              </div>
              <div className="h-3.5 w-full animate-pulse rounded-md bg-slate-200/80 dark:bg-slate-800" />
              <div className="h-3.5 w-4/5 animate-pulse rounded-md bg-slate-200/80 dark:bg-slate-800" />
            </div>
          </div>

          <div className="mt-6 space-y-3 border-t border-slate-100 pt-5 dark:border-slate-800">
            <div className="grid grid-cols-3 gap-2">
              <div className="h-10 animate-pulse rounded-xl bg-slate-200/80 dark:bg-slate-800" />
              <div className="h-10 animate-pulse rounded-xl bg-slate-200/60 dark:bg-slate-800/70" />
              <div className="h-10 animate-pulse rounded-xl bg-slate-200/60 dark:bg-slate-800/70" />
            </div>
            <div className="h-20 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800/60" />
            <div className="h-20 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800/60" />
          </div>
        </section>
      </div>
    );
  }

  if (apiError) {
    const isBusyOrQuotaError =
      /\b(503|429|502|504|408)\b/.test(apiError) ||
      /Service unavailable|Quota exceeded|UNAVAILABLE|RESOURCE_EXHAUSTED|fetch failed|Network error|timed?\s*out|timeout/i.test(
        apiError
      );

    return (
      <section
        role="alert"
        className="rounded-2xl border border-rose-200 bg-white p-5 shadow-sm dark:border-rose-500/40 dark:bg-slate-900 sm:p-6"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Could not complete check
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400 sm:text-sm">
              Your photo, household profile, and notes are still ready below.
            </p>
          </div>
        </div>

        <p className="mt-4 rounded-xl border border-rose-200/80 bg-rose-50/70 px-3.5 py-3 text-sm text-rose-900 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300">
          {apiError}
        </p>

        {isBusyOrQuotaError && (
          <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            Google&apos;s AI servers are busy. Waiting about 30 seconds before trying again usually
            works.
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          {canRetry && (
            <button
              type="button"
              onClick={onRetry}
              className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-teal-800 whitespace-nowrap dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400 ${focusRingClass}`}
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>Try again</span>
            </button>
          )}

          <button
            type="button"
            onClick={onNewCheck}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition-colors duration-150 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 ${focusRingClass}`}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>New check</span>
          </button>
        </div>
      </section>
    );
  }

  if (!result) {
    return (
      <div className="space-y-5">
        <section className={cardClass}>
          <div className="flex items-start gap-3">
            <div className={cardIconBoxClass}>
              <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Ready for your OCD go-bag audit
              </h2>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400 sm:text-sm">
                Upload one clear photo of your laid-out supplies to get your readiness score.
              </p>
            </div>
          </div>

          <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              aria-expanded={isChecklistOpen}
              aria-controls="ocd-reference-checklist"
              onClick={() => setIsChecklistOpen((prev) => !prev)}
              className={`flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-left text-sm font-semibold text-slate-800 transition-colors duration-150 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-100 dark:hover:bg-slate-800/70 ${focusRingClass}`}
            >
              <span className="flex items-center gap-2.5">
                <ListChecks
                  className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400"
                  aria-hidden="true"
                />
                <span>What&apos;s on the OCD go-bag list?</span>
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-150 dark:text-slate-400 ${
                  isChecklistOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>

            {isChecklistOpen && (
              <div
                id="ocd-reference-checklist"
                className="mt-4 grid grid-cols-1 gap-4 rounded-xl border border-slate-100 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-950/40 sm:grid-cols-2"
              >
                <div>
                  <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                    Tier 1 · Life-safety
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                    <li>1. Drinking water in sealed containers</li>
                    <li>2. First-aid kit &amp; basic medicines</li>
                    <li>3. Flashlight (candles &amp; matches backup)</li>
                    <li>4. Whistle</li>
                    <li>5. IDs &amp; documents in waterproof pouch</li>
                    <li>6. Phone, power bank &amp; charger</li>
                    <li>7. Spare cash, including coins</li>
                  </ul>
                </div>
                <div>
                  <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                    Tier 2 · 72-hour sustainment
                  </h3>
                  <ul className="mt-2 space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                    <li>8. Ready-to-eat food for 3 days</li>
                    <li>9. Battery-powered radio &amp; spare batteries</li>
                    <li>10. Spare clothing</li>
                    <li>11. Hygiene &amp; sanitary supplies</li>
                    <li>12. Blanket or sleeping bag</li>
                    <li>13. Rope, old newspapers &amp; sturdy eco bags</li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    );
  }

  // Out-of-scope refusal card: show ONLY refusal card
  if (!result.in_scope) {
    return (
      <section className={cardClass}>
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Go-bag photo needed
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400 sm:text-sm">
              AndamBag only audits emergency go-bag and preparedness items.
            </p>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          {result.refusal_message ||
            'Please upload a photo of your emergency go-bag or preparedness supplies so AndamBag can check it.'}
        </p>

        <button
          type="button"
          onClick={onNewCheck}
          className={`mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-teal-800 whitespace-nowrap dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400 ${focusRingClass}`}
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>New check</span>
        </button>
      </section>
    );
  }

  // Unusable image quality: show retake card
  if (result.image_quality === 'unusable') {
    return (
      <section className="rounded-2xl border border-amber-200 bg-white p-5 shadow-sm dark:border-amber-500/40 dark:bg-slate-900 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400">
            <Camera className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Please retake your photo
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400 sm:text-sm">
              Items could not be inspected clearly in the current image.
            </p>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          {result.image_quality_note ||
            'The photo is too blurry or dark to inspect your items clearly. Lay items side by side in bright light and open zipped pouches.'}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onReplacePhoto}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-teal-800 whitespace-nowrap dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400 ${focusRingClass}`}
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            <span>Replace photo</span>
          </button>

          <button
            type="button"
            onClick={onNewCheck}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition-colors duration-150 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 ${focusRingClass}`}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>New check</span>
          </button>
        </div>
      </section>
    );
  }

  // Valid audit results with live browser score recalculation
  const confirmedSet = new Set(confirmedIndices);
  const { score, status, verifiedCount, totalCoreCount } = calculateReadiness(
    result.items,
    confirmedIndices
  );
  const readinessMeta = READINESS_META[status];

  const grouped: Record<ItemTier, Array<{ item: ChecklistItem; index: number }>> = {
    tier_1: [],
    tier_2: [],
    extra: [],
  };

  let verifiedStatCount = 0;
  let needsCheckStatCount = 0;
  let missingStatCount = 0;

  result.items.forEach((item, index) => {
    if (item.tier === 'tier_1') grouped.tier_1.push({ item, index });
    else if (item.tier === 'tier_2') grouped.tier_2.push({ item, index });
    else {
      grouped.extra.push({ item, index });
      return;
    }

    const effective = getEffectiveStatus(item, index, confirmedSet);
    if (effective === 'verified') verifiedStatCount += 1;
    else if (effective === 'needs_confirmation') needsCheckStatCount += 1;
    else missingStatCount += 1;
  });

  const extraCount = grouped.extra.length;
  const hasCoreNotDetected = missingStatCount > 0;

  // Circular ring geometry (viewBox 0 0 176 176)
  const radius = 74;
  const circumference = 2 * Math.PI * radius;
  const clampedScore = Math.max(0, Math.min(100, score));
  const strokeDashoffset = circumference * (1 - clampedScore / 100);

  const activeTierMeta = TIER_TABS.find((tab) => tab.id === activeTier) ?? TIER_TABS[0];
  const activeEntries = grouped[activeTier];
  const rawOutputText = liveStreamText.trim() || JSON.stringify(result, null, 2);
  const reminderDates = getReminderDates(loadedFromStorageAt);

  return (
    <>
      <div className="space-y-5 print:hidden">
      {/* 1. Circular Readiness Score Ring + Three Stat Tiles */}
      <section className={cardClass}>
        <div className="mb-5 flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <div className={cardIconBoxClass}>
              <Award className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Readiness score
              </h2>
              <p className="mt-0.5 text-xs leading-snug text-slate-600 dark:text-slate-400 sm:text-sm">
                {result.profile_used}
                {totalCoreCount > 0 ? ` · ${verifiedCount} of ${totalCoreCount} core verified` : ''}
              </p>
            </div>
          </div>

          {loadedFromStorageAt && (
            <span className="shrink-0 text-xs font-medium text-teal-700 dark:text-teal-400">
              Saved · {formatSavedTime(loadedFromStorageAt)}
            </span>
          )}
        </div>

        <div className="flex flex-col items-center gap-6 border-t border-slate-100 pt-5 dark:border-slate-800 sm:flex-row sm:items-center">
          {/* Circular Progress Ring */}
          <div
            className="relative flex h-44 w-44 shrink-0 items-center justify-center"
            role="img"
            aria-label={`Readiness score ${score} out of 100: ${readinessMeta.label}`}
          >
            <svg viewBox="0 0 176 176" className="h-full w-full -rotate-90">
              <circle
                cx="88"
                cy="88"
                r={radius}
                fill="none"
                strokeWidth="12"
                className="stroke-slate-200 dark:stroke-slate-800"
              />
              <circle
                cx="88"
                cy="88"
                r={radius}
                fill="none"
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className={`transition-all duration-300 ease-out ${readinessMeta.ringStrokeClass}`}
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
              <div className="flex items-baseline gap-1">
                <span
                  className={`font-display font-mono text-4xl leading-none font-bold tracking-tight tabular-nums ${readinessMeta.scoreTextClass}`}
                >
                  {score}
                </span>
                <span className="font-mono text-xs font-medium text-slate-400 tabular-nums dark:text-slate-500">
                  / 100
                </span>
              </div>
              <span
                className={`mt-1.5 text-xs font-semibold leading-tight ${readinessMeta.innerLabelClass}`}
              >
                {readinessMeta.label}
              </span>
            </div>
          </div>

          {/* Three Stat Tiles + Summary */}
          <div className="w-full min-w-0 flex-1 space-y-4">
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-3 dark:border-emerald-500/30 dark:bg-emerald-950/30">
                <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-800 dark:text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Verified</span>
                </div>
                <p className="font-display font-mono mt-1.5 text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                  {verifiedStatCount}
                </p>
              </div>

              <div className="rounded-xl border border-amber-200/80 bg-amber-50/50 p-3 dark:border-amber-500/30 dark:bg-amber-950/30">
                <div className="flex items-center gap-1.5 text-xs font-medium text-amber-900 dark:text-amber-400">
                  <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Needs check</span>
                </div>
                <p className="font-display font-mono mt-1.5 text-2xl font-bold tabular-nums text-amber-700 dark:text-amber-400">
                  {needsCheckStatCount}
                </p>
              </div>

              <div className="rounded-xl border border-rose-200/80 bg-rose-50/50 p-3 dark:border-rose-500/30 dark:bg-rose-950/30">
                <div className="flex items-center gap-1.5 text-xs font-medium text-rose-800 dark:text-rose-400">
                  <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Missing</span>
                </div>
                <p className="font-display font-mono mt-1.5 text-2xl font-bold tabular-nums text-rose-700 dark:text-rose-400">
                  {missingStatCount}
                </p>
              </div>
            </div>

            {extraCount > 0 && (
              <div className="flex items-center gap-1.5 text-xs font-medium text-teal-800 dark:text-teal-400">
                <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="tabular-nums">+{extraCount} extra items spotted</span>
              </div>
            )}

            <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {result.summary}
            </p>
          </div>
        </div>

        {result.image_quality === 'partly_unclear' && result.image_quality_note && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-3 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-300">
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400"
              aria-hidden="true"
            />
            <span>{result.image_quality_note}</span>
          </div>
        )}

        {reminderDates && (
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-teal-200 bg-teal-50/70 px-3.5 py-3 dark:border-teal-500/30 dark:bg-teal-950/40">
            <CalendarClock
              className="mt-0.5 h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400"
              aria-hidden="true"
            />
            <div className="min-w-0 text-xs leading-relaxed">
              <p className="font-semibold text-teal-900 dark:text-teal-300">
                Checked {reminderDates.checkedLabel} · Next check due {reminderDates.nextDueLabel}
              </p>
              <p className="mt-0.5 text-slate-700 dark:text-slate-300">
                The Office of Civil Defense recommends checking your go bag every three months.
              </p>
            </div>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
          <button
            type="button"
            onClick={onSaveChecklist}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-teal-800 whitespace-nowrap dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400 ${focusRingClass}`}
          >
            <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
            <span>{justSaved ? 'Checklist saved' : 'Save checklist'}</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition-colors duration-150 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 ${focusRingClass}`}
          >
            <Printer className="h-4 w-4 text-teal-700 dark:text-teal-400" aria-hidden="true" />
            <span>Print / Save as PDF</span>
          </button>

          <button
            type="button"
            onClick={onNewCheck}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition-colors duration-150 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 ${focusRingClass}`}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>New check</span>
          </button>
        </div>
      </section>

      {/* 3. Priority Missing Items or Nothing Missing Card */}
      {!hasCoreNotDetected ? (
        <section className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm dark:border-emerald-500/40 dark:bg-slate-900 sm:p-6">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="font-display text-base font-semibold text-emerald-900 dark:text-emerald-400">
                All core OCD items accounted for
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                Nothing missing. Your go bag is 72-hour ready. Check it again in 3 months.
              </p>
            </div>
          </div>
        </section>
      ) : (
        (result.tier1_missing.length > 0 || result.tier2_missing.length > 0) && (
          <div
            className={`grid grid-cols-1 gap-4 ${
              result.tier1_missing.length > 0 && result.tier2_missing.length > 0
                ? 'md:grid-cols-2'
                : ''
            }`}
          >
            {result.tier1_missing.length > 0 && (
              <section className="rounded-2xl border border-rose-200 bg-white p-5 shadow-sm dark:border-rose-500/40 dark:bg-slate-900 sm:p-6">
                <div className="mb-4 flex items-start justify-between gap-2.5">
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400">
                      <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-display text-sm font-semibold text-rose-900 dark:text-rose-400">
                        Add these first
                      </h3>
                      <p className="mt-0.5 text-xs leading-snug text-slate-600 dark:text-slate-400">
                        Most urgent Tier 1 life-safety gaps
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleCopyPriorityList(result.tier1_missing)}
                    className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors duration-150 hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 ${focusRingClass}`}
                  >
                    {copiedPriorityList ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                        <span>Copy list</span>
                      </>
                    )}
                  </button>
                </div>

                <ol className="space-y-2 border-t border-rose-100 pt-3.5 dark:border-rose-500/20">
                  {result.tier1_missing.map((entry, idx) => (
                    <li key={`${entry}-${idx}`} className="flex items-start gap-2.5 text-sm">
                      <span className="font-mono mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-rose-100 text-xs font-bold tabular-nums text-rose-800 dark:bg-rose-950/70 dark:text-rose-300">
                        {idx + 1}
                      </span>
                      <span className="leading-snug text-slate-800 dark:text-slate-200">
                        {entry}
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {result.tier2_missing.length > 0 && (
              <section className="rounded-2xl border border-amber-200 bg-white p-5 shadow-sm dark:border-amber-500/40 dark:bg-slate-900 sm:p-6">
                <div className="mb-4 flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400">
                    <PackagePlus className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-sm font-semibold text-amber-900 dark:text-amber-400">
                      Add next
                    </h3>
                    <p className="mt-0.5 text-xs leading-snug text-slate-600 dark:text-slate-400">
                      Tier 2 sustainment items for 72 hours
                    </p>
                  </div>
                </div>
                <ul className="list-disc space-y-1.5 border-t border-amber-100 pt-3.5 pl-5 text-sm text-slate-800 marker:text-amber-600 dark:border-amber-500/20 dark:text-slate-200 dark:marker:text-amber-400">
                  {result.tier2_missing.map((entry, idx) => (
                    <li key={`${entry}-${idx}`}>{entry}</li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )
      )}

      {/* 2. Tabbed Checklist Cards: Tier 1 / Tier 2 / Extra */}
      <section className={cardClass}>
        <div className="mb-4 flex items-start gap-3">
          <div className={cardIconBoxClass}>
            <ListChecks className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              OCD go-bag checklist
            </h3>
            <p className="mt-0.5 text-xs leading-snug text-slate-600 dark:text-slate-400 sm:text-sm">
              {activeTierMeta.subtitle} · Confirm items marked needs confirmation to update your score.
            </p>
          </div>
        </div>

        {/* Tier Tabs */}
        <div
          role="tablist"
          aria-label="Checklist tiers"
          className="grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-slate-100/80 p-1.5 dark:border-slate-800 dark:bg-slate-950/70"
        >
          {TIER_TABS.map((tab) => {
            const count = grouped[tab.id].length;
            const isSelected = activeTier === tab.id;
            const TabIcon = tab.Icon;

            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                id={`tab-${tab.id}`}
                aria-selected={isSelected}
                aria-controls={`tabpanel-${tab.id}`}
                onClick={() => setActiveTier(tab.id)}
                className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition-colors duration-150 whitespace-nowrap sm:gap-2 sm:px-3 sm:text-sm ${
                  isSelected
                    ? 'bg-white text-teal-800 shadow-xs ring-1 ring-slate-200 dark:bg-slate-800 dark:text-teal-400 dark:ring-slate-700'
                    : 'text-slate-600 hover:bg-white/60 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/50 dark:hover:text-slate-200'
                } ${focusRingClass}`}
              >
                <TabIcon className="hidden h-4 w-4 shrink-0 sm:block" aria-hidden="true" />
                <span>{tab.label}</span>
                <span
                  className={`font-mono rounded-md px-1.5 py-0.5 text-[11px] tabular-nums ${
                    isSelected
                      ? 'bg-teal-50 text-teal-800 dark:bg-teal-950/80 dark:text-teal-300'
                      : 'bg-slate-200/80 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Tab Panel */}
        <div
          role="tabpanel"
          id={`tabpanel-${activeTier}`}
          aria-labelledby={`tab-${activeTier}`}
          className="mt-4"
        >
          {activeEntries.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-8 text-center text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400">
              {activeTierMeta.emptyText}
            </div>
          ) : (
            <ul className="grid grid-cols-1 gap-3">
              {activeEntries.map(({ item, index }) => {
                const effectiveStatus = getEffectiveStatus(item, index, confirmedSet);
                const chipMeta = ITEM_STATUS_META[effectiveStatus];
                const ChipIcon = chipMeta.Icon;
                const isCheckedByUser =
                  item.status === 'needs_confirmation' && confirmedSet.has(index);

                return (
                  <li
                    key={`${item.name}-${index}`}
                    className={`rounded-xl border p-4 transition-colors duration-150 ${chipMeta.cardBorderClass}`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2.5">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {item.name}
                          </span>
                          {item.quantity && (
                            <span className="font-mono text-xs font-medium text-slate-500 dark:text-slate-400">
                              Qty: {item.quantity}
                            </span>
                          )}
                        </div>
                        {hasDisplayableCheckNote(item.check_note) && (
                          <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                            {item.check_note}
                          </p>
                        )}
                      </div>

                      <span
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${chipMeta.chipClass}`}
                      >
                        <ChipIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{chipMeta.label}</span>
                      </span>
                    </div>

                    {item.status === 'needs_confirmation' && (
                      <div className="mt-3 border-t border-slate-200/70 pt-3 dark:border-slate-800/80">
                        <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 transition-colors duration-150 hover:bg-slate-50 focus-within:ring-2 focus-within:ring-teal-700/30 dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-200 dark:hover:bg-slate-800 dark:focus-within:ring-teal-400/30">
                          <input
                            type="checkbox"
                            checked={isCheckedByUser}
                            onChange={() => onToggleConfirm(index)}
                            className="h-4 w-4 rounded border-slate-300 accent-teal-700 text-teal-700 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:border-slate-600 dark:bg-slate-900 dark:accent-teal-400 dark:text-teal-400 dark:focus-visible:outline-teal-400"
                          />
                          <span>I checked this</span>
                        </label>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* 4. Collapsed Raw AI Output Toggle + Answered By Label */}
      <section className={cardClass}>
        <button
          type="button"
          aria-expanded={showRawOutput}
          aria-controls="raw-ai-output-panel"
          onClick={() => setShowRawOutput((prev) => !prev)}
          className={`flex min-h-[44px] w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-left text-sm font-semibold text-slate-800 transition-colors duration-150 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-100 dark:hover:bg-slate-800/70 ${focusRingClass}`}
        >
          <span className="flex items-center gap-2.5">
            <Terminal
              className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400"
              aria-hidden="true"
            />
            <span>Show raw AI output</span>
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-150 dark:text-slate-400 ${
              showRawOutput ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {showRawOutput && (
          <pre
            id="raw-ai-output-panel"
            className="font-mono mt-3 max-h-80 overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-slate-200 bg-slate-950 p-4 text-xs leading-relaxed text-slate-100 dark:border-slate-800"
          >
            {rawOutputText}
          </pre>
        )}

        {answeredModel && (
          <p className="mt-3 px-0.5 text-xs text-slate-500 dark:text-slate-400">
            Answered by: <span className="font-mono">{answeredModel}</span>
          </p>
        )}
      </section>
      </div>

      {/* Clean Printable View (light theme, no buttons) */}
      <article
        aria-label="Printable readiness report"
        className="hidden print:block bg-white text-slate-900"
      >
        <div className="border-b border-slate-300 pb-4">
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <h1 className="font-display text-xl font-bold text-slate-900">
                AndamBag — Typhoon Go-Bag Readiness Report
              </h1>
              <p className="mt-1 text-xs text-slate-600">
                Profile: {result.profile_used}
                {totalCoreCount > 0 ? ` · ${verifiedCount} of ${totalCoreCount} core verified` : ''}
              </p>
            </div>
            <span className="rounded border border-slate-300 px-2 py-0.5 text-xs font-semibold text-slate-700">
              UN SDG 13
            </span>
          </div>

          {reminderDates && (
            <p className="mt-2 text-xs text-slate-700">
              Checked {reminderDates.checkedLabel} · Next check due {reminderDates.nextDueLabel}.
              The Office of Civil Defense recommends checking your go bag every three months.
            </p>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between gap-6 rounded-lg border border-slate-300 bg-white p-4">
          <div>
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              Readiness Score
            </p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-mono text-3xl font-bold tabular-nums text-slate-900">
                {score} / 100
              </span>
              <span className="text-sm font-semibold text-slate-800">
                ({readinessMeta.label})
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-700">{result.summary}</p>
          </div>

          <div className="space-y-1.5">
            <div className="grid shrink-0 grid-cols-3 gap-3 text-center">
              <div className="rounded border border-slate-300 px-3 py-2">
                <div className="text-[11px] font-medium text-slate-600">Verified</div>
                <div className="font-mono mt-0.5 text-lg font-bold tabular-nums text-slate-900">
                  {verifiedStatCount}
                </div>
              </div>
              <div className="rounded border border-slate-300 px-3 py-2">
                <div className="text-[11px] font-medium text-slate-600">Needs check</div>
                <div className="font-mono mt-0.5 text-lg font-bold tabular-nums text-slate-900">
                  {needsCheckStatCount}
                </div>
              </div>
              <div className="rounded border border-slate-300 px-3 py-2">
                <div className="text-[11px] font-medium text-slate-600">Missing</div>
                <div className="font-mono mt-0.5 text-lg font-bold tabular-nums text-slate-900">
                  {missingStatCount}
                </div>
              </div>
            </div>
            {extraCount > 0 && (
              <p className="text-right text-[11px] font-medium text-slate-700">
                +{extraCount} extra items spotted
              </p>
            )}
          </div>
        </div>

        {!hasCoreNotDetected ? (
          <section className="mt-4 break-inside-avoid rounded-lg border border-slate-300 bg-white p-3.5">
            <h2 className="font-display text-sm font-bold text-slate-900">
              All core OCD items accounted for
            </h2>
            <p className="mt-1 text-xs text-slate-800">
              Nothing missing. Your go bag is 72-hour ready. Check it again in 3 months.
            </p>
          </section>
        ) : (
          (result.tier1_missing.length > 0 || result.tier2_missing.length > 0) && (
            <div className="mt-4 grid grid-cols-2 gap-4">
              {result.tier1_missing.length > 0 && (
                <section className="break-inside-avoid rounded-lg border border-slate-300 bg-white p-3.5">
                  <h2 className="font-display text-sm font-bold text-slate-900">
                    Add these first
                  </h2>
                  <ol className="mt-2 list-decimal space-y-1 pl-4 text-xs text-slate-800">
                    {result.tier1_missing.map((entry, idx) => (
                      <li key={`${entry}-${idx}`}>{entry}</li>
                    ))}
                  </ol>
                </section>
              )}

              {result.tier2_missing.length > 0 && (
                <section className="break-inside-avoid rounded-lg border border-slate-300 bg-white p-3.5">
                  <h2 className="font-display text-sm font-bold text-slate-900">
                    Add next
                  </h2>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-slate-800">
                    {result.tier2_missing.map((entry, idx) => (
                      <li key={`${entry}-${idx}`}>{entry}</li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          )
        )}

        <div className="mt-5 space-y-4">
          {TIER_TABS.map((tab) => {
            const entries = grouped[tab.id];
            if (entries.length === 0) return null;
            return (
              <section key={tab.id} className="rounded-lg border border-slate-300 bg-white p-4">
                <h2 className="font-display border-b border-slate-200 pb-2 text-sm font-bold text-slate-900">
                  {tab.label} — {tab.subtitle}
                </h2>
                <ul className="divide-y divide-slate-200">
                  {entries.map(({ item, index }) => {
                    const effectiveStatus = getEffectiveStatus(item, index, confirmedSet);
                    const chipMeta = ITEM_STATUS_META[effectiveStatus];
                    return (
                      <li
                        key={`${item.name}-${index}`}
                        className="break-inside-avoid flex items-start justify-between gap-4 py-2"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-slate-900">
                            {item.name}
                            {item.quantity ? ` (Qty: ${item.quantity})` : ''}
                          </div>
                          {hasDisplayableCheckNote(item.check_note) && (
                            <p className="mt-0.5 text-[11px] text-slate-700">{item.check_note}</p>
                          )}
                        </div>
                        <span className="shrink-0 rounded border border-slate-300 px-2 py-0.5 text-[11px] font-semibold text-slate-800">
                          {chipMeta.label}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>

        <p className="mt-4 border-t border-slate-200 pt-3 text-[11px] text-slate-600">
          AndamBag checks what it can see in your photo. Always follow PAGASA and your
          barangay&apos;s official advisories.
        </p>
      </article>
    </>
  );
}
