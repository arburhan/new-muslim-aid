'use client';

import { useState } from 'react';
import Link from 'next/link';
import { signIn } from 'next-auth/react';
import { CheckCircleIcon, ClockIcon, LockClosedIcon, ShieldCheckIcon } from '@heroicons/react/24/outline';

interface Props {
  locale: string;
  token: string;
  valid: boolean;
  loggedIn: boolean;
  userName?: string;
  isAdmin: boolean;
  adminStatus: 'none' | 'pending' | 'approved' | 'rejected' | 'removed';
}

const inputBase =
  'w-full px-4 py-3 rounded-xl border border-gray-200 bg-white text-gray-800 focus:border-green-500 focus:ring-2 focus:ring-green-200 outline-none transition-all';

function StateCard({ icon: Icon, title, children, tone = 'green' }: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  children?: React.ReactNode;
  tone?: 'green' | 'amber' | 'gray';
}) {
  const tones = {
    green: 'bg-green-100 text-green-600',
    amber: 'bg-amber-100 text-amber-600',
    gray: 'bg-gray-100 text-gray-500',
  };
  return (
    <div className="bg-white rounded-3xl border border-gray-100 shadow-lg p-8 text-center max-w-xl mx-auto">
      <div className={`w-16 h-16 mx-auto rounded-2xl flex items-center justify-center mb-4 ${tones[tone]}`}>
        <Icon className="w-8 h-8" />
      </div>
      <h2 className="text-xl font-black text-gray-900 mb-2">{title}</h2>
      <div className="text-gray-600 text-sm leading-relaxed">{children}</div>
    </div>
  );
}

