'use client';

import { useEffect, useState } from 'react';
import { HandRaisedIcon } from '@heroicons/react/24/outline';

interface Status {
  registrationOpen: boolean;
  volunteerStatus: 'none' | 'pending' | 'approved' | 'rejected';
  isAdmin: boolean;
  canWriteBlog: boolean;
}

/** ড্যাশবোর্ডে স্বেচ্ছাসেবক অবস্থা */
export default function VolunteerPanel() {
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

  // অ্যাডমিন হলে অবস্থা-লেখা দরকার নেই — sidebar এ ভূমিকা আছে
  if (s.isAdmin && s.volunteerStatus === 'none') return null;

  // লিংকগুলো (অ্যাডমিন প্যানেল / আমার ব্লগ / আবেদন) sidebar এ আছে, তাই এখানে শুধু অবস্থা
  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-green-100 flex items-center gap-3">
      <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center shrink-0">
        <HandRaisedIcon className="w-5 h-5 text-green-600" />
      </div>
      <p className="text-sm text-gray-700">{statusText[s.volunteerStatus]}</p>
    </div>
  );
}
