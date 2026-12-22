'use client';

import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline';
import { bn, buttonClass } from '@/components/dashboard/ui';

/** তালিকার নিচে আগের / পরের পেজ বাটন — এক পেজ হলে কিছুই দেখায় না */
export default function Pagination({
  page,
  totalPages,
  onChange,
  className = '',
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  className?: string;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className={`flex items-center justify-between gap-3 ${className}`}>
      <p className="text-[13px] text-slate-500">
        পেজ <span className="font-medium text-slate-700">{bn(page)}</span> / {bn(totalPages)}
      </p>
      <div className="flex gap-2">
        <button type="button" onClick={() => onChange(Math.max(1, page - 1))} disabled={page <= 1} className={buttonClass('secondary', 'sm')}>
          <ChevronLeftIcon className="h-4 w-4" aria-hidden="true" />
          আগের
        </button>
        <button type="button" onClick={() => onChange(Math.min(totalPages, page + 1))} disabled={page >= totalPages} className={buttonClass('secondary', 'sm')}>
          পরের
          <ChevronRightIcon className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
