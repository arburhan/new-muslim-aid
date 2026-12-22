'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PageHeader } from '@/components/dashboard/DashboardShell';
import { useFeedback } from '@/components/ui/Feedback';
import { CheckIcon, ClipboardDocumentIcon, ClockIcon, LockClosedIcon, ShieldCheckIcon, UserMinusIcon, XMarkIcon } from '@heroicons/react/24/outline';
import Pagination from '@/components/dashboard/Pagination';
import { Avatar, Badge, Card, EmptyState, SectionCard, SkeletonRows, Tabs, buttonClass, cardClass, inputClass, tableClass, type Tone } from '@/components/dashboard/ui';

type Tab = 'pending' | 'admins' | 'rejected' | 'removed';

interface Row {
  _id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  adminStatus?: string;
  adminApplication?: { phone?: string; note?: string };
  adminAppliedAt?: string;
  adminReviewedAt?: string;
  createdAt?: string;
}

interface LinkState {
  open: boolean;
  url?: string;
  openedAt?: string;
  openedBy?: string;
}

interface LogRow {
  _id: string;
  action: 'link_opened' | 'link_closed' | 'registered' | 'approved' | 'rejected' | 'removed';
  actor: { name: string; email: string };
  target?: { name: string; email: string };
  note?: string;
  createdAt: string;
}

const TABS: { key: Tab; label: string }[] = [
  { key: 'pending', label: 'অপেক্ষমাণ আবেদন' },
  { key: 'admins', label: 'বর্তমান অ্যাডমিন' },
  { key: 'rejected', label: 'বাতিল' },
  { key: 'removed', label: 'অপসারিত' },
];

const LOG_TEXT: Record<LogRow['action'], { label: string; tone: Tone }> = {
  link_opened: { label: 'লিঙ্ক চালু করেছেন', tone: 'blue' },
  link_closed: { label: 'লিঙ্ক বন্ধ করেছেন', tone: 'slate' },
  registered: { label: 'আবেদন করেছেন (লিঙ্ক অটো বন্ধ)', tone: 'amber' },
  approved: { label: 'অ্যাডমিন হিসেবে যুক্ত করেছেন', tone: 'green' },
  rejected: { label: 'আবেদন বাতিল করেছেন', tone: 'red' },
  removed: { label: 'অ্যাডমিন থেকে অপসারণ করেছেন', tone: 'red' },
};

