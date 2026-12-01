import type { Metadata } from 'next';
import Link from 'next/link';
import { CheckIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import { hashVerifyToken } from '@/lib/email-verify';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'ইমেইল যাচাই | NewMuslim Aid Foundation',
  robots: { index: false },
};

/** ইমেইলের লিংক থেকে আসা token যাচাই — সফল হলে অ্যাক্সেস সাথে সাথে চালু */
async function verify(token: string): Promise<'ok' | 'invalid'> {
  if (!/^[a-f0-9]{64}$/.test(token)) return 'invalid';
  await connectDB();
  const user = await User.findOneAndUpdate(
    { emailVerifyTokenHash: hashVerifyToken(token), emailVerifyTokenExpiry: { $gt: new Date() } },
    {
      $set: { emailVerifiedAt: new Date() },
      $unset: { emailVerifyTokenHash: 1, emailVerifyTokenExpiry: 1, emailVerifyDeadline: 1 },
    }
  ).select('_id');
  return user ? 'ok' : 'invalid';
}

export default async function VerifyEmailPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { locale } = await params;
  const { token = '' } = await searchParams;
  const result = await verify(token);
  const ok = result === 'ok';

  return (
    <div className="min-h-[70vh] bg-linear-to-br from-green-50 via-white to-emerald-50 px-4 py-16 flex items-center">
      <div className="max-w-md w-full mx-auto bg-white rounded-3xl border border-gray-100 shadow-sm p-8 text-center">
        <div
          className={`w-16 h-16 mx-auto mb-5 rounded-full flex items-center justify-center ${
            ok ? 'bg-linear-to-br from-green-500 to-emerald-600 shadow-lg shadow-green-600/30' : 'bg-amber-100'
          }`}
        >
          {ok ? (
            <CheckIcon className="w-8 h-8 text-white" strokeWidth={2.5} />
          ) : (
            <ExclamationTriangleIcon className="w-8 h-8 text-amber-600" />
          )}
        </div>
        <h1 className="text-xl md:text-2xl font-bold text-gray-900 mb-2">
          {ok ? 'ইমেইল যাচাই সম্পন্ন হয়েছে' : 'লিংকটি কার্যকর নয়'}
        </h1>
        <p className="text-gray-600 leading-relaxed mb-6">
          {ok
            ? 'জাযাকাল্লাহু খাইরান। আপনার ইমেইল ঠিকানা নিশ্চিত করা হয়েছে এবং অ্যাকাউন্টের সব সেবা চালু আছে।'
            : 'লিংকটির মেয়াদ শেষ হয়ে গেছে অথবা এটি আগেই ব্যবহার করা হয়েছে। লগইন করে ড্যাশবোর্ড থেকে নতুন যাচাই লিংক পাঠাতে পারবেন।'}
        </p>
        <Link
          href={`/${locale}/dashboard/user`}
          className="inline-flex justify-center items-center px-6 py-3 rounded-xl bg-green-600 text-white font-semibold hover:bg-green-700 transition-colors"
        >
          ড্যাশবোর্ডে যান
        </Link>
      </div>
    </div>
  );
}