export default function AdminRegisterForm({ locale, token, valid, loggedIn, userName, isAdmin, adminStatus }: Props) {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '', phone: '', note: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [needLogin, setNeedLogin] = useState(false);
  const [done, setDone] = useState(false);

  const selfUrl = `/${locale}/admin-register?token=${encodeURIComponent(token)}`;

  if (isAdmin) {
    return (
      <StateCard icon={ShieldCheckIcon} title="আপনি ইতিমধ্যে অ্যাডমিন">
        <Link href={`/${locale}/dashboard/admin`} className="text-green-700 font-semibold hover:underline">
          অ্যাডমিন প্যানেলে যান →
        </Link>
      </StateCard>
    );
  }

  if (done || adminStatus === 'pending') {
    return (
      <StateCard icon={done ? CheckCircleIcon : ClockIcon} title="আপনার আবেদন পর্যালোচনায় আছে" tone={done ? 'green' : 'amber'}>
        <p className="mb-5">বর্তমান অ্যাডমিনদের কেউ অনুমোদন দিলে ইমেইলে জানানো হবে, ইনশা আল্লাহ।</p>
        <Link href={`/${locale}/dashboard/user`} className="text-green-700 font-semibold hover:underline">
          ড্যাশবোর্ডে যান →
        </Link>
      </StateCard>
    );
  }

  if (!valid) {
    return (
      <StateCard icon={LockClosedIcon} title="লিঙ্কটি কার্যকর নেই" tone="gray">
        <p>এই রেজিস্ট্রেশন লিঙ্কটি বন্ধ বা ইতিমধ্যে ব্যবহার হয়ে গেছে। একজন অ্যাডমিনের কাছ থেকে নতুন লিঙ্ক নিন।</p>
      </StateCard>
    );
  }

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [k]: e.target.value });

  const validate = (): string | null => {
    if (!loggedIn) {
      if (form.name.trim().length < 2) return 'সঠিক নাম দিন (কমপক্ষে ২ অক্ষর)';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return 'সঠিক ইমেইল ঠিকানা দিন';
      if (form.password.length < 8) return 'পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে';
      if (form.password !== form.confirm) return 'পাসওয়ার্ড দুটি মিলছে না';
    }
    if (!/^01[3-9]\d{8}$/.test(form.phone.replace(/\s|-/g, ''))) return 'সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)';
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNeedLogin(false);
    const err = validate();
    if (err) {
      setError(err);
      return;
    }
    setSubmitting(true);
    try {
      const payload = loggedIn
        ? { token, phone: form.phone, note: form.note }
        : { token, phone: form.phone, note: form.note, name: form.name.trim(), email: form.email.trim(), password: form.password };
      const res = await fetch('/api/admin-register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'কিছু একটা ভুল হয়েছে');
        setNeedLogin(Boolean(data.needLogin));
        return;
      }
      if (data.createdAccount) {
        await signIn('credentials', { email: form.email.trim(), password: form.password, redirect: false });
      }
      setDone(true);
    } catch {
      setError('সার্ভারে সংযোগ ত্রুটি। আবার চেষ্টা করুন।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-xl mx-auto space-y-4">
      {adminStatus === 'rejected' || adminStatus === 'removed' ? (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl p-4 text-sm">
          {adminStatus === 'rejected' ? 'আপনার আগের অ্যাডমিন আবেদনটি অনুমোদিত হয়নি।' : 'আগে আপনার অ্যাডমিন অ্যাক্সেস সরানো হয়েছিল।'}{' '}
          চাইলে আবার আবেদন করতে পারেন।
        </div>
      ) : null}

      <div className="bg-blue-50 border border-blue-200 text-blue-800 rounded-2xl p-4 text-sm">
        এই লিঙ্কে শুধু একজন আবেদন করতে পারবেন — জমা দেওয়ার সাথে সাথে লিঙ্কটি বন্ধ হয়ে যাবে।
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">
          {error}
          {needLogin && (
            <Link
              href={`/${locale}/auth/login?callbackUrl=${encodeURIComponent(selfUrl)}`}
              className="block mt-2 font-bold text-green-700 hover:underline"
            >
              লগইন করুন →
            </Link>
          )}
        </div>
      )}

      {loggedIn ? (
        <div className="bg-green-50 border border-green-200 rounded-2xl p-4 text-sm text-green-800">
          আপনি <b>{userName}</b> হিসেবে লগইন করা আছেন — এই অ্যাকাউন্টেই আবেদন যুক্ত হবে।
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm space-y-3">
          <h3 className="font-bold text-gray-900">অ্যাকাউন্ট তথ্য</h3>
          <p className="text-xs text-gray-500">
            আগে থেকে অ্যাকাউন্ট থাকলে{' '}
            <Link href={`/${locale}/auth/login?callbackUrl=${encodeURIComponent(selfUrl)}`} className="text-green-700 font-semibold hover:underline">
              লগইন করে
            </Link>{' '}
            আবেদন করুন।
          </p>
          <input className={inputBase} placeholder="পূর্ণ নাম *" value={form.name} onChange={set('name')} autoComplete="name" />
          <input className={inputBase} type="email" placeholder="ইমেইল *" value={form.email} onChange={set('email')} autoComplete="email" />
          <div className="grid sm:grid-cols-2 gap-3">
            <input className={inputBase} type="password" placeholder="পাসওয়ার্ড (কমপক্ষে ৮) *" value={form.password} onChange={set('password')} autoComplete="new-password" />
            <input className={inputBase} type="password" placeholder="পাসওয়ার্ড আবার *" value={form.confirm} onChange={set('confirm')} autoComplete="new-password" />
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm space-y-3">
        <input className={inputBase} type="tel" placeholder="মোবাইল নম্বর (01XXXXXXXXX) *" value={form.phone} onChange={set('phone')} autoComplete="tel" />
        <textarea className={`${inputBase} min-h-24`} maxLength={500} placeholder="সংক্ষিপ্ত পরিচিতি / ফাউন্ডেশনে আপনার দায়িত্ব (ঐচ্ছিক)" value={form.note} onChange={set('note')} />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full py-4 rounded-2xl font-semibold text-lg text-white bg-linear-to-r from-green-600 to-emerald-600 hover:shadow-xl transition-all disabled:opacity-60"
      >
        {submitting ? 'জমা হচ্ছে...' : 'আবেদন জমা দিন'}
      </button>
    </form>
  );
}
