'use client';

import { useEffect, useState, useCallback } from 'react';
import { PageHeader } from '@/components/dashboard/DashboardShell';
import { useSession } from 'next-auth/react';
import { useLocale } from 'next-intl';
import Link from 'next/link';
import {
  HeartIcon,
  LinkIcon,
  ClipboardDocumentIcon,
  CheckIcon,
  UserGroupIcon,
  CurrencyBangladeshiIcon,
  ClockIcon,
  TrophyIcon,
} from '@heroicons/react/24/outline';
import VolunteerPanel from '@/components/dashboard/VolunteerPanel';
import Pagination from '@/components/dashboard/Pagination';
import { Badge, EmptyState, SectionCard, SkeletonRows, StatCard, bn, buttonClass, cardClass, cx, inputClass, tableClass } from '@/components/dashboard/ui';

interface MyDonation {
  _id: string;
  donorName: string;
  amount: number;
  transactionId: string;
  paymentMethod: string;
  type: string;
  date: string;
}

interface ReferralDonor {
  _id: string;
  donorName: string;
  totalAmount: number;
  donationCount: number;
  lastDonation: string;
}

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const locale = useLocale();
  const sessionLoading = status === 'loading';

  // My donations
  const [myDonations, setMyDonations] = useState<MyDonation[]>([]);
  const [myTotal, setMyTotal] = useState(0);
  const [myCount, setMyCount] = useState(0);
  const [myPage, setMyPage] = useState(1);
  const [myTotalPages, setMyTotalPages] = useState(1);
  const [myLoading, setMyLoading] = useState(true);

  // Referral donations
  const [referralDonors, setReferralDonors] = useState<ReferralDonor[]>([]);
  const [referralTotal, setReferralTotal] = useState(0);
  const [referralCount, setReferralCount] = useState(0);
  const [referralPage, setReferralPage] = useState(1);
  const [referralTotalPages, setReferralTotalPages] = useState(1);
  const [referralLoading, setReferralLoading] = useState(true);

  // Clipboard
  const [copied, setCopied] = useState(false);
  const [siteUrl, setSiteUrl] = useState('');

  useEffect(() => {
    setSiteUrl(window.location.origin);
  }, []);

  const referralCode = (session?.user as { referralCode?: string })?.referralCode;
  const referralLink = referralCode && siteUrl ? `${siteUrl}/${locale}/sadaqah/${referralCode}` : null;

  const fetchMyDonations = useCallback(async (page: number) => {
    setMyLoading(true);
    try {
      const res = await fetch(`/api/dashboard/my-donations?page=${page}`);
      const data = await res.json();
      setMyDonations(data.donations || []);
      setMyTotal(data.totalAmount || 0);
      setMyCount(data.count || 0);
      setMyTotalPages(data.totalPages || 1);
    } catch {
      /* empty */
    } finally {
      setMyLoading(false);
    }
  }, []);

  const fetchReferralDonations = useCallback(async (page: number) => {
    setReferralLoading(true);
    try {
      const res = await fetch(`/api/dashboard/referral-donations?page=${page}`);
      const data = await res.json();
      setReferralDonors(data.donations || []);
      setReferralTotal(data.totalAmount || 0);
      setReferralCount(data.count || 0);
      setReferralTotalPages(data.totalPages || 1);
    } catch {
      /* empty */
    } finally {
      setReferralLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMyDonations(myPage);
  }, [fetchMyDonations, myPage]);

  useEffect(() => {
    fetchReferralDonations(referralPage);
  }, [fetchReferralDonations, referralPage]);

  const copyLink = async () => {
    if (!referralLink) return;
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* empty */
    }
  };

  const formatAmount = (amt: number) =>
    new Intl.NumberFormat('bn-BD', { style: 'currency', currency: 'BDT', minimumFractionDigits: 0 }).format(amt);

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString('bn-BD', { year: 'numeric', month: 'long', day: 'numeric' });

  const firstName = session?.user?.name?.split(' ')[0];
  // শীর্ষ তিন দানকারীর ক্রমিক — সোনালি/রুপালি/তামাটে
  const rankTone = ['bg-amber-100 text-amber-800 ring-amber-300', 'bg-slate-100 text-slate-700 ring-slate-300', 'bg-orange-100 text-orange-800 ring-orange-300'];

  return (
    <div className="space-y-5">
      <PageHeader
        title={firstName ? `আসসালামু আলাইকুম, ${firstName}` : 'ড্যাশবোর্ড'}
        subtitle="আপনার দান, সাদকায়ে জারিয়া লিঙ্ক ও স্বেচ্ছাসেবক তথ্য"
        actions={
          <Link href={`/${locale}/donation`} className={buttonClass('primary')}>
            <HeartIcon className="h-4 w-4" aria-hidden="true" />
            দান করুন
          </Link>
        }
      />

      {/* স্বেচ্ছাসেবক অবস্থা */}
      <VolunteerPanel />

      {/* পরিসংখ্যান */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard icon={HeartIcon} tone="green" label="আমার মোট দান" value={formatAmount(myTotal)} hint={`${bn(myCount)} টি লেনদেন`} />
        <StatCard icon={UserGroupIcon} tone="blue" label="লিঙ্কে দান করেছেন" value={`${bn(referralCount)} জন`} hint="আমার সাদকায়ে জারিয়া লিঙ্কে" />
        <StatCard icon={CurrencyBangladeshiIcon} tone="amber" label="লিঙ্কের মোট দান" value={formatAmount(referralTotal)} hint="সাদকায়ে জারিয়া লিঙ্কের মাধ্যমে" />
      </div>

      {/* সাদকায়ে জারিয়া লিঙ্ক */}
      <div className={cx(cardClass, 'overflow-hidden')}>
        <div className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-green-50 text-green-700">
              <LinkIcon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="text-[15px] font-semibold text-slate-900">আমার সাদকায়ে জারিয়া লিঙ্ক</h2>
              <p className="mt-0.5 text-[13px] text-slate-500">
                এই লিঙ্কটি শেয়ার করুন। যারা এই লিঙ্ক থেকে দান করবেন তাদের তথ্য আপনার ড্যাশবোর্ডে দেখতে পারবেন।
              </p>
            </div>
          </div>
          <div className="lg:w-[26rem] lg:shrink-0">
            {sessionLoading ? (
              <div className="h-9 animate-pulse rounded-lg bg-slate-100" />
            ) : referralLink ? (
              <div className="flex gap-2">
                <input readOnly value={referralLink} onFocus={(e) => e.target.select()} aria-label="সাদকায়ে জারিয়া লিঙ্ক" className={cx(inputClass, 'font-mono !text-[13px]')} />
                <button type="button" onClick={copyLink} className={cx(buttonClass(copied ? 'secondary' : 'primary'), 'shrink-0')}>
                  {copied ? <CheckIcon className="h-4 w-4" aria-hidden="true" /> : <ClipboardDocumentIcon className="h-4 w-4" aria-hidden="true" />}
                  {copied ? 'কপি হয়েছে' : 'কপি'}
                </button>
              </div>
            ) : (
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-[13px] text-amber-900">
                রেফারেল লিঙ্ক পাওয়া যাচ্ছে না। পেজটি রিফ্রেশ করুন অথবা আবার লগইন করুন।
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {/* আমার লিঙ্কে যারা দান করেছেন */}
        <SectionCard title="আমার লিঙ্কে যারা দান করেছেন" description="সবচেয়ে বেশি দানকারী সবার উপরে" icon={TrophyIcon} padded={false}>
          {referralLoading ? (
            <SkeletonRows rows={3} />
          ) : referralDonors.length === 0 ? (
            <EmptyState icon={UserGroupIcon} title="এখনো কেউ আপনার লিঙ্কে দান করেননি" hint="উপরের লিঙ্কটি পরিচিতদের সাথে শেয়ার করুন।" />
          ) : (
            <>
              <div className={tableClass.wrap}>
                <table className={tableClass.table}>
                  <thead className={tableClass.thead}>
                    <tr>
                      <th scope="col" className={cx(tableClass.th, 'w-14')}>ক্রম</th>
                      <th scope="col" className={tableClass.th}>নাম</th>
                      <th scope="col" className={cx(tableClass.th, '!text-right')}>বার</th>
                      <th scope="col" className={cx(tableClass.th, '!text-right')}>মোট দান</th>
                    </tr>
                  </thead>
                  <tbody className={tableClass.tbody}>
                    {referralDonors.map((donor, idx) => {
                      const rank = (referralPage - 1) * 10 + idx + 1;
                      return (
                        <tr key={donor._id} className={tableClass.tr}>
                          <td className={tableClass.td}>
                            <span className={cx('inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-xs font-semibold tabular-nums', rank <= 3 ? `ring-1 ring-inset ${rankTone[rank - 1]}` : 'text-slate-500')}>
                              {bn(rank)}
                            </span>
                          </td>
                          <td className={tableClass.tdStrong}>{donor.donorName}</td>
                          <td className={cx(tableClass.td, 'text-right tabular-nums')}>{bn(donor.donationCount)} বার</td>
                          <td className={cx(tableClass.td, 'text-right font-semibold tabular-nums !text-slate-900')}>{formatAmount(donor.totalAmount)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <Pagination page={referralPage} totalPages={referralTotalPages} onChange={setReferralPage} className="border-t border-slate-100 px-5 py-3" />
            </>
          )}
        </SectionCard>

        {/* আমার দানের ইতিহাস */}
        <SectionCard title="আমার দানের ইতিহাস" description="আপনার সফল লেনদেনসমূহ" icon={ClockIcon} padded={false}>
          {myLoading ? (
            <SkeletonRows rows={4} />
          ) : myDonations.length === 0 ? (
            <EmptyState
              icon={HeartIcon}
              title="কোনো দানের তথ্য পাওয়া যায়নি"
              action={
                <Link href={`/${locale}/donation`} className={buttonClass('primary', 'sm')}>
                  এখনই দান করুন
                </Link>
              }
            />
          ) : (
            <>
              <div className={tableClass.wrap}>
                <table className={tableClass.table}>
                  <thead className={tableClass.thead}>
                    <tr>
                      <th scope="col" className={tableClass.th}>তারিখ</th>
                      <th scope="col" className={tableClass.th}>ধরন</th>
                      <th scope="col" className={tableClass.th}>পদ্ধতি</th>
                      <th scope="col" className={cx(tableClass.th, '!text-right')}>পরিমাণ</th>
                    </tr>
                  </thead>
                  <tbody className={tableClass.tbody}>
                    {myDonations.map((d) => (
                      <tr key={d._id} className={tableClass.tr}>
                        <td className={cx(tableClass.td, 'whitespace-nowrap')}>{formatDate(d.date)}</td>
                        <td className={tableClass.td}>
                          <Badge tone={d.type === 'zakat' ? 'blue' : 'green'}>{d.type === 'zakat' ? 'যাকাত' : 'সাদাকাহ'}</Badge>
                        </td>
                        <td className={tableClass.td}>{d.paymentMethod || '—'}</td>
                        <td className={cx(tableClass.td, 'text-right font-semibold tabular-nums !text-slate-900')}>{formatAmount(d.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination page={myPage} totalPages={myTotalPages} onChange={setMyPage} className="border-t border-slate-100 px-5 py-3" />
            </>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
