/**
 * ড্যাশবোর্ডের (অ্যাডমিন + ইউজার + স্বেচ্ছাসেবক) অভিন্ন UI উপাদান ও স্টাইল।
 *
 * নিয়ম: ড্যাশবোর্ডের কোনো পেজে নতুন করে কার্ড/ব্যাজ/বাটনের class লিখবেন না — এখান থেকে নিন,
 * যাতে সব পেজ একই রকম দেখায়। রং: নিরপেক্ষ = slate, মূল রং = green-700, অবস্থা = Badge এর tone।
 *
 * এই ফাইলে 'use client' নেই এবং কোনো hook নেই — server ও client দুই ধরনের পেজেই ব্যবহার করা যায়।
 * (Modal আলাদা ফাইলে, কারণ ওটায় hook লাগে।)
 */
import Link from 'next/link';
import type { ComponentType, ReactNode, SVGProps } from 'react';

export type IconType = ComponentType<SVGProps<SVGSVGElement>>;

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

/** সংখ্যা → বাংলা অঙ্ক */
export const bn = (n: number | string) => Number(n).toLocaleString('bn-BD');

/* ───────────── কার্ড ───────────── */

export const cardClass = 'bg-white rounded-xl border border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)]';

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx(cardClass, className)}>{children}</div>;
}

