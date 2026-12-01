'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { ArrowLeftIcon, XMarkIcon } from '@heroicons/react/24/outline';

type VStatus = 'pending' | 'approved' | 'rejected';

interface Row {
  _id: string;
  name: string;
  email: string;
  volunteerStatus: VStatus;
  volunteerAppliedAt?: string;
  volunteerProfile?: { phone?: string; district?: string };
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

const STATUS_STYLES: Record<VStatus, string> = {
  pending: 'bg-amber-100 text-amber-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
};
const STATUS_LABELS: Record<VStatus, string> = { pending: 'অপেক্ষমাণ', approved: 'অনুমোদিত', rejected: 'বাতিল' };

const fmt = (d?: string) => (d ? new Date(d).toLocaleDateString('bn-BD', { year: 'numeric', month: 'short', day: 'numeric' }) : '—');

export default function AdminVolunteersPage() {
  const locale = useLocale();
  const [tab, setTab] = useState<VStatus | 'all'>('pending');
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<Row[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [regOpen, setRegOpen] = useState<boolean | null>(null);
  const [toggling, setToggling] = useState(false);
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
      if (res.ok) setRegOpen(!regOpen);
      else alert('পরিবর্তন করা যায়নি');
    } catch {
      alert('সার্ভারে সংযোগ ত্রুটি');
    } finally {
      setToggling(false);
    }
  };

