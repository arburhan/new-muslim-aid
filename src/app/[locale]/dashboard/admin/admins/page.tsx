'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PageHeader } from '@/components/dashboard/DashboardShell';
import { useFeedback } from '@/components/ui/Feedback';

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

const LOG_TEXT: Record<LogRow['action'], { label: string; style: string }> = {
  link_opened: { label: 'লিঙ্ক চালু করেছেন', style: 'bg-blue-100 text-blue-700' },
  link_closed: { label: 'লিঙ্ক বন্ধ করেছেন', style: 'bg-gray-100 text-gray-700' },
  registered: { label: 'আবেদন করেছেন (লিঙ্ক অটো বন্ধ)', style: 'bg-amber-100 text-amber-700' },
  approved: { label: 'অ্যাডমিন হিসেবে যুক্ত করেছেন', style: 'bg-green-100 text-green-700' },
  rejected: { label: 'আবেদন বাতিল করেছেন', style: 'bg-red-100 text-red-700' },
  removed: { label: 'অ্যাডমিন থেকে অপসারণ করেছেন', style: 'bg-red-100 text-red-700' },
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
    return <div className="p-10 text-center text-red-600">অনুমতি নেই</div>;
  }

  return (
    <div className="space-y-6">
      <PageHeader title="অ্যাডমিন ব্যবস্থাপনা" subtitle="নতুন অ্যাডমিন রেজিস্ট্রেশন লিঙ্ক, অনুমোদন, অপসারণ ও লগ" />

      {/* রেজিস্ট্রেশন লিঙ্ক */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="font-bold text-gray-900">অ্যাডমিন রেজিস্ট্রেশন লিঙ্ক</p>
            <p className="text-sm text-gray-500">
              চালু করলে একটি গোপন লিঙ্ক তৈরি হবে। একজন আবেদন করলেই লিঙ্কটি নিজে থেকে বন্ধ হয়ে যাবে — পরের জনের জন্য আবার চালু করুন।
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className={`text-sm font-semibold ${link?.open ? 'text-green-700' : 'text-gray-500'}`}>
              {link === null ? '' : link.open ? 'চালু' : 'বন্ধ'}
            </span>
            <button
              onClick={toggleLink}
              disabled={link === null || busy}
              aria-pressed={Boolean(link?.open)}
              aria-label="অ্যাডমিন রেজিস্ট্রেশন লিঙ্ক চালু/বন্ধ"
              className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors disabled:opacity-50 ${link?.open ? 'bg-green-600' : 'bg-gray-300'}`}
            >
              <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${link?.open ? 'translate-x-6' : 'translate-x-1'}`} />
            </button>
          </div>
        </div>
        {link?.open && link.url && (
          <div className="bg-green-50 border border-green-200 rounded-xl p-3 space-y-2">
            <div className="flex flex-col sm:flex-row gap-2">
              <input readOnly value={link.url} onFocus={(e) => e.target.select()} className="flex-1 px-3 py-2 rounded-lg border border-green-200 bg-white text-sm text-gray-700 font-mono" />
              <button onClick={copyLink} className="px-4 py-2 rounded-lg bg-green-600 text-white text-sm font-bold hover:bg-green-700">
                {copied ? '✓ কপি হয়েছে' : 'কপি করুন'}
              </button>
            </div>
            <p className="text-xs text-green-800">
              {link.openedBy} চালু করেছেন · {fmt(link.openedAt)} · শুধু যাকে অ্যাডমিন বানাতে চান তাকেই পাঠান।
            </p>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="inline-flex flex-wrap gap-1 p-1 bg-white border border-gray-200 rounded-xl">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => { setTab(t.key); setLoading(true); }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors ${tab === t.key ? 'bg-green-600 text-white shadow-sm' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}`}
          >
            {t.label}
            {counts[t.key] ? (
              <span className={`text-[11px] px-1.5 rounded-full tabular-nums ${tab === t.key ? 'bg-white/20' : 'bg-gray-100 text-gray-600'}`}>
                {counts[t.key]}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className="text-left px-4 py-3">নাম</th>
              <th className="text-left px-4 py-3">ইমেইল</th>
              <th className="text-left px-4 py-3">মোবাইল</th>
              <th className="text-left px-4 py-3">পরিচিতি</th>
              <th className="text-left px-4 py-3">{tab === 'pending' ? 'আবেদন' : tab === 'admins' ? 'যুক্ত' : 'সিদ্ধান্ত'}</th>
              <th className="text-left px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">লোড হচ্ছে...</td></tr>
            ) : rows.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">কেউ নেই</td></tr>
            ) : (
              rows.map((r) => (
                <tr key={r._id} className="border-t border-gray-100 align-top">
                  <td className="px-4 py-3 font-semibold text-gray-900">
                    {r.name}
                    {r._id === meId && <span className="ml-2 text-[11px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">আপনি</span>}
                  </td>
                  <td className="px-4 py-3 text-gray-600 break-all">{r.email}</td>
                  <td className="px-4 py-3 text-gray-600">{r.adminApplication?.phone || '—'}</td>
                  <td className="px-4 py-3 text-gray-600 max-w-xs whitespace-pre-line break-words">{r.adminApplication?.note || '—'}</td>
                  <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                    {fmt(tab === 'pending' ? r.adminAppliedAt : tab === 'admins' ? r.adminReviewedAt ?? r.createdAt : r.adminReviewedAt)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2 justify-end">
                      {tab === 'pending' && (
                        <>
                          <button disabled={busy} onClick={() => act(r, 'approve')} className="px-3 py-1.5 rounded-lg bg-green-600 text-white font-bold hover:bg-green-700 disabled:opacity-50 whitespace-nowrap">✓ অনুমোদন</button>
                          <button disabled={busy} onClick={() => act(r, 'reject')} className="px-3 py-1.5 rounded-lg bg-red-50 text-red-700 border border-red-200 font-bold hover:bg-red-100 disabled:opacity-50 whitespace-nowrap">✕ বাতিল</button>
                        </>
                      )}
                      {tab === 'admins' && r._id !== meId && (
                        <button disabled={busy} onClick={() => act(r, 'remove')} className="px-3 py-1.5 rounded-lg bg-red-50 text-red-700 border border-red-200 font-bold hover:bg-red-100 disabled:opacity-50 whitespace-nowrap">অপসারণ</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* লগ */}
      <div className="bg-white rounded-2xl border border-gray-200">
        <div className="px-5 py-4 border-b border-gray-100">
          <p className="font-bold text-gray-900">কার্যক্রম লগ</p>
          <p className="text-sm text-gray-500">কে কাকে যুক্ত, বাতিল বা অপসারণ করেছেন এবং কে লিঙ্ক চালু/বন্ধ করেছেন — এই লগ মোছা যায় না।</p>
        </div>
        {logs.length === 0 ? (
          <p className="px-5 py-8 text-center text-gray-400 text-sm">এখনো কোনো লগ নেই</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {logs.map((l) => (
              <li key={l._id} className="px-5 py-3 text-sm flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-4">
                <span className="text-gray-400 whitespace-nowrap sm:w-44 shrink-0">{fmt(l.createdAt)}</span>
                <div className="flex-1 min-w-0">
                  <b className="text-gray-900">{l.actor?.name}</b>{' '}
                  <span className="text-gray-400 text-xs">({l.actor?.email})</span>{' '}
                  <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${LOG_TEXT[l.action].style}`}>{LOG_TEXT[l.action].label}</span>
                  {l.target && l.action !== 'registered' && (
                    <>
                      {' '}→ <b className="text-gray-900">{l.target.name}</b>{' '}
                      <span className="text-gray-400 text-xs">({l.target.email})</span>
                    </>
                  )}
                  {l.note && <p className="text-gray-500 text-xs mt-1">মন্তব্য: {l.note}</p>}
                </div>
              </li>
            ))}
          </ul>
        )}
        {logPages > 1 && (
          <div className="flex justify-center items-center gap-3 py-3 border-t border-gray-100">
            <button disabled={logPage <= 1} onClick={() => setLogPage(logPage - 1)} className="px-3 py-1.5 rounded-lg border bg-white disabled:opacity-40">←</button>
            <span className="text-sm text-gray-500">{logPage} / {logPages}</span>
            <button disabled={logPage >= logPages} onClick={() => setLogPage(logPage + 1)} className="px-3 py-1.5 rounded-lg border bg-white disabled:opacity-40">→</button>
          </div>
        )}
      </div>
    </div>
  );
}
