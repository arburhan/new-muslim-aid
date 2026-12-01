import type { Metadata } from 'next';
import VolunteerForm from '@/components/volunteer/VolunteerForm';
import { getCurrentUser } from '@/lib/current-user';
import { isVolunteerRegistrationOpen } from '@/lib/settings';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'স্বেচ্ছাসেবক রেজিস্ট্রেশন | NewMuslim Aid Foundation',
  description: 'নওমুসলিমদের পাশে দাঁড়াতে নিউমুসলিম এইড ফাউন্ডেশনের স্বেচ্ছাসেবক দলে যোগ দিন।',
};

export default async function VolunteerPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const [user, registrationOpen] = await Promise.all([getCurrentUser(), isVolunteerRegistrationOpen()]);

  return (
    <div className="min-h-screen bg-linear-to-br from-green-50 via-white to-emerald-50">
      <section className="pt-8 pb-6 text-center px-4">
        <div className="inline-flex items-center gap-2 bg-green-100 text-green-700 px-4 py-1.5 rounded-full text-sm font-semibold mb-4">
          <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
          স্বেচ্ছাসেবক দল
        </div>
        <h1 className="text-xl md:text-2xl lg:text-3xl font-black text-gray-900 leading-tight mb-3">
          নওমুসলিমদের পাশে দাঁড়ান{' '}
          <span className="bg-linear-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
            স্বেচ্ছাসেবক হয়ে
          </span>
        </h1>
        <p className="text-gray-600 max-w-2xl mx-auto">
          দাওয়াহ, শিক্ষা, লেখালেখি, ডিজাইন বা আপনার যেকোনো দক্ষতা দিয়ে সহযোগিতা করুন।
          অনুমোদিত স্বেচ্ছাসেবকরা আমাদের ব্লগে লিখতে পারবেন।
        </p>
      </section>

      <section className="pb-16 px-4">
        <VolunteerForm
          locale={locale}
          registrationOpen={registrationOpen}
          loggedIn={Boolean(user)}
          userName={user?.name}
          status={user?.volunteerStatus ?? 'none'}
        />
      </section>
    </div>
  );
}
