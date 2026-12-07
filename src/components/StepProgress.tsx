import { Check } from 'lucide-react';

export type AuditStep = 1 | 2 | 3 | 4;

interface StepProgressProps {
  currentStep: AuditStep;
  hasPhoto: boolean;
  hasResults: boolean;
  onSelectStep?: (step: 1 | 2 | 3) => void;
}

const STEPS: Array<{ id: AuditStep; label: string }> = [
  { id: 1, label: 'Household' },
  { id: 2, label: 'Notes (optional)' },
  { id: 3, label: 'Photo' },
  { id: 4, label: 'Results' },
];

export function StepProgress({
  currentStep,
  hasPhoto,
  hasResults,
  onSelectStep,
}: StepProgressProps) {
  return (
    <nav
      aria-label="Audit progress"
      className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="mx-auto max-w-[1200px] px-3 py-2 sm:px-6 sm:py-2.5">
        <ol className="flex items-center justify-between gap-1 sm:gap-2">
          {STEPS.map((step, idx) => {
            const isActive = step.id === currentStep;
            const isCompleted =
              step.id < currentStep ||
              (step.id === 3 && hasPhoto && currentStep === 4) ||
              (step.id === 4 && hasResults && currentStep === 4);
            const isInteractive = step.id !== 4 && Boolean(onSelectStep);

            const circleClass = isActive
              ? 'bg-teal-700 text-white ring-3 ring-teal-700/15 sm:ring-4 dark:bg-teal-400 dark:text-slate-950 dark:ring-teal-400/20'
              : isCompleted
                ? 'bg-emerald-600 text-white dark:bg-emerald-400 dark:text-slate-950'
                : 'bg-slate-100 text-slate-500 border border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700';

            const labelClass = isActive
              ? 'font-semibold text-teal-800 dark:text-teal-400'
              : isCompleted
                ? 'font-medium text-slate-800 dark:text-slate-200'
                : 'font-medium text-slate-500 dark:text-slate-400';

            const content = (
              <span className="flex items-center gap-1 sm:gap-2">
                <span
                  className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold tabular-nums transition-colors sm:h-6 sm:w-6 sm:text-xs ${circleClass}`}
                >
                  {isCompleted && !isActive ? (
                    <Check className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                  ) : (
                    step.id
                  )}
                </span>
                <span className={`text-[11px] sm:text-sm whitespace-nowrap ${labelClass}`}>
                  {step.label}
                </span>
              </span>
            );

            return (
              <li
                key={step.id}
                aria-current={isActive ? 'step' : undefined}
                className={
                  idx < STEPS.length - 1
                    ? 'flex shrink-0 items-center sm:flex-auto'
                    : 'flex shrink-0 items-center'
                }
              >
                {isInteractive ? (
                  <button
                    type="button"
                    onClick={() => onSelectStep?.(step.id as 1 | 2 | 3)}
                    className="inline-flex min-h-[36px] items-center rounded-lg px-1 py-1 text-left transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:hover:bg-slate-800 dark:focus-visible:outline-teal-400 sm:px-2"
                  >
                    {content}
                  </button>
                ) : (
                  <div className="inline-flex min-h-[36px] items-center px-1 py-1 sm:px-2">
                    {content}
                  </div>
                )}

                {idx < STEPS.length - 1 && (
                  <div
                    aria-hidden="true"
                    className={`hidden h-px flex-1 sm:mx-3 sm:block ${
                      step.id < currentStep
                        ? 'bg-teal-600/50 dark:bg-teal-400/50'
                        : 'bg-slate-200 dark:bg-slate-800'
                    }`}
                  />
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}