const fmt = (d?: string) =>
  d
    ? new Date(d).toLocaleString('bn-BD', { timeZone: 'Asia/Dhaka', year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
    : '—';

export default function AdminAdminsPage() {
  const router = useRouter();
  const { toast, confirm } = useFeedback();
  const [tab, setTab] = useState<Tab>('pending');
  const [rows, setRows] = useState<Row[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [meId, setMeId] = useState('');
  const [link, setLink] = useState<LinkState | null>(null);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [reload, setReload] = useState(0);

  const [logs, setLogs] = useState<LogRow[]>([]);
  const [logPage, setLogPage] = useState(1);
  const [logPages, setLogPages] = useState(1);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/admin/admins?tab=${tab}`);
        if (res.status === 403) {
          if (!cancelled) setForbidden(true);
          return;
        }
        const data = await res.json();
        if (cancelled) return;
        setRows(data.rows || []);
        setCounts(data.counts || {});
        setMeId(data.meId || '');
        setLink(data.link || { open: false });
      } catch {
        /* empty */
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [tab, reload]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetch(`/api/admin/admins/logs?page=${logPage}`);
      if (!res.ok) return;
      const data = await res.json();
      if (cancelled) return;
      setLogs(data.rows || []);
      setLogPages(data.totalPages || 1);
    })().catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [logPage, reload]);

  const refreshAll = () => {
    setLoading(true);
    setReload((x) => x + 1);
    router.refresh();
  };

  const toggleLink = async () => {
    if (!link) return;
    if (link.open) {
      const ok = await confirm({
        title: 'লিঙ্কটি বন্ধ করবেন?',
        message: 'বন্ধ করলে এই লিঙ্কে আর কেউ আবেদন করতে পারবেন না। পরে চালু করলে নতুন লিঙ্ক তৈরি হবে।',
        confirmLabel: 'বন্ধ করুন',
        tone: 'danger',
      });
      if (!ok) return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/admin/admins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: link.open ? 'close_link' : 'open_link' }),
      });
      const data = await res.json();
      if (!res.ok) toast.error(data.error || 'পরিবর্তন করা যায়নি');
      else {
        setLink(data.link);
        setCopied(false);
        setLogPage(1);
        setReload((x) => x + 1);
        toast.success(data.link?.open ? 'নতুন রেজিস্ট্রেশন লিঙ্ক তৈরি হয়েছে' : 'রেজিস্ট্রেশন লিঙ্ক বন্ধ করা হয়েছে');
      }
    } catch {
      toast.error('সার্ভারে সংযোগ ত্রুটি');
    } finally {
      setBusy(false);
    }
  };

  const copyLink = async () => {
    if (!link?.url) return;
    try {
      await navigator.clipboard.writeText(link.url);
      setCopied(true);
      toast.success('লিঙ্ক কপি হয়েছে');
    } catch {
      toast.info('স্বয়ংক্রিয় কপি হয়নি — লিঙ্কের ঘর থেকে সিলেক্ট করে কপি করুন');
    }
  };

  const act = async (row: Row, action: 'approve' | 'reject' | 'remove') => {
    const opts =
      action === 'approve'
        ? {
            title: 'অ্যাডমিন হিসেবে যুক্ত করবেন?',
            message: <><b>{row.name}</b> ({row.email}) অ্যাডমিন প্যানেলের সব কিছু করতে পারবেন।</>,
            confirmLabel: 'অনুমোদন দিন',
          }
        : action === 'reject'
          ? {
              title: 'আবেদন বাতিল করবেন?',
              message: <><b>{row.name}</b> এর অ্যাডমিন আবেদন বাতিল হবে।</>,
              confirmLabel: 'বাতিল করুন',
              tone: 'danger' as const,
            }
          : {
              title: 'অ্যাডমিন থেকে অপসারণ করবেন?',
              message: <><b>{row.name}</b> আর অ্যাডমিন প্যানেলে প্রবেশ করতে পারবেন না। সাধারণ অ্যাকাউন্ট থাকবে।</>,
              confirmLabel: 'অপসারণ করুন',
              tone: 'danger' as const,
            };
    const r = await confirm({
      ...opts,
      cancelLabel: 'ফিরে যান',
      input: action === 'approve' ? undefined : { label: 'কারণ (ঐচ্ছিক — লগে থাকবে)', multiline: true, maxLength: 500 },
    });
    if (!r) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/admins/${row._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, note: r.value }),
      });
      const data = await res.json();
      if (!res.ok) toast.error(data.error || 'পরিবর্তন করা যায়নি');
      else toast.success(data.message || 'সম্পন্ন হয়েছে');
      refreshAll();
    } catch {
      toast.error('সার্ভারে সংযোগ ত্রুটি');
    } finally {
      setBusy(false);
    }
  };

  if (forbidden) {
    return (
      <Card>
        <EmptyState icon={LockClosedIcon} title="অনুমতি নেই" hint="এই পেজটি শুধুমাত্র অ্যাডমিনদের জন্য।" />
      </Card>
    );
  }

  const dateLabel = tab === 'pending' ? 'আবেদন' : tab === 'admins' ? 'যুক্ত' : 'সিদ্ধান্ত';

  return (
    <div className="space-y-5">
      <PageHeader title="অ্যাডমিন ব্যবস্থাপনা" subtitle="নতুন অ্যাডমিন রেজিস্ট্রেশন লিঙ্ক, অনুমোদন, অপসারণ ও লগ" />

      {/* রেজিস্ট্রেশন লিঙ্ক */}
      <div className={`${cardClass} space-y-4 p-5`}>
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-[15px] font-semibold text-slate-900">
              অ্যাডমিন রেজিস্ট্রেশন লিঙ্ক
              {link !== null && <Badge tone={link.open ? 'green' : 'slate'}>{link.open ? 'চালু' : 'বন্ধ'}</Badge>}
            </p>
            <p className="mt-1 text-[13px] text-slate-500">
              চালু করলে একটি গোপন লিঙ্ক তৈরি হবে। একজন আবেদন করলেই লিঙ্কটি নিজে থেকে বন্ধ হয়ে যাবে — পরের জনের জন্য আবার চালু করুন।
            </p>
          </div>
          <button
            type="button"
            onClick={toggleLink}
            disabled={link === null || busy}
            role="switch"
            aria-checked={Boolean(link?.open)}
            aria-label="অ্যাডমিন রেজিস্ট্রেশন লিঙ্ক চালু/বন্ধ"
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600/30 disabled:opacity-50 ${link?.open ? 'bg-green-700' : 'bg-slate-300'}`}
          >
            <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${link?.open ? 'translate-x-[22px]' : 'translate-x-0.5'}`} />
          </button>
        </div>
        {link?.open && link.url && (
          <div className="space-y-2 rounded-lg border border-green-200 bg-green-50/60 p-3">
            <div className="flex flex-col gap-2 sm:flex-row">
              <input readOnly value={link.url} onFocus={(e) => e.target.select()} aria-label="রেজিস্ট্রেশন লিঙ্ক" className={`${inputClass} flex-1 font-mono !text-[13px]`} />
              <button type="button" onClick={copyLink} className={buttonClass('primary')}>
                {copied ? <CheckIcon className="h-4 w-4" aria-hidden="true" /> : <ClipboardDocumentIcon className="h-4 w-4" aria-hidden="true" />}
                {copied ? 'কপি হয়েছে' : 'কপি করুন'}
              </button>
            </div>
            <p className="text-xs text-green-900">
              {link.openedBy} চালু করেছেন · {fmt(link.openedAt)} · শুধু যাকে অ্যাডমিন বানাতে চান তাকেই পাঠান।
            </p>
          </div>
        )}
      </div>

      <Tabs
        tabs={TABS.map((t) => ({ ...t, count: counts[t.key] }))}
        value={tab}
        onChange={(k) => { setTab(k); setLoading(true); }}
      />

      <Card className="overflow-hidden">
        {loading ? (
          <SkeletonRows rows={4} />
        ) : rows.length === 0 ? (
          <EmptyState icon={ShieldCheckIcon} title="কেউ নেই" hint="এই তালিকায় এখন কেউ নেই।" />
        ) : (
          <div className={tableClass.wrap}>
            <table className={tableClass.table}>
              <thead className={tableClass.thead}>
                <tr>
                  <th scope="col" className={tableClass.th}>নাম</th>
                  <th scope="col" className={tableClass.th}>মোবাইল</th>
                  <th scope="col" className={tableClass.th}>পরিচিতি</th>
                  <th scope="col" className={tableClass.th}>{dateLabel}</th>
                  <th scope="col" className={tableClass.th}><span className="sr-only">পদক্ষেপ</span></th>
                </tr>
              </thead>
              <tbody className={tableClass.tbody}>
                {rows.map((r) => (
                  <tr key={r._id} className="align-top">
                    <td className={tableClass.td}>
                      <div className="flex items-center gap-3">
                        <Avatar name={r.name} />
                        <div className="min-w-0">
                          <p className="flex items-center gap-2 font-medium text-slate-900">
                            {r.name}
                            {r._id === meId && <Badge tone="slate" dot={false}>আপনি</Badge>}
                          </p>
                          <p className="text-[13px] text-slate-500">{r.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className={`${tableClass.td} whitespace-nowrap tabular-nums`}>{r.adminApplication?.phone || '—'}</td>
                    <td className={`${tableClass.td} max-w-xs whitespace-pre-line break-words`}>{r.adminApplication?.note || '—'}</td>
                    <td className={`${tableClass.td} whitespace-nowrap`}>
                      {fmt(tab === 'pending' ? r.adminAppliedAt : tab === 'admins' ? r.adminReviewedAt ?? r.createdAt : r.adminReviewedAt)}
                    </td>
                    <td className={tableClass.td}>
                      <div className="flex justify-end gap-2">
                        {tab === 'pending' && (
                          <>
                            <button type="button" disabled={busy} onClick={() => act(r, 'approve')} className={buttonClass('primary', 'sm')}>
                              <CheckIcon className="h-4 w-4" aria-hidden="true" /> অনুমোদন
                            </button>
                            <button type="button" disabled={busy} onClick={() => act(r, 'reject')} className={buttonClass('dangerSoft', 'sm')}>
                              <XMarkIcon className="h-4 w-4" aria-hidden="true" /> বাতিল
                            </button>
                          </>
                        )}
                        {tab === 'admins' && r._id !== meId && (
                          <button type="button" disabled={busy} onClick={() => act(r, 'remove')} className={buttonClass('dangerSoft', 'sm')}>
                            <UserMinusIcon className="h-4 w-4" aria-hidden="true" /> অপসারণ
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* লগ */}
      <SectionCard
        title="কার্যক্রম লগ"
        description="কে কাকে যুক্ত, বাতিল বা অপসারণ করেছেন এবং কে লিঙ্ক চালু/বন্ধ করেছেন — এই লগ মোছা যায় না।"
        icon={ClockIcon}
        padded={false}
      >
        {logs.length === 0 ? (
          <EmptyState icon={ClockIcon} title="এখনো কোনো লগ নেই" />
        ) : (
          <ul className="divide-y divide-slate-100">
            {logs.map((l) => (
              <li key={l._id} className="flex flex-col gap-1 px-5 py-3 text-sm sm:flex-row sm:items-start sm:gap-4">
                <span className="shrink-0 whitespace-nowrap text-[13px] text-slate-500 sm:w-44">{fmt(l.createdAt)}</span>
                <div className="min-w-0 flex-1 leading-relaxed">
                  <span className="font-medium text-slate-900">{l.actor?.name}</span>{' '}
                  <span className="text-xs text-slate-400">({l.actor?.email})</span>{' '}
                  <Badge tone={LOG_TEXT[l.action].tone} dot={false}>{LOG_TEXT[l.action].label}</Badge>
                  {l.target && l.action !== 'registered' && (
                    <>
                      {' '}→ <span className="font-medium text-slate-900">{l.target.name}</span>{' '}
                      <span className="text-xs text-slate-400">({l.target.email})</span>
                    </>
                  )}
                  {l.note && <p className="mt-1 text-xs text-slate-500">মন্তব্য: {l.note}</p>}
                </div>
              </li>
            ))}
          </ul>
        )}
        <Pagination page={logPage} totalPages={logPages} onChange={setLogPage} className="border-t border-slate-100 px-5 py-3" />
      </SectionCard>
    </div>
  );
}
