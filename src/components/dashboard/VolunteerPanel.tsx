'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { ArrowRightIcon, HandRaisedIcon } from '@heroicons/react/24/outline';
import { Badge, REVIEW_STATUS, buttonClass, cardClass } from '@/components/dashboard/ui';

interface Status {
  registrationOpen: boolean;
  volunteerStatus: 'none' | 'pending' | 'approved' | 'rejected';
  isAdmin: boolean;
  canWriteBlog: boolean;
}

/** ড্যাশবোর্ডে স্বেচ্ছাসেবক অবস্থা */
export default function VolunteerPanel() {
  const [s, setS] = useState<Status | null>(null);
  const locale = useLocale();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/volunteer/status');
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) setS(data);
      } catch {
        /* empty */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!s) return null;

  const statusText: Record<Status['volunteerStatus'], string> = {
    none: 'আপনি এখনো স্বেচ্ছাসেবক হিসেবে আবেদন করেননি।',
    pending: 'আপনার স্বেচ্ছাসেবক আবেদন পর্যালোচনায় আছে।',
    approved: 'আপনি একজন অনুমোদিত স্বেচ্ছাসেবক। আপনি ব্লগ লিখতে পারবেন।',
    rejected: 'আপনার আগের আবেদনটি অনুমোদিত হয়নি।',
  };

  // অ্যাডমিন হলে অবস্থা-লেখা দরকার নেই — sidebar এ ভূমিকা আছে
  if (s.isAdmin && s.volunteerStatus === 'none') return null;

  // অবস্থা অনুযায়ী পরের পদক্ষেপ: আবেদন করা / আবেদন দেখা / ব্লগ লেখা
  const action =
    s.volunteerStatus === 'approved'
      ? { label: 'আমার ব্লগ', href: `/${locale}/dashboard/user/blogs` }
      : s.volunteerStatus === 'pending'
        ? { label: 'আবেদনের অবস্থা', href: `/${locale}/volunteer` }
        : s.registrationOpen
          ? { label: s.volunteerStatus === 'rejected' ? 'আবার আবেদন করুন' : 'স্বেচ্ছাসেবক হোন', href: `/${locale}/volunteer` }
          : null;
  const badge = s.volunteerStatus === 'none' ? null : REVIEW_STATUS[s.volunteerStatus];

  return (
    <div className={`${cardClass} flex flex-col gap-3 p-4 sm:flex-row sm:items-center`}>
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-green-50 text-green-700">
          <HandRaisedIcon className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-slate-900">
            স্বেচ্ছাসেবক
            {badge && <Badge tone={badge.tone}>{badge.label}</Badge>}
          </p>
          <p className="text-[13px] text-slate-500">{statusText[s.volunteerStatus]}</p>
        </div>
      </div>
      {action && (
        <Link href={action.href} className={`${buttonClass('secondary', 'sm')} self-start sm:self-auto`}>
          {action.label}
          <ArrowRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}
