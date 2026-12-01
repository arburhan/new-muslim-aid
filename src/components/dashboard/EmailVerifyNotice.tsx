'use client';

import { useState } from 'react';
import { EnvelopeIcon, LockClosedIcon } from '@heroicons/react/24/outline';

/** ইমেইল যাচাইয়ের বার্তা — grace = ছোট ব্যানার, locked = পুরো পেজ জুড়ে কার্ড */
export default function EmailVerifyNotice({
  email,
  mode,
  deadline,
}: {
  email: string;
  mode: 'grace' | 'locked';
  /** ISO string — grace অবস্থায় শেষ সময় দেখাতে */
  deadline?: string;
}) {
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [msg, setMsg] = useState('');

  const resend = async () => {
    setState('sending');
    setMsg('');
    try {
      const res = await fetch('/api/auth/verify-email/resend', { method: 'POST' });
      const data = await res.json();
      setState(res.ok ? 'sent' : 'error');
      setMsg(data.message || data.error || '');
    } catch {
      setState('error');
      setMsg('সার্ভারে সংযোগ ত্রুটি। আবার চেষ্টা করুন।');
    }
  };

  const deadlineText = deadline
    ? new Date(deadline).toLocaleString('bn-BD', {
        timeZone: 'Asia/Dhaka',
        day: 'numeric',
        month: 'long',
        hour: 'numeric',
        minute: '2-digit',
      })
    : '';

  const button = (
    <button
      type="button"
      onClick={resend}
      disabled={state === 'sending' || state === 'sent'}
      className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-colors disabled:opacity-60 ${
        mode === 'locked' ? 'bg-green-600 text-white hover:bg-green-700' : 'bg-amber-600 text-white hover:bg-amber-700'
      }`}
    >
      {state === 'sending' ? 'পাঠানো হচ্ছে...' : state === 'sent' ? 'পাঠানো হয়েছে' : 'যাচাই লিংক আবার পাঠান'}
    </button>
  );
  const feedback = msg && (
    <p className={`text-sm mt-3 ${state === 'error' ? 'text-red-600' : 'text-green-700'}`}>{msg}</p>
  );

  if (mode === 'grace') {
    return (
      <div className="mb-6 bg-amber-50 border border-amber-200 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex items-start gap-3 flex-1">
            <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
              <EnvelopeIcon className="w-5 h-5 text-amber-700" />
            </div>
            <div className="text-sm text-amber-900">
              <p className="font-semibold">আপনার ইমেইল ঠিকানা যাচাই করুন</p>
              <p className="mt-0.5 text-amber-800">
                <b>{email}</b> ঠিকানায় একটি যাচাই লিংক পাঠানো হয়েছে।
                {deadlineText && <> <b>{deadlineText}</b> এর মধ্যে যাচাই না করলে অ্যাকাউন্টের সেবাগুলো সাময়িকভাবে বন্ধ থাকবে।</>}
              </p>
            </div>
          </div>
          <div className="shrink-0">{button}</div>
        </div>
        {feedback}
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto bg-white rounded-3xl border border-gray-100 shadow-sm p-8 text-center my-6">
      <div className="w-16 h-16 mx-auto mb-5 rounded-full bg-amber-100 flex items-center justify-center">
        <LockClosedIcon className="w-8 h-8 text-amber-600" />
      </div>
      <h1 className="text-xl font-bold text-gray-900 mb-2">ইমেইল যাচাই প্রয়োজন</h1>
      <p className="text-gray-600 text-sm leading-relaxed mb-1">
        নির্ধারিত ২ দিনের মধ্যে ইমেইল যাচাই না হওয়ায় আপনার অ্যাকাউন্টের সেবাগুলো সাময়িকভাবে বন্ধ রাখা হয়েছে।
      </p>
      <p className="text-gray-600 text-sm leading-relaxed mb-6">
        <b>{email}</b> ঠিকানায় পাঠানো লিংকে ক্লিক করে যাচাই সম্পন্ন করলেই সব সেবা আবার চালু হয়ে যাবে।
      </p>
      {button}
      {feedback}
      <p className="text-xs text-gray-400 mt-5">ইমেইল না পেলে স্প্যাম/জাংক ফোল্ডারটিও দেখে নিন।</p>
    </div>
  );
}
