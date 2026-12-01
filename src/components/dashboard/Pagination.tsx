'use client';

import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline';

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
  const btn =
    'p-2 rounded-xl border border-gray-200 bg-white hover:bg-green-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all';
  return (
    <div className={`flex items-center justify-between ${className}`}>
      <p className="text-sm text-gray-500">
        পেজ {page.toLocaleString('bn-BD')} / {totalPages.toLocaleString('bn-BD')}
      </p>
      <div className="flex gap-2">
        <button type="button" aria-label="আগের পেজ" onClick={() => onChange(Math.max(1, page - 1))} disabled={page <= 1} className={btn}>
          <ChevronLeftIcon className="w-4 h-4 text-gray-600" />
        </button>
        <button type="button" aria-label="পরের পেজ" onClick={() => onChange(Math.min(totalPages, page + 1))} disabled={page >= totalPages} className={btn}>
          <ChevronRightIcon className="w-4 h-4 text-gray-600" />
        </button>
      </div>
    </div>
  );
}