  if (forbidden) {
    return <div className="p-10 text-center text-red-600">অনুমতি নেই</div>;
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-green-50 via-white to-emerald-50">
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        <Link href={`/${locale}/dashboard/admin`} className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-green-700">
          <ArrowLeftIcon className="w-4 h-4" /> অ্যাডমিন ড্যাশবোর্ড
        </Link>
        <h1 className="text-2xl font-black text-gray-900">স্বেচ্ছাসেবক</h1>

        {/* রেজিস্ট্রেশন লিঙ্ক চালু/বন্ধ */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex items-center justify-between gap-4">
          <div>
            <p className="font-bold text-gray-900">রেজিস্ট্রেশন লিঙ্ক</p>
            <p className="text-sm text-gray-500">
              বন্ধ থাকলে <Link href={`/${locale}/volunteer`} target="_blank" className="text-green-700 hover:underline">/volunteer</Link> পেজে
              &quot;রেজিস্ট্রেশন বন্ধ&quot; দেখাবে এবং নতুন আবেদন নেওয়া হবে না।
            </p>
          </div>
          <button
            onClick={toggleRegistration}
            disabled={regOpen === null || toggling}
            aria-pressed={Boolean(regOpen)}
            className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full transition-colors disabled:opacity-50 ${regOpen ? 'bg-green-600' : 'bg-gray-300'}`}
          >
            <span className={`inline-block h-6 w-6 rounded-full bg-white shadow transition-transform ${regOpen ? 'translate-x-7' : 'translate-x-1'}`} />
          </button>
        </div>
        <p className="text-sm -mt-4 font-semibold text-right">
          {regOpen === null ? '' : regOpen ? <span className="text-green-700">চালু আছে</span> : <span className="text-gray-500">বন্ধ আছে</span>}
        </p>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => { setTab(t.key); setPage(1); setLoading(true); }}
              className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-all ${tab === t.key ? 'bg-green-600 text-white border-green-600' : 'bg-white text-gray-700 border-gray-200 hover:border-green-300'}`}
            >
              {t.label}
              {t.key !== 'all' && counts[t.key] ? ` (${counts[t.key]})` : ''}
            </button>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="text-left px-4 py-3">নাম</th>
                <th className="text-left px-4 py-3">ইমেইল</th>
                <th className="text-left px-4 py-3">মোবাইল</th>
                <th className="text-left px-4 py-3">জেলা</th>
                <th className="text-left px-4 py-3">আবেদন</th>
                <th className="text-left px-4 py-3">অবস্থা</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">লোড হচ্ছে...</td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">কোনো আবেদন নেই</td></tr>
              ) : (
                rows.map((r) => (
                  <tr key={r._id} onClick={() => setSelected(r._id)} className="border-t border-gray-100 hover:bg-green-50 cursor-pointer">
                    <td className="px-4 py-3 font-semibold text-gray-900">{r.name}</td>
                    <td className="px-4 py-3 text-gray-600">{r.email}</td>
                    <td className="px-4 py-3 text-gray-600">{r.volunteerProfile?.phone || '—'}</td>
                    <td className="px-4 py-3 text-gray-600">{r.volunteerProfile?.district || '—'}</td>
                    <td className="px-4 py-3 text-gray-500">{fmt(r.volunteerAppliedAt)}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${STATUS_STYLES[r.volunteerStatus]}`}>
                        {STATUS_LABELS[r.volunteerStatus]}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex justify-center items-center gap-3">
            <button disabled={page <= 1} onClick={() => { setPage(page - 1); setLoading(true); }} className="px-3 py-1.5 rounded-lg border bg-white disabled:opacity-40">←</button>
            <span className="text-sm text-gray-500">{page} / {totalPages}</span>
            <button disabled={page >= totalPages} onClick={() => { setPage(page + 1); setLoading(true); }} className="px-3 py-1.5 rounded-lg border bg-white disabled:opacity-40">→</button>
          </div>
        )}
      </div>

      {selected && (
        <VolunteerModal
          id={selected}
          onClose={() => setSelected(null)}
          onChanged={() => { setSelected(null); setLoading(true); setReload((x) => x + 1); }}
        />
      )}
    </div>
  );
}

function VolunteerModal({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: () => void }) {
  const [doc, setDoc] = useState<(Row & { volunteerProfile?: Record<string, unknown>; createdAt?: string }) | null>(null);
  const [fields, setFields] = useState<FieldDef[]>([]);
  const [busy, setBusy] = useState(false);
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
      else onChanged();
    } catch {
      setError('সার্ভারে সংযোগ ত্রুটি');
    } finally {
      setBusy(false);
    }
  };

  const show = (v: unknown) => (Array.isArray(v) ? v.join(', ') : v == null || v === '' ? '—' : String(v));

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between">
          <h2 className="font-black text-gray-900">{doc?.name || 'আবেদন'}</h2>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-gray-100"><XMarkIcon className="w-5 h-5" /></button>
        </div>
        <div className="p-6 space-y-3">
          {error && <div className="bg-red-50 text-red-700 rounded-xl p-3 text-sm">{error}</div>}
          {!doc ? (
            !error && <p className="text-gray-400 text-center py-6">লোড হচ্ছে...</p>
          ) : (
            <>
              <dl className="grid grid-cols-1 sm:grid-cols-3 gap-x-4 gap-y-3 text-sm">
                <dt className="text-gray-500">ইমেইল</dt>
                <dd className="sm:col-span-2 text-gray-900 break-all">{doc.email}</dd>
                {fields.map((f) => (
                  <div key={f.name} className="contents">
                    <dt className="text-gray-500">{f.label}</dt>
                    <dd className="sm:col-span-2 text-gray-900 whitespace-pre-line break-words">{show(doc.volunteerProfile?.[f.name])}</dd>
                  </div>
                ))}
              </dl>
              <div className="flex flex-wrap gap-2 pt-4 border-t border-gray-100">
                {doc.volunteerStatus !== 'approved' && (
                  <button disabled={busy} onClick={() => setStatus('approved')} className="px-5 py-2.5 rounded-xl bg-green-600 text-white font-bold hover:bg-green-700 disabled:opacity-50">
                    ✓ অনুমোদন
                  </button>
                )}
                {doc.volunteerStatus !== 'rejected' && (
                  <button disabled={busy} onClick={() => { if (confirm('আবেদনটি বাতিল করবেন?')) setStatus('rejected'); }} className="px-5 py-2.5 rounded-xl bg-red-50 text-red-700 border border-red-200 font-bold hover:bg-red-100 disabled:opacity-50">
                    ✕ বাতিল
                  </button>
                )}
                {doc.volunteerStatus !== 'pending' && (
                  <button disabled={busy} onClick={() => setStatus('pending')} className="px-5 py-2.5 rounded-xl border border-gray-200 text-gray-700 font-semibold hover:bg-gray-50 disabled:opacity-50">
                    অপেক্ষমাণে ফেরত
                  </button>
                )}
              </div>
              <p className="text-xs text-gray-400">অনুমোদন / বাতিল করলে আবেদনকারীকে ইমেইলে জানানো হবে।</p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
