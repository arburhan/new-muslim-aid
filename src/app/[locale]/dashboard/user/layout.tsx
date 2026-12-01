import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import DashboardShell, { type NavSection } from '@/components/dashboard/DashboardShell';
import { getCurrentUser, canWriteBlog } from '@/lib/current-user';
import { emailVerifyState } from '@/lib/email-verify';
import EmailVerifyNotice from '@/components/dashboard/EmailVerifyNotice';

export const dynamic = 'force-dynamic';

const ROLE_LABEL = {
  approved: 'স্বেচ্ছাসেবক',
  pending: 'স্বেচ্ছাসেবক (অনুমোদনের অপেক্ষায়)',
} as const;

/** ইউজার / স্বেচ্ছাসেবক ড্যাশবোর্ড — বাম পাশে sidebar */
export default async function UserDashboardLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/${locale}/auth/login?callbackUrl=${encodeURIComponent(`/${locale}/dashboard/user`)}`);
  }

  const base = `/${locale}/dashboard/user`;
  const isAdmin = user.role === 'admin';
  const writer = canWriteBlog(user);
  // ২ দিনের মধ্যে ইমেইল যাচাই না করলে locked — যাচাই না করা পর্যন্ত কোনো পেজ দেখানো হয় না
  const verify = emailVerifyState(user);
  const locked = verify === 'locked';

  const sections: NavSection[] = [
    { items: [{ label: 'ড্যাশবোর্ড', href: base, icon: 'home', exact: true }] },
  ];
  if (writer) {
    sections.push({
      title: 'লেখালেখি',
      items: [
        { label: 'আমার ব্লগ', href: `${base}/blogs`, icon: 'blog', exact: true },
        { label: 'নতুন লেখা', href: `${base}/blogs/editor`, icon: 'write' },
      ],
    });
  }
  if (!locked && !isAdmin && user.volunteerStatus !== 'approved') {
    sections.push({
      title: 'স্বেচ্ছাসেবক',
      items: [
        {
          label: user.volunteerStatus === 'pending' ? 'আবেদনের অবস্থা' : 'স্বেচ্ছাসেবক হোন',
          href: `/${locale}/volunteer`,
          icon: 'volunteer',
        },
      ],
    });
  }

  const roleLabel = isAdmin
    ? 'অ্যাডমিন'
    : ROLE_LABEL[user.volunteerStatus as keyof typeof ROLE_LABEL] ?? 'দাতা';

  return (
    <DashboardShell
      variant="user"
      locale={locale}
      sections={sections}
      user={{ name: user.name, email: user.email, roleLabel }}
      switchLink={isAdmin ? { label: 'অ্যাডমিন প্যানেল', href: `/${locale}/dashboard/admin`, icon: 'admin' } : undefined}
    >
      {locked ? (
        <EmailVerifyNotice mode="locked" email={user.email} />
      ) : (
        <>
          {verify === 'grace' && (
            <EmailVerifyNotice mode="grace" email={user.email} deadline={user.emailVerifyDeadline?.toISOString()} />
          )}
          {children}
        </>
      )}
    </DashboardShell>
  );
}
