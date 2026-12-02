import type { Metadata } from 'next';
import AdminRegisterForm from '@/components/admin/AdminRegisterForm';
import { getCurrentUser } from '@/lib/current-user';
import { isAdminRegTokenValid } from '@/lib/admin-registration';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'অ্যাডমিন রেজিস্ট্রেশন | NewMuslim Aid Foundation',
  robots: { index: false, follow: false },
};

/** গোপন লিঙ্ক দিয়ে অ্যাডমিন আবেদন — `/bn/admin-register?token=...` */
export default async function AdminRegisterPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const [{ locale }, { token = '' }] = await Promise.all([params, searchParams]);
  const [user, valid] = await Promise.all([getCurrentUser(), isAdminRegTokenValid(String(token))]);

  return (
    <div className="min-h-screen bg-linear-to-br from-green-50 via-white to-emerald-50">
      <section className="pt-8 pb-6 text-center px-4">
        <div className="inline-flex items-center gap-2 bg-green-100 text-green-700 px-4 py-1.5 rounded-full text-sm font-semibold mb-4">
          অ্যাডমিন প্যানেল
        </div>
        <h1 className="text-xl md:text-2xl lg:text-3xl font-black text-gray-900 leading-tight mb-3">
          অ্যাডমিন হিসেবে আবেদন
        </h1>
        <p className="text-gray-600 max-w-2xl mx-auto">
          আবেদন জমা হলে বর্তমান অ্যাডমিনদের কেউ অনুমোদন দিলে তবেই অ্যাডমিন প্যানেলে প্রবেশ করতে পারবেন।
        </p>
      </section>
      <section className="pb-16 px-4">
        <AdminRegisterForm
          locale={locale}
          token={String(token)}
          valid={valid}
          loggedIn={Boolean(user)}
          userName={user?.name}
          isAdmin={user?.role === 'admin'}
          adminStatus={user?.adminStatus ?? 'none'}
        />
      </section>
    </div>
  );
}
