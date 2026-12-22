'use client';

import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/dashboard/DashboardShell';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';
import { ArrowUturnLeftIcon, CheckIcon, HandRaisedIcon, LockClosedIcon, XMarkIcon } from '@heroicons/react/24/outline';
import Modal from '@/components/dashboard/Modal';
import Pagination from '@/components/dashboard/Pagination';
import { Avatar, Badge, Card, DetailList, EmptyState, Notice, REVIEW_STATUS, SkeletonRows, Tabs, buttonClass, cardClass, tableClass } from '@/components/dashboard/ui';
import { useFeedback } from '@/components/ui/Feedback';

type VStatus = 'pending' | 'approved' | 'rejected';

interface Row {
  _id: string;
  name: string;
  email: string;
  volunteerStatus: VStatus;
  volunteerAppliedAt?: string;
  volunteerProfile?: { phone?: string; district?: string };
  emailUnverified?: boolean;
}

interface FieldDef {
  name: string;
  label: string;
  type: string;
}

const TABS: { key: VStatus | 'all'; label: string }[] = [
  { key: 'pending', label: 'অপেক্ষমাণ' },
  { key: 'approved', label: 'অনুমোদিত' },
  { key: 'rejected', label: 'বাতিল' },
  { key: 'all', label: 'সব' },
];

const fmt = (d?: string) => (d ? new Date(d).toLocaleDateString('bn-BD', { year: 'numeric', month: 'short', day: 'numeric' }) : '—');

