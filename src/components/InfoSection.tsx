import { Camera, ClipboardCheck, HelpCircle, ShieldCheck, Users } from 'lucide-react';

const HOW_IT_WORKS_STEPS = [
  {
    step: 1,
    title: 'Choose your household',
    description:
      'Pick Solo / Boarding House or Family / Household and toggle infant, elderly, or pet needs.',
    Icon: Users,
  },
  {
    step: 2,
    title: 'Upload one photo of your go bag',
    description:
      'Lay items side by side in bright light with pouches open, or try the bundled sample photo.',
    Icon: Camera,
  },
  {
    step: 3,
    title: 'Get your readiness score and shopping list',
    description:
      'Review your OCD checklist score, confirm closed pouches, and copy or print priority gaps.',
    Icon: ClipboardCheck,
  },
];

export function InfoSection() {
  const cardClass =
    'rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-6';

  const cardIconBoxClass =
    'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-950/70 dark:text-teal-400';

  return (
    <section
      aria-label="How it works and about AndamBag"
      className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12 print:hidden"
    >
      {/* 1. How it works */}
      <div className={`${cardClass} lg:col-span-8`}>
        <div className="mb-4 flex items-start gap-3">
          <div className={cardIconBoxClass}>
            <HelpCircle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              How it works
            </h2>
            <p className="mt-0.5 text-xs leading-snug text-slate-600 dark:text-slate-400 sm:text-sm">
              Three quick steps to audit your typhoon go bag.
            </p>
          </div>
        </div>

        <ol className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {HOW_IT_WORKS_STEPS.map(({ step, title, description, Icon }) => (
            <li
              key={step}
              className="flex flex-col rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-950/50"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-teal-700 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-teal-400 dark:ring-slate-700">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <span className="font-mono flex h-6 w-6 items-center justify-center rounded-full bg-teal-700 text-xs font-semibold tabular-nums text-white dark:bg-teal-400 dark:text-slate-950">
                  {step}
                </span>
              </div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {description}
              </p>
            </li>
          ))}
        </ol>
      </div>

      {/* 2. About AndamBag */}
      <div className={`${cardClass} lg:col-span-4`}>
        <div className="mb-4 flex items-start gap-3">
          <div className={cardIconBoxClass}>
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              About AndamBag
            </h2>
            <p className="mt-0.5 text-xs leading-snug text-slate-600 dark:text-slate-400 sm:text-sm">
              Community typhoon readiness for Cebu City.
            </p>
          </div>
        </div>

        <p className="border-t border-slate-100 pt-4 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:text-slate-300">
          AndamBag supports UN SDG 13 Climate Action (Target 13.1) by helping households in
          flood-prone barangays prepare before typhoons strike. It checks visible supplies against
          the Office of Civil Defense go-bag list so families can spot urgent gaps quickly. Built
          with Google AI Studio and Gemini.
        </p>
      </div>
    </section>
  );
}
