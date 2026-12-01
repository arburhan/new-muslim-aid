'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { HandRaisedIcon, PencilSquareIcon, ShieldCheckIcon } from '@heroicons/react/24/outline';

interface Status {
  registrationOpen: boolean;
  volunteerStatus: 'none' | 'pending' | 'approved' | 'rejected';
  isAdmin: boolean;
  canWriteBlog: boolean;
}

/** ড্যাশবোর্ডে স্বেচ্ছাসেবক অবস্থা + ব্লগ / অ্যাডমিন লিঙ্ক */
export default function VolunteerPanel({ locale }: { locale: string }) {
  const [s, setS] = useState<Status | null>(null);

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

  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-green-100 flex flex-col sm:flex-row sm:items-center gap-4">
      <div className="flex items-center gap-3 flex-1">
        <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center shrink-0">
          <HandRaisedIcon className="w-5 h-5 text-green-600" />
        </div>
        <p className="text-sm text-gray-700">
          {s.isAdmin && s.volunteerStatus === 'none' ? 'আপনি অ্যাডমিন।' : statusText[s.volunteerStatus]}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {s.isAdmin && (
          <Link
            href={`/${locale}/dashboard/admin`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gray-900 text-white text-sm font-semibold hover:bg-gray-700"
          >
            <ShieldCheckIcon className="w-4 h-4" /> অ্যাডমিন প্যানেল
          </Link>
        )}
        {s.canWriteBlog && (
          <Link
            href={`/${locale}/dashboard/user/blogs`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-green-600 text-white text-sm font-semibold hover:bg-green-700"
          >
            <PencilSquareIcon className="w-4 h-4" /> আমার ব্লগ
          </Link>
        )}
        {(s.volunteerStatus === 'none' || s.volunteerStatus === 'rejected') && s.registrationOpen && !s.isAdmin && (
          <Link
            href={`/${locale}/volunteer`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-green-300 text-green-700 text-sm font-semibold hover:bg-green-50"
          >
            স্বেচ্ছাসেবক হিসেবে আবেদন
          </Link>
        )}
      </div>
    </div>
  );
}