export default function AdminVolunteersPage() {
  const locale = useLocale();
  const router = useRouter();
  const [tab, setTab] = useState<VStatus | 'all'>('pending');
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<Row[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [regOpen, setRegOpen] = useState<boolean | null>(null);
  const [toggling, setToggling] = useState(false);
  const { toast } = useFeedback();
  const [selected, setSelected] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  // রেজিস্ট্রেশন চালু/বন্ধ অবস্থা
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetch('/api/admin/settings');
      if (!res.ok) return;
      const data = await res.json();
      if (!cancelled) setRegOpen(Boolean(data.settings?.volunteerRegistrationOpen));
    })().catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/admin/volunteers?status=${tab}&page=${page}`);
        if (res.status === 403) {
          if (!cancelled) setForbidden(true);
          return;
        }
        const data = await res.json();
        if (cancelled) return;
        setRows(data.rows || []);
        setCounts(data.counts || {});
        setTotalPages(data.totalPages || 1);
      } catch {
        /* empty */
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [tab, page, reload]);

  const toggleRegistration = async () => {
    if (regOpen === null) return;
    setToggling(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: 'volunteerRegistrationOpen', value: !regOpen }),
      });
      if (res.ok) {
        setRegOpen(!regOpen);
        toast.success(regOpen ? 'স্বেচ্ছাসেবক রেজিস্ট্রেশন বন্ধ করা হয়েছে' : 'স্বেচ্ছাসেবক রেজিস্ট্রেশন চালু করা হয়েছে');
      } else toast.error('পরিবর্তন করা যায়নি');
    } catch {
      toast.error('সার্ভারে সংযোগ ত্রুটি');
    } finally {
      setToggling(false);
    }
  };

  if (forbidden) {
    return (
      <Card>
        <EmptyState icon={LockClosedIcon} title="অনুমতি নেই" hint="এই পেজটি শুধুমাত্র অ্যাডমিনদের জন্য।" />
      </Card>
    );
  }

  return (
    <div>
      <div className="space-y-5">
        <PageHeader title="স্বেচ্ছাসেবক" subtitle="আবেদন পর্যালোচনা, অনুমোদন ও রেজিস্ট্রেশন নিয়ন্ত্রণ" />

        {/* রেজিস্ট্রেশন লিঙ্ক চালু/বন্ধ */}
        <div className={`${cardClass} flex items-center justify-between gap-4 p-5`}>
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-[15px] font-semibold text-slate-900">
              নতুন আবেদন গ্রহণ
              {regOpen !== null && <Badge tone={regOpen ? 'green' : 'slate'}>{regOpen ? 'চালু' : 'বন্ধ'}</Badge>}
            </p>
            <p className="mt-1 text-[13px] text-slate-500">
              বন্ধ থাকলে <Link href={`/${locale}/volunteer`} target="_blank" className="font-medium text-green-700 hover:underline">স্বেচ্ছাসেবক পেজে</Link>{' '}
              &quot;রেজিস্ট্রেশন বন্ধ&quot; দেখাবে এবং নতুন আবেদন নেওয়া হবে না।
            </p>
          </div>
          <button
            type="button"
            onClick={toggleRegistration}
            disabled={regOpen === null || toggling}
            role="switch"
            aria-checked={Boolean(regOpen)}
            aria-label="নতুন আবেদন গ্রহণ চালু/বন্ধ"
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600/30 disabled:opacity-50 ${regOpen ? 'bg-green-700' : 'bg-slate-300'}`}
          >
            <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transition-transform ${regOpen ? 'translate-x-[22px]' : 'translate-x-0.5'}`} />
          </button>
        </div>

        <Tabs
          tabs={TABS.map((t) => ({ ...t, count: t.key === 'all' ? undefined : counts[t.key] }))}
          value={tab}
          onChange={(k) => { setTab(k); setPage(1); setLoading(true); }}
        />

        <Card className="overflow-hidden">
          {loading ? (
            <SkeletonRows rows={5} />
          ) : rows.length === 0 ? (
            <EmptyState icon={HandRaisedIcon} title="কোনো আবেদন নেই" hint="এই তালিকায় এখন কোনো আবেদন নেই।" />
          ) : (
            <div className={tableClass.wrap}>
              <table className={tableClass.table}>
                <thead className={tableClass.thead}>
                  <tr>
                    <th scope="col" className={tableClass.th}>আবেদনকারী</th>
                    <th scope="col" className={tableClass.th}>মোবাইল</th>
                    <th scope="col" className={tableClass.th}>জেলা</th>
                    <th scope="col" className={tableClass.th}>আবেদন</th>
                    <th scope="col" className={tableClass.th}>অবস্থা</th>
                  </tr>
                </thead>
                <tbody className={tableClass.tbody}>
                  {rows.map((r) => (
                    <tr key={r._id} onClick={() => setSelected(r._id)} className={`${tableClass.tr} cursor-pointer`}>
                      <td className={tableClass.td}>
                        <button type="button" onClick={(e) => { e.stopPropagation(); setSelected(r._id); }} className="flex items-center gap-3 text-left">
                          <Avatar name={r.name} />
                          <span className="min-w-0">
                            <span className="block font-medium text-slate-900">{r.name}</span>
                            <span className="flex flex-wrap items-center gap-2 text-[13px] text-slate-500">
                              {r.email}
                              {r.emailUnverified && <Badge tone="amber" dot={false}>ইমেইল যাচাই হয়নি</Badge>}
                            </span>
                          </span>
                        </button>
                      </td>
                      <td className={`${tableClass.td} whitespace-nowrap tabular-nums`}>{r.volunteerProfile?.phone || '—'}</td>
                      <td className={tableClass.td}>{r.volunteerProfile?.district || '—'}</td>
                      <td className={`${tableClass.td} whitespace-nowrap`}>{fmt(r.volunteerAppliedAt)}</td>
                      <td className={tableClass.td}>
                        <Badge tone={REVIEW_STATUS[r.volunteerStatus].tone}>{REVIEW_STATUS[r.volunteerStatus].label}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Pagination page={page} totalPages={totalPages} onChange={(p) => { setPage(p); setLoading(true); }} className="border-t border-slate-100 px-5 py-3" />
        </Card>
      </div>

      {selected && (
        <VolunteerModal
          id={selected}
          onClose={() => setSelected(null)}
          onChanged={() => { setSelected(null); setLoading(true); setReload((x) => x + 1); router.refresh(); }}
        />
      )}
    </div>
  );
}

function VolunteerModal({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: () => void }) {
  const [doc, setDoc] = useState<(Row & { volunteerProfile?: Record<string, unknown>; createdAt?: string }) | null>(null);
  const [fields, setFields] = useState<FieldDef[]>([]);
  const [busy, setBusy] = useState(false);
  const { toast, confirm } = useFeedback();
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetch(`/api/admin/volunteers/${id}`);
      const data = await res.json();
      if (cancelled) return;
      if (!res.ok) setError(data.error || 'লোড করা যায়নি');
      else {
        setDoc(data.doc);
        setFields(data.fields || []);
      }
    })().catch(() => setError('লোড করা যায়নি'));
    return () => {
      cancelled = true;
    };
  }, [id]);

  const setStatus = async (status: VStatus) => {
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/admin/volunteers/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error || 'পরিবর্তন করা যায়নি');
      else {
        toast.success(status === 'approved' ? 'আবেদন অনুমোদিত হয়েছে' : status === 'rejected' ? 'আবেদন বাতিল করা হয়েছে' : 'অপেক্ষমাণে ফেরত পাঠানো হয়েছে');
        onChanged();
      }
    } catch {
      setError('সার্ভারে সংযোগ ত্রুটি');
    } finally {
      setBusy(false);
    }
  };

  const show = (v: unknown) => (Array.isArray(v) ? v.join(', ') : v == null || v === '' ? '—' : String(v));

  return (
    <Modal
      title={doc?.name || 'আবেদন'}
      subtitle={
        doc && (
          <span className="flex flex-wrap items-center gap-2">
            <span className="break-all">{doc.email}</span>
            <Badge tone={REVIEW_STATUS[doc.volunteerStatus].tone}>{REVIEW_STATUS[doc.volunteerStatus].label}</Badge>
          </span>
        )
      }
      onClose={onClose}
      footer={
        doc && (
          <>
            {doc.volunteerStatus !== 'approved' && (
              <button type="button" disabled={busy} onClick={() => setStatus('approved')} className={buttonClass('primary')}>
                <CheckIcon className="h-4 w-4" aria-hidden="true" /> অনুমোদন
              </button>
            )}
            {doc.volunteerStatus !== 'rejected' && (
              <button
                type="button"
                disabled={busy}
                onClick={async () => { if (await confirm({ title: 'আবেদনটি বাতিল করবেন?', message: 'আবেদনকারীকে ইমেইলে জানানো হবে।', confirmLabel: 'বাতিল করুন', cancelLabel: 'ফিরে যান', tone: 'danger' })) setStatus('rejected'); }}
                className={buttonClass('dangerSoft')}
              >
                <XMarkIcon className="h-4 w-4" aria-hidden="true" /> বাতিল
              </button>
            )}
            {doc.volunteerStatus !== 'pending' && (
              <button type="button" disabled={busy} onClick={() => setStatus('pending')} className={buttonClass('secondary')}>
                <ArrowUturnLeftIcon className="h-4 w-4" aria-hidden="true" /> অপেক্ষমাণে ফেরত
              </button>
            )}
            <span className="ml-auto text-xs text-slate-500">অনুমোদন / বাতিল করলে আবেদনকারীকে ইমেইলে জানানো হবে।</span>
          </>
        )
      }
    >
      <div className="space-y-4">
        {error && <Notice tone="red">{error}</Notice>}
        {!doc ? (
          !error && <SkeletonRows rows={5} />
        ) : (
          <DetailList items={fields.map((f) => ({ label: f.label, value: show(doc.volunteerProfile?.[f.name]) }))} />
        )}
      </div>
    </Modal>
  );
}
