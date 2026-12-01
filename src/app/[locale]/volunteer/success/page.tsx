import type { Metadata } from 'next';
import Link from 'next/link';
import {
  AtSymbolIcon,
  CheckIcon,
  DocumentCheckIcon,
  EnvelopeIcon,
  PencilSquareIcon,
  ShieldCheckIcon,
} from '@heroicons/react/24/outline';

export const metadata: Metadata = {
  title: 'আবেদন সফল হয়েছে | NewMuslim Aid Foundation',
  robots: { index: false },
};

type Step = { icon: typeof CheckIcon; title: string; text: string; done?: boolean; highlight?: boolean };

// নতুন অ্যাকাউন্টের জন্য — ইমেইল যাচাই (২ দিন সময়)
const verifyStep: Step = {
  icon: AtSymbolIcon,
  title: 'ইমেইল যাচাই করুন — ২ দিনের মধ্যে',
  text: 'আপনার ইমেইলে একটি যাচাই লিংক পাঠানো হয়েছে। লিংকে ক্লিক করে ঠিকানাটি নিশ্চিত করুন। ২ দিনের মধ্যে যাচাই না করলে যাচাই সম্পন্ন না হওয়া পর্যন্ত অ্যাকাউন্টের সেবাগুলো সাময়িকভাবে বন্ধ থাকবে।',
  highlight: true,
};

// আবেদন জমার পর কী কী ধাপ বাকি — ক্রমানুসারে
const baseSteps: Step[] = [
  {
    icon: DocumentCheckIcon,
    title: 'আবেদন জমা হয়েছে',
    text: 'আপনার তথ্য আমাদের কাছে সফলভাবে পৌঁছেছে।',
    done: true,
  },
  {
    icon: ShieldCheckIcon,
    title: 'অ্যাডমিন যাচাই করবেন',
    text: 'আমাদের টিম আপনার আবেদনটি পর্যালোচনা করবে।',
  },
  {
    icon: EnvelopeIcon,
    title: 'ইমেইলে জানানো হবে',
    text: 'অনুমোদন হলে আপনার ইমেইলে নিশ্চিতকরণ বার্তা পাঠানো হবে।',
  },
  {
    icon: PencilSquareIcon,
    title: 'লগইন করে ব্লগ লিখুন',
    text: 'অনুমোদনের পর লগইন করে ড্যাশবোর্ড থেকে ব্লগ লিখতে পারবেন।',
  },
];

export default async function VolunteerSuccessPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ verify?: string }>;
}) {
  const { locale } = await params;
  const needVerify = (await searchParams).verify === '1';
  const steps = needVerify ? [baseSteps[0], verifyStep, ...baseSteps.slice(1)] : baseSteps;

  return (
    <div className="min-h-screen bg-linear-to-br from-green-50 via-white to-emerald-50 px-4 py-12 md:py-16">
      <div className="max-w-xl mx-auto">
        {/* সফলতার বার্তা */}
        <div className="text-center mb-8">
          <div className="relative w-20 h-20 mx-auto mb-5">
            <span className="absolute inset-0 rounded-full bg-green-200 animate-ping opacity-40" />
            <div className="relative w-20 h-20 rounded-full bg-linear-to-br from-green-500 to-emerald-600 flex items-center justify-center shadow-lg shadow-green-600/30">
              <CheckIcon className="w-10 h-10 text-white" strokeWidth={2.5} />
            </div>
          </div>
          <h1 className="text-xl md:text-2xl lg:text-3xl font-bold text-gray-900 mb-2">
            আলহামদুলিল্লাহ! আবেদন সফল হয়েছে
          </h1>
          <p className="text-gray-600 leading-relaxed">
            স্বেচ্ছাসেবক হিসেবে আবেদন করার জন্য জাযাকাল্লাহু খাইরান।
            <br className="hidden sm:block" />
            নিচে পরবর্তী ধাপগুলো দেখে নিন।
          </p>
        </div>

        {/* পরবর্তী ধাপ */}
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 md:p-8">
          <h2 className="text-sm font-semibold text-gray-500 mb-5">এরপর যা হবে</h2>
          <ol className="relative">
            {steps.map((s, i) => (
              <li key={s.title} className="relative flex gap-4 pb-6 last:pb-0">
                {i < steps.length - 1 && (
                  <span className="absolute left-5 top-11 bottom-1 w-px bg-gray-200" aria-hidden />
                )}
                <div
                  className={`shrink-0 w-10 h-10 rounded-xl flex items-center justify-center ${
                    s.done
                      ? 'bg-green-600 text-white'
                      : s.highlight
                        ? 'bg-amber-100 text-amber-700 border border-amber-200'
                        : 'bg-green-50 text-green-700 border border-green-100'
                  }`}
                >
                  <s.icon className="w-5 h-5" />
                </div>
                <div className="pt-1">
                  <p className={`font-semibold ${s.highlight ? 'text-amber-800' : 'text-gray-900'}`}>{s.title}</p>
                  <p className="text-sm text-gray-600 mt-0.5">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <p className="text-xs text-gray-500 text-center mt-4">
          ইমেইল না পেলে স্প্যাম/জাংক ফোল্ডারটিও দেখে নিন।
        </p>

        {/* বাটন */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center mt-8">
          <Link
            href={`/${locale}/dashboard/user`}
            className="inline-flex justify-center items-center px-6 py-3 rounded-xl bg-green-600 text-white font-semibold hover:bg-green-700 transition-colors"
          >
            ড্যাশবোর্ডে যান
          </Link>
          <Link
            href={`/${locale}`}
            className="inline-flex justify-center items-center px-6 py-3 rounded-xl bg-white border border-gray-200 text-gray-700 font-semibold hover:border-green-400 hover:text-green-700 transition-colors"
          >
            হোম পেজে ফিরুন
          </Link>
        </div>
      </div>
    </div>
  );
}
