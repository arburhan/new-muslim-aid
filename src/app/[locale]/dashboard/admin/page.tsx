import Link from 'next/link';
import type { ComponentType, SVGProps } from 'react';
import {
  ArrowRightIcon,
  BanknotesIcon,
  DocumentTextIcon,
  HandRaisedIcon,
  HeartIcon,
  NewspaperIcon,
  UsersIcon,
} from '@heroicons/react/24/outline';
import { PageHeader } from '@/components/dashboard/DashboardShell';
import { getAdminOverview } from '@/lib/admin-stats';

export const dynamic = 'force-dynamic';

type Icon = ComponentType<SVGProps<SVGSVGElement>>;

const bn = (n: number) => n.toLocaleString('bn-BD');
const taka = (n: number) => `৳${n.toLocaleString('bn-BD')}`;
const date = (d?: Date) =>
  d ? new Date(d).toLocaleDateString('bn-BD', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

const FORM_STATUS: Record<string, { label: string; cls: string }> = {
  new: { label: 'নতুন', cls: 'bg-blue-50 text-blue-700' },
  reviewed: { label: 'দেখা হয়েছে', cls: 'bg-amber-50 text-amber-700' },
  contacted: { label: 'যোগাযোগ হয়েছে', cls: 'bg-green-50 text-green-700' },
  archived: { label: 'আর্কাইভ', cls: 'bg-gray-100 text-gray-600' },
};

/** "করণীয়" কার্ড — অপেক্ষমাণ কাজের সংখ্যা */
function ActionCard({ href, icon: Icon, label, value, total, tone }: {
  href: string; icon: Icon; label: string; value: number; total?: string; tone: string;
}) {
  return (
    <Link
      href={href}
      className="group bg-white rounded-2xl border border-gray-200 p-5 hover:border-green-300 hover:shadow-md transition-all"
    >
      <div className="flex items-start justify-between">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${tone}`}>
          <Icon className="w-5 h-5" />
        </div>
        <ArrowRightIcon className="w-4 h-4 text-gray-300 group-hover:text-green-600 group-hover:translate-x-0.5 transition-all" />
      </div>
      <p className="text-3xl font-bold text-gray-900 mt-4 tabular-nums">{bn(value)}</p>
      <p className="text-sm text-gray-600 mt-0.5">{label}</p>
      {total && <p className="text-xs text-gray-400 mt-2">{total}</p>}
    </Link>
  );
}

function Stat({ icon: Icon, label, value, sub }: { icon: Icon; label: string; value: string; sub?: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-9 h-9 rounded-lg bg-gray-50 border border-gray-100 flex items-center justify-center shrink-0">
        <Icon className="w-5 h-5 text-gray-500" />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-gray-500">{label}</p>
        <p className="font-semibold text-gray-900 tabular-nums truncate">
          {value} {sub && <span className="text-xs font-normal text-gray-400">{sub}</span>}
        </p>
      </div>
    </div>
  );
}

function ListCard({ title, href, empty, children }: { title: string; href: string; empty: boolean; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100">
        <h2 className="font-semibold text-gray-900">{title}</h2>
        <Link href={href} className="text-xs font-semibold text-green-700 hover:underline">সব দেখুন →</Link>
      </div>
      {empty ? <p className="px-5 py-8 text-center text-sm text-gray-400">কিছু নেই</p> : <ul className="divide-y divide-gray-100">{children}</ul>}
    </div>
  );
}

function Row({ href, title, meta, badge }: { href: string; title: string; meta: string; badge?: { label: string; cls: string } }) {
  return (
    <li>
      <Link href={href} className="flex items-center gap-3 px-5 py-3 hover:bg-gray-50 transition-colors">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-gray-900 truncate">{title}</p>
          <p className="text-xs text-gray-500">{meta}</p>
        </div>
        {badge && <span className={`text-[11px] px-2 py-0.5 rounded-full font-semibold shrink-0 ${badge.cls}`}>{badge.label}</span>}
      </Link>
    </li>
  );
}

export default async function AdminOverviewPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const base = `/${locale}/dashboard/admin`;
  const o = await getAdminOverview();
  const pendingTotal = o.counts.nikahNew + o.counts.nafNew + o.counts.volunteersPending + o.counts.blogsPending + o.counts.adminsPending;

  return (
    <div className="space-y-6">
      <PageHeader
        title="ওভারভিউ"
        subtitle={pendingTotal > 0 ? `আপনার মনোযোগের অপেক্ষায় ${bn(pendingTotal)} টি কাজ` : 'সব কাজ হালনাগাদ আছে, আলহামদুলিল্লাহ'}
      />

      {/* করণীয় */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <ActionCard href={`${base}/nikah-aid`} icon={HeartIcon} tone="bg-rose-50 text-rose-600"
          label="নতুন নিকাহ আবেদন" value={o.counts.nikahNew} total={`মোট ${bn(o.nikahTotal)} টি`} />
        <ActionCard href={`${base}/birth-CertificateReform`} icon={DocumentTextIcon} tone="bg-sky-50 text-sky-600"
          label="নতুন জন্মনিবন্ধন আবেদন" value={o.counts.nafNew} total={`মোট ${bn(o.nafTotal)} টি`} />
        <ActionCard href={`${base}/volunteers`} icon={HandRaisedIcon} tone="bg-amber-50 text-amber-600"
          label="অপেক্ষমাণ স্বেচ্ছাসেবক" value={o.counts.volunteersPending} total={`অনুমোদিত ${bn(o.volunteersApproved)} জন`} />
        <ActionCard href={`${base}/blogs`} icon={NewspaperIcon} tone="bg-green-50 text-green-600"
          label="রিভিউর অপেক্ষায় ব্লগ" value={o.counts.blogsPending} total={`প্রকাশিত ${bn(o.blogsPublished)} টি`} />
      </div>

      {/* সাধারণ পরিসংখ্যান */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5 grid grid-cols-1 sm:grid-cols-3 gap-5">
        <Stat icon={BanknotesIcon} label="মোট দান" value={taka(o.donationTotal)} sub={`(${bn(o.donationCount)} টি)`} />
        <Stat icon={BanknotesIcon} label="মোট যাকাত" value={taka(o.zakatTotal)} sub={`(${bn(o.zakatCount)} টি)`} />
        <Stat icon={UsersIcon} label="নিবন্ধিত ব্যবহারকারী" value={`${bn(o.users)} জন`} />
      </div>

      {/* সাম্প্রতিক */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <ListCard title="অপেক্ষমাণ স্বেচ্ছাসেবক" href={`${base}/volunteers`} empty={o.recentVolunteers.length === 0}>
          {o.recentVolunteers.map((v) => (
            <Row key={String(v._id)} href={`${base}/volunteers`} title={v.name} meta={`আবেদন: ${date(v.volunteerAppliedAt)}`}
              badge={{ label: 'অপেক্ষমাণ', cls: 'bg-amber-50 text-amber-700' }} />
          ))}
        </ListCard>
        <ListCard title="রিভিউর অপেক্ষায় ব্লগ" href={`${base}/blogs`} empty={o.recentBlogs.length === 0}>
          {o.recentBlogs.map((b) => (
            <Row key={String(b._id)} href={`${base}/blogs`} title={b.title} meta={`${b.authorName} · ${date(b.submittedAt)}`} />
          ))}
        </ListCard>
        <ListCard title="সাম্প্রতিক নিকাহ আবেদন" href={`${base}/nikah-aid`} empty={o.recentNikah.length === 0}>
          {o.recentNikah.map((r) => (
            <Row key={String(r._id)} href={`${base}/nikah-aid`} title={r.candidateName} meta={date(r.createdAt)} badge={FORM_STATUS[r.status]} />
          ))}
        </ListCard>
        <ListCard title="সাম্প্রতিক জন্মনিবন্ধন আবেদন" href={`${base}/birth-CertificateReform`} empty={o.recentNaf.length === 0}>
          {o.recentNaf.map((r) => (
            <Row key={String(r._id)} href={`${base}/birth-CertificateReform`} title={r.newNameBn} meta={date(r.createdAt)} badge={FORM_STATUS[r.status]} />
          ))}
        </ListCard>
      </div>
    </div>
  );
}