/** শিরোনাম-সহ কার্ড: উপরে শিরোনাম (+ ডানে action), নিচে বিষয়বস্তু। padded=false হলে টেবিল/তালিকা কিনারা পর্যন্ত যায় */
export function SectionCard({
  title,
  description,
  action,
  icon: Icon,
  padded = true,
  className,
  children,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  icon?: IconType;
  padded?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={cx(cardClass, 'overflow-hidden', className)}>
      <header className="flex items-start justify-between gap-4 px-5 py-4 border-b border-slate-100">
        <div className="flex items-start gap-3 min-w-0">
          {Icon && (
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
              <Icon className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0">
            <h2 className="text-[15px] font-semibold text-slate-900">{title}</h2>
            {description && <p className="mt-0.5 text-[13px] text-slate-500">{description}</p>}
          </div>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </header>
      <div className={padded ? 'p-5' : ''}>{children}</div>
    </section>
  );
}

/* ───────────── বাটন ───────────── */

const BTN_BASE =
  'inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-colors whitespace-nowrap ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600/30 disabled:opacity-50 disabled:pointer-events-none';
const BTN_VARIANT = {
  primary: 'bg-green-700 text-white hover:bg-green-800 shadow-sm',
  secondary: 'bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 hover:text-slate-900 shadow-sm',
  danger: 'bg-red-600 text-white hover:bg-red-700 shadow-sm',
  dangerSoft: 'bg-white text-red-700 border border-red-200 hover:bg-red-50',
  ghost: 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
} as const;
const BTN_SIZE = { sm: 'h-8 px-3 text-[13px]', md: 'h-9 px-3.5 text-sm', lg: 'h-10 px-4 text-sm' } as const;

export function buttonClass(variant: keyof typeof BTN_VARIANT = 'primary', size: keyof typeof BTN_SIZE = 'md') {
  return cx(BTN_BASE, BTN_VARIANT[variant], BTN_SIZE[size]);
}

/** শুধু আইকনের বাটন (তালিকার সারিতে দেখুন/সম্পাদনা/মুছুন) */
export const iconButtonClass =
  'inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600/30';

/** ইনপুট / টেক্সট-এরিয়া */
export const inputClass =
  'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm ' +
  'outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-600/20';

/* ───────────── ব্যাজ ───────────── */

export type Tone = 'green' | 'amber' | 'red' | 'blue' | 'slate' | 'violet';

const BADGE_TONE: Record<Tone, { wrap: string; dot: string }> = {
  green: { wrap: 'bg-green-50 text-green-800 ring-green-600/20', dot: 'bg-green-600' },
  amber: { wrap: 'bg-amber-50 text-amber-800 ring-amber-600/20', dot: 'bg-amber-500' },
  red: { wrap: 'bg-red-50 text-red-700 ring-red-600/15', dot: 'bg-red-500' },
  blue: { wrap: 'bg-blue-50 text-blue-700 ring-blue-600/15', dot: 'bg-blue-500' },
  slate: { wrap: 'bg-slate-100 text-slate-600 ring-slate-500/15', dot: 'bg-slate-400' },
  violet: { wrap: 'bg-violet-50 text-violet-700 ring-violet-600/15', dot: 'bg-violet-500' },
};

export function Badge({ tone = 'slate', dot = true, children }: { tone?: Tone; dot?: boolean; children: ReactNode }) {
  const t = BADGE_TONE[tone];
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset whitespace-nowrap', t.wrap)}>
      {dot && <span className={cx('h-1.5 w-1.5 rounded-full', t.dot)} aria-hidden="true" />}
      {children}
    </span>
  );
}

/** আবেদন ফর্মের অবস্থা (নিকাহ / জন্মনিবন্ধন) */
export const FORM_STATUS: Record<string, { label: string; tone: Tone }> = {
  new: { label: 'নতুন', tone: 'blue' },
  reviewed: { label: 'দেখা হয়েছে', tone: 'amber' },
  contacted: { label: 'যোগাযোগ হয়েছে', tone: 'green' },
  archived: { label: 'সংরক্ষিত', tone: 'slate' },
};

/** ব্লগ পোস্টের অবস্থা */
export const BLOG_STATUS_TONE: Record<string, Tone> = { draft: 'slate', pending: 'amber', approved: 'green', rejected: 'red' };

/** স্বেচ্ছাসেবক / অ্যাডমিন আবেদনের অবস্থা */
export const REVIEW_STATUS: Record<string, { label: string; tone: Tone }> = {
  pending: { label: 'অপেক্ষমাণ', tone: 'amber' },
  approved: { label: 'অনুমোদিত', tone: 'green' },
  rejected: { label: 'বাতিল', tone: 'red' },
  removed: { label: 'অপসারিত', tone: 'slate' },
};

/* ───────────── ট্যাব ───────────── */

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: { key: T; label: string; count?: number }[];
  value: T;
  onChange: (key: T) => void;
}) {
  return (
    <div role="tablist" className="inline-flex max-w-full flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
      {tabs.map((t) => {
        const active = t.key === value;
        return (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.key)}
            className={cx(
              'inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600/30',
              active ? 'bg-white text-slate-900 shadow-sm ring-1 ring-slate-200' : 'text-slate-600 hover:text-slate-900'
            )}
          >
            {t.label}
            {t.count ? (
              <span
                className={cx(
                  'min-w-5 rounded-full px-1.5 text-center text-[11px] font-semibold tabular-nums leading-5',
                  active ? 'bg-green-700 text-white' : 'bg-slate-200 text-slate-600'
                )}
              >
                {bn(t.count)}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

/* ───────────── টেবিল ───────────── */

/** টেবিলের class — <table className={tableClass.table}> ইত্যাদি */
export const tableClass = {
  wrap: 'overflow-x-auto',
  table: 'w-full text-sm',
  thead: 'bg-slate-50/80 border-b border-slate-200',
  th: 'px-5 py-2.5 text-left text-xs font-medium text-slate-500 whitespace-nowrap',
  tbody: 'divide-y divide-slate-100',
  tr: 'transition-colors hover:bg-slate-50',
  td: 'px-5 py-3 text-slate-600',
  tdStrong: 'px-5 py-3 font-medium text-slate-900',
};

/* ───────────── অবতার ───────────── */

const AVATAR_TONES = ['bg-green-100 text-green-800', 'bg-sky-100 text-sky-800', 'bg-amber-100 text-amber-800', 'bg-violet-100 text-violet-800', 'bg-rose-100 text-rose-800', 'bg-teal-100 text-teal-800'];

/** নামের প্রথম অক্ষর দিয়ে গোল অবতার — নাম অনুযায়ী রং স্থির থাকে */
export function Avatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' | 'lg' }) {
  const ch = [...(name || '?').trim()][0] ?? '?';
  let h = 0;
  for (const c of name || '') h = (h * 31 + c.codePointAt(0)!) % 997;
  const sz = size === 'sm' ? 'h-7 w-7 text-xs' : size === 'lg' ? 'h-10 w-10 text-base' : 'h-8 w-8 text-sm';
  return (
    <span className={cx('inline-flex shrink-0 items-center justify-center rounded-full font-semibold', sz, AVATAR_TONES[h % AVATAR_TONES.length])} aria-hidden="true">
      {ch.toUpperCase()}
    </span>
  );
}

/* ───────────── ফাঁকা অবস্থা ও লোডিং ───────────── */

export function EmptyState({ icon: Icon, title, hint, action }: { icon?: IconType; title: string; hint?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      {Icon && (
        <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400">
          <Icon className="h-5.5 w-5.5" aria-hidden="true" />
        </span>
      )}
      <p className="text-sm font-medium text-slate-700">{title}</p>
      {hint && <p className="mt-1 max-w-sm text-[13px] text-slate-500">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** তালিকা/টেবিল লোড হওয়ার সময়ের ধূসর সারি */
export function SkeletonRows({ rows = 4 }: { rows?: number }) {
  return (
    <div className="divide-y divide-slate-100" aria-busy="true" aria-label="লোড হচ্ছে">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-5 py-3.5">
          <div className="h-8 w-8 shrink-0 animate-pulse rounded-full bg-slate-100" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-1/3 animate-pulse rounded bg-slate-100" />
            <div className="h-2.5 w-1/5 animate-pulse rounded bg-slate-100" />
          </div>
          <div className="h-5 w-16 animate-pulse rounded-md bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

/* ───────────── পরিসংখ্যান কার্ড ───────────── */

const STAT_TONE: Record<Tone, string> = {
  green: 'bg-green-50 text-green-700',
  amber: 'bg-amber-50 text-amber-700',
  red: 'bg-rose-50 text-rose-600',
  blue: 'bg-sky-50 text-sky-700',
  slate: 'bg-slate-100 text-slate-600',
  violet: 'bg-violet-50 text-violet-700',
};

/**
 * একটি সংখ্যা + লেবেল। href দিলে পুরো কার্ড লিংক হয়।
 * attention=true হলে (অপেক্ষমাণ কাজ আছে) সংখ্যার পাশে হলুদ বিন্দু দেখায়।
 */
export function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  tone = 'slate',
  href,
  attention,
}: {
  icon: IconType;
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: Tone;
  href?: string;
  attention?: boolean;
}) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-slate-500">{label}</p>
        <span className={cx('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', STAT_TONE[tone])}>
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-2 flex items-center gap-2 text-[28px] font-semibold leading-none tracking-tight text-slate-900 tabular-nums">
        {value}
        {attention && <span className="h-2 w-2 rounded-full bg-amber-500 ring-4 ring-amber-100" title="মনোযোগ প্রয়োজন" />}
      </p>
      {hint && <p className="mt-2 text-[13px] text-slate-500">{hint}</p>}
    </>
  );
  const cls = cx(cardClass, 'block p-5');
  return href ? (
    <Link href={href} className={cx(cls, 'transition-shadow hover:shadow-md hover:border-slate-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600/30')}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/* ───────────── বিবরণ তালিকা (মোডালের ভেতরে লেবেল → মান) ───────────── */

export function DetailList({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="divide-y divide-slate-100 rounded-lg border border-slate-200">
      {items.map((it, i) => (
        <div key={i} className="grid grid-cols-1 gap-1 px-4 py-2.5 sm:grid-cols-3 sm:gap-4">
          <dt className="text-[13px] text-slate-500">{it.label}</dt>
          <dd className="text-sm text-slate-900 sm:col-span-2 whitespace-pre-line break-words">{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** পেজের ভেতরের সতর্কতা/তথ্য বার্তা */
export function Notice({ tone = 'amber', children }: { tone?: 'amber' | 'red' | 'green' | 'blue'; children: ReactNode }) {
  const t = {
    amber: 'border-amber-200 bg-amber-50 text-amber-900',
    red: 'border-red-200 bg-red-50 text-red-800',
    green: 'border-green-200 bg-green-50 text-green-900',
    blue: 'border-blue-200 bg-blue-50 text-blue-900',
  }[tone];
  return <div className={cx('rounded-lg border px-4 py-3 text-sm', t)}>{children}</div>;
}
