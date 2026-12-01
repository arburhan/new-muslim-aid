'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { CheckCircleIcon, ClockIcon, LockClosedIcon, PencilSquareIcon } from '@heroicons/react/24/outline';
import { Field } from '@/components/forms/FormRenderer';
import { volunteerConfig } from '@/lib/form-configs';

type VolunteerStatus = 'none' | 'pending' | 'approved' | 'rejected';

interface Props {
  locale: string;
  registrationOpen: boolean;
  loggedIn: boolean;
  userName?: string;
  status: VolunteerStatus;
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

export default function VolunteerForm({ locale, registrationOpen, loggedIn, userName, status }: Props) {
  const router = useRouter();
  const [values, setValues] = useState<Record<string, string | string[]>>({});
  const [account, setAccount] = useState({ name: '', email: '', password: '', confirm: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [needLogin, setNeedLogin] = useState(false);

  if (status === 'approved') {
    return (
      <StateCard icon={CheckCircleIcon} title="আপনি একজন অনুমোদিত স্বেচ্ছাসেবক">
        <p className="mb-5">জাযাকাল্লাহু খাইরান। এখন আপনি ড্যাশবোর্ড থেকে ব্লগ লিখতে পারবেন।</p>
        <Link
          href={`/${locale}/dashboard/user/blogs`}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-green-600 text-white font-bold hover:bg-green-700"
        >
          <PencilSquareIcon className="w-5 h-5" /> আমার ব্লগ
        </Link>
      </StateCard>
    );
  }

  if (status === 'pending') {
    return (
      <StateCard icon={ClockIcon} title="আপনার আবেদন পর্যালোচনায় আছে" tone="amber">
        <p className="mb-5">
          অ্যাডমিন অনুমোদন দিলে ইমেইলে জানানো হবে, ইনশা আল্লাহ। এরপর লগইন করে ব্লগ লিখতে পারবেন।
        </p>
        <Link href={`/${locale}/dashboard/user`} className="text-green-700 font-semibold hover:underline">
          ড্যাশবোর্ডে যান →
        </Link>
      </StateCard>
    );
  }

  if (!registrationOpen) {
    return (
      <StateCard icon={LockClosedIcon} title="বর্তমানে রেজিস্ট্রেশন বন্ধ আছে" tone="gray">
        <p>স্বেচ্ছাসেবক রেজিস্ট্রেশন এই মুহূর্তে বন্ধ। পরবর্তীতে আবার চেষ্টা করুন, ইনশা আল্লাহ।</p>
      </StateCard>
    );
  }

  const setValue = (name: string, value: string | string[]) =>
    setValues((prev) => ({ ...prev, [name]: value }));

  const toggleCheckbox = (name: string, option: string) =>
    setValues((prev) => {
      const cur = Array.isArray(prev[name]) ? (prev[name] as string[]) : [];
      return { ...prev, [name]: cur.includes(option) ? cur.filter((o) => o !== option) : [...cur, option] };
    });

  const validate = (): string | null => {
    if (!loggedIn) {
      if (account.name.trim().length < 2) return 'সঠিক নাম দিন (কমপক্ষে ২ অক্ষর)';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(account.email.trim())) return 'সঠিক ইমেইল ঠিকানা দিন';
      if (account.password.length < 6) return 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে';
      if (account.password !== account.confirm) return 'পাসওয়ার্ড দুটি মিলছে না';
    }
    for (const f of volunteerConfig.fields) {
      if (!f.required) continue;
      const v = values[f.name];
      if (f.type === 'checkbox' ? !Array.isArray(v) || v.length === 0 : !v || String(v).trim() === '') {
        return `"${f.label}" পূরণ করুন`;
      }
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNeedLogin(false);
    const err = validate();
    if (err) {
      setError(err);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setSubmitting(true);
    try {
      const payload = loggedIn
        ? values
        : { ...values, name: account.name.trim(), email: account.email.trim(), password: account.password };
      const res = await fetch('/api/volunteer/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'কিছু একটা ভুল হয়েছে');
        setNeedLogin(Boolean(data.needLogin));
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      // নতুন অ্যাকাউন্ট হলে সরাসরি login করিয়ে দিই
      if (data.createdAccount) {
        await signIn('credentials', {
          email: account.email.trim(),
          password: account.password,
          redirect: false,
        });
      }
      // সফল হলে আলাদা success পেজে পাঠাই — নতুন অ্যাকাউন্ট হলে ইমেইল যাচাইয়ের ধাপও দেখাবে
      router.push(`/${locale}/volunteer/success${data.createdAccount ? '?verify=1' : ''}`);
      return;
    } catch {
      setError('সার্ভারে সংযোগ ত্রুটি। আবার চেষ্টা করুন।');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl mx-auto space-y-4">
      {status === 'rejected' && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl p-4 text-sm">
          আপনার আগের আবেদনটি অনুমোদিত হয়নি। চাইলে তথ্য হালনাগাদ করে আবার আবেদন করতে পারেন।
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">
          {error}
          {needLogin && (
            <Link
              href={`/${locale}/auth/login?callbackUrl=${encodeURIComponent(`/${locale}/volunteer`)}`}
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
            <Link
              href={`/${locale}/auth/login?callbackUrl=${encodeURIComponent(`/${locale}/volunteer`)}`}
              className="text-green-700 font-semibold hover:underline"
            >
              লগইন করে
            </Link>{' '}
            আবেদন করুন।
          </p>
          <input className={inputBase} placeholder="পূর্ণ নাম *" value={account.name}
            onChange={(e) => setAccount({ ...account, name: e.target.value })} autoComplete="name" />
          <input className={inputBase} type="email" placeholder="ইমেইল *" value={account.email}
            onChange={(e) => setAccount({ ...account, email: e.target.value })} autoComplete="email" />
          <div className="grid sm:grid-cols-2 gap-3">
            <input className={inputBase} type="password" placeholder="পাসওয়ার্ড (কমপক্ষে ৬) *" value={account.password}
              onChange={(e) => setAccount({ ...account, password: e.target.value })} autoComplete="new-password" />
            <input className={inputBase} type="password" placeholder="পাসওয়ার্ড আবার *" value={account.confirm}
              onChange={(e) => setAccount({ ...account, confirm: e.target.value })} autoComplete="new-password" />
          </div>
        </div>
      )}

      {volunteerConfig.fields.map((field) => (
        <Field
          key={field.name}
          field={field}
          values={values}
          files={{}}
          setValue={setValue}
          toggleCheckbox={toggleCheckbox}
          setFile={() => {}}
        />
      ))}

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
