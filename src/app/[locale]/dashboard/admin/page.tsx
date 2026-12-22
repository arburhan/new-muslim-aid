import Link from 'next/link';
import {
  ArrowRightIcon,
  BanknotesIcon,
  CheckCircleIcon,
  DocumentTextIcon,
  HandRaisedIcon,
  HeartIcon,
  NewspaperIcon,
  ScaleIcon,
  UsersIcon,
} from '@heroicons/react/24/outline';
import { PageHeader } from '@/components/dashboard/DashboardShell';
import { Avatar, Badge, EmptyState, FORM_STATUS, SectionCard, StatCard, bn, cardClass, type Tone } from '@/components/dashboard/ui';
import { getAdminOverview } from '@/lib/admin-stats';

export const dynamic = 'force-dynamic';

const taka = (n: number) => `৳${bn(n)}`;
const date = (d?: Date) =>
  d ? new Date(d).toLocaleDateString('bn-BD', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

/** "সাম্প্রতিক" তালিকার কার্ড — শিরোনাম, "সব দেখুন" লিংক ও সারি */
function ListCard({ title, href, empty, emptyText, children }: {
  title: string; href: string; empty: boolean; emptyText: string; children: React.ReactNode;
}) {
  return (
    <SectionCard
      title={title}
      padded={false}
      action={
        <Link href={href} className="inline-flex items-center gap-1 text-[13px] font-medium text-green-700 hover:text-green-900">
          সব দেখুন
          <ArrowRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      }
    >
      {empty ? <EmptyState icon={CheckCircleIcon} title={emptyText} /> : <ul className="divide-y divide-slate-100">{children}</ul>}
    </SectionCard>
  );
}

function Row({ href, title, meta, badge }: { href: string; title: string; meta: string; badge?: { label: string; tone: Tone } }) {
  return (
    <li>
      <Link href={href} className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-slate-50">
        <Avatar name={title} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-slate-900">{title}</p>
          <p className="text-[13px] text-slate-500">{meta}</p>
        </div>
        {badge && <Badge tone={badge.tone}>{badge.label}</Badge>}
      </Link>
    </li>
  );
}

/** দান/ব্যবহারকারীর সারসংক্ষেপের একটি ঘর */
function Figure({ icon: Icon, label, value, sub }: { icon: typeof BanknotesIcon; label: string; value: string; sub?: string }) {
  return (
    <div className="flex items-center gap-3.5 px-5 py-4">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-[13px] text-slate-500">{label}</p>
        <p className="truncate text-lg font-semibold tabular-nums text-slate-900">
          {value} {sub && <span className="text-[13px] font-normal text-slate-500">{sub}</span>}
        </p>
      </div>
    </div>
  );
}

export default async function AdminOverviewPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const base = `/${locale}/dashboard/admin`;
  const o = await getAdminOverview();
  const pendingTotal = o.counts.nikahNew + o.counts.nafNew + o.counts.volunteersPending + o.counts.blogsPending + o.counts.adminsPending;
  const today = new Date().toLocaleDateString('bn-BD', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div className="space-y-6">
      <PageHeader
        title="ওভারভিউ"
        subtitle={today}
        actions={
          pendingTotal > 0 ? (
            <Badge tone="amber">{bn(pendingTotal)} টি কাজ আপনার অপেক্ষায়</Badge>
          ) : (
            <Badge tone="green">সব কাজ হালনাগাদ আছে</Badge>
          )
        }
      />

      {/* করণীয় — অপেক্ষমাণ কাজের সংখ্যা */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard href={`${base}/nikah-aid`} icon={HeartIcon} tone="red" attention={o.counts.nikahNew > 0}
          label="নতুন নিকাহ আবেদন" value={bn(o.counts.nikahNew)} hint={`মোট ${bn(o.nikahTotal)} টি আবেদন`} />
        <StatCard href={`${base}/birth-CertificateReform`} icon={DocumentTextIcon} tone="blue" attention={o.counts.nafNew > 0}
          label="নতুন জন্মনিবন্ধন আবেদন" value={bn(o.counts.nafNew)} hint={`মোট ${bn(o.nafTotal)} টি আবেদন`} />
        <StatCard href={`${base}/volunteers`} icon={HandRaisedIcon} tone="amber" attention={o.counts.volunteersPending > 0}
          label="অপেক্ষমাণ স্বেচ্ছাসেবক" value={bn(o.counts.volunteersPending)} hint={`অনুমোদিত ${bn(o.volunteersApproved)} জন`} />
        <StatCard href={`${base}/blogs`} icon={NewspaperIcon} tone="green" attention={o.counts.blogsPending > 0}
          label="রিভিউর অপেক্ষায় ব্লগ" value={bn(o.counts.blogsPending)} hint={`প্রকাশিত ${bn(o.blogsPublished)} টি`} />
      </div>

      {/* দান ও ব্যবহারকারী */}
      <div className={`${cardClass} grid grid-cols-1 divide-y divide-slate-100 sm:grid-cols-3 sm:divide-x sm:divide-y-0`}>
        <Figure icon={BanknotesIcon} label="মোট দান" value={taka(o.donationTotal)} sub={`${bn(o.donationCount)} টি লেনদেন`} />
        <Figure icon={ScaleIcon} label="মোট যাকাত" value={taka(o.zakatTotal)} sub={`${bn(o.zakatCount)} টি লেনদেন`} />
        <Figure icon={UsersIcon} label="নিবন্ধিত ব্যবহারকারী" value={`${bn(o.users)} জন`} />
      </div>

      {/* সাম্প্রতিক */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <ListCard title="অপেক্ষমাণ স্বেচ্ছাসেবক" href={`${base}/volunteers`} empty={o.recentVolunteers.length === 0} emptyText="কোনো আবেদন অপেক্ষায় নেই">
          {o.recentVolunteers.map((v) => (
            <Row key={String(v._id)} href={`${base}/volunteers`} title={v.name} meta={`আবেদন: ${date(v.volunteerAppliedAt)}`}
              badge={{ label: 'অপেক্ষমাণ', tone: 'amber' }} />
          ))}
        </ListCard>
        <ListCard title="রিভিউর অপেক্ষায় ব্লগ" href={`${base}/blogs`} empty={o.recentBlogs.length === 0} emptyText="কোনো লেখা রিভিউর অপেক্ষায় নেই">
          {o.recentBlogs.map((b) => (
            <Row key={String(b._id)} href={`${base}/blogs`} title={b.title} meta={`${b.authorName} · ${date(b.submittedAt)}`}
              badge={{ label: 'রিভিউ', tone: 'amber' }} />
          ))}
        </ListCard>
        <ListCard title="সাম্প্রতিক নিকাহ আবেদন" href={`${base}/nikah-aid`} empty={o.recentNikah.length === 0} emptyText="এখনো কোনো আবেদন নেই">
          {o.recentNikah.map((r) => (
            <Row key={String(r._id)} href={`${base}/nikah-aid`} title={r.candidateName} meta={date(r.createdAt)} badge={FORM_STATUS[r.status]} />
          ))}
        </ListCard>
        <ListCard title="সাম্প্রতিক জন্মনিবন্ধন আবেদন" href={`${base}/birth-CertificateReform`} empty={o.recentNaf.length === 0} emptyText="এখনো কোনো আবেদন নেই">
          {o.recentNaf.map((r) => (
            <Row key={String(r._id)} href={`${base}/birth-CertificateReform`} title={r.newNameBn} meta={date(r.createdAt)} badge={FORM_STATUS[r.status]} />
          ))}
        </ListCard>
      </div>
    </div>
  );
}
