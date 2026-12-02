import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import DashboardShell, { type NavSection } from '@/components/dashboard/DashboardShell';
import { getCurrentUser } from '@/lib/current-user';
import { getAdminCounts } from '@/lib/admin-stats';

export const dynamic = 'force-dynamic';

/** অ্যাডমিন প্যানেল — বাম পাশে sidebar (অপেক্ষমাণ কাজের ব্যাজ সহ) */
export default async function AdminLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const user = await getCurrentUser();
  // proxy ও API তেও যাচাই হয় — এখানে DB থেকে আবার দেখা (role বদলালে পুরনো JWT এ ভরসা নয়)
  if (!user || user.role !== 'admin') redirect(`/${locale}/dashboard/user`);

  const c = await getAdminCounts();
  const base = `/${locale}/dashboard/admin`;

  const sections: NavSection[] = [
    { items: [{ label: 'ওভারভিউ', href: base, icon: 'overview', exact: true }] },
    {
      title: 'আবেদন',
      items: [
        { label: 'নিকাহ সহায়তা', href: `${base}/nikah-aid`, icon: 'nikah', badge: c.nikahNew },
        { label: 'জন্মনিবন্ধন সংশোধন', href: `${base}/birth-CertificateReform`, icon: 'birth', badge: c.nafNew },
      ],
    },
    {
      title: 'স্বেচ্ছাসেবক ও ব্লগ',
      items: [
        { label: 'স্বেচ্ছাসেবক', href: `${base}/volunteers`, icon: 'volunteer', badge: c.volunteersPending },
        { label: 'ব্লগ রিভিউ', href: `${base}/blogs`, icon: 'blog', badge: c.blogsPending },
      ],
    },
    {
      title: 'ব্যবস্থাপনা',
      items: [{ label: 'অ্যাডমিন', href: `${base}/admins`, icon: 'admin', badge: c.adminsPending }],
    },
  ];

  return (
    <DashboardShell
      variant="admin"
      locale={locale}
      sections={sections}
      user={{ name: user.name, email: user.email, roleLabel: 'অ্যাডমিন' }}
      switchLink={{ label: 'আমার ড্যাশবোর্ড', href: `/${locale}/dashboard/user`, icon: 'user' }}
    >
      {children}
    </DashboardShell>
  );
}
