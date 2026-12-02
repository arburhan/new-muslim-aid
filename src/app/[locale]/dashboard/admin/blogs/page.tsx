'use client';

import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/dashboard/DashboardShell';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { useFeedback } from '@/components/ui/Feedback';
import BlogContent from '@/components/blog/BlogContent';
import { BLOG_STATUS_LABELS } from '@/lib/blog-shared';

type BStatus = 'pending' | 'approved' | 'rejected';

interface Row {
  _id: string;
  title: string;
  slug: string;
  excerpt: string;
  authorName: string;
  status: BStatus;
  submittedAt?: string;
  publishedAt?: string;
}

interface FullPost extends Row {
  content: string;
  reviewNote: string;
}

const TABS: { key: BStatus | 'all'; label: string }[] = [
  { key: 'pending', label: 'রিভিউর অপেক্ষায়' },
  { key: 'approved', label: 'প্রকাশিত' },
  { key: 'rejected', label: 'ফেরত পাঠানো' },
  { key: 'all', label: 'সব' },
];

const STATUS_STYLES: Record<BStatus, string> = {
  pending: 'bg-amber-100 text-amber-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
};

const fmt = (d?: string) => (d ? new Date(d).toLocaleDateString('bn-BD', { year: 'numeric', month: 'short', day: 'numeric' }) : '—');

export default function AdminBlogsPage() {
  const locale = useLocale();
  const router = useRouter();
  const [tab, setTab] = useState<BStatus | 'all'>('pending');
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<Row[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/admin/blogs?status=${tab}&page=${page}`);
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

  if (forbidden) return <div className="p-10 text-center text-red-600">অনুমতি নেই</div>;

  return (
    <div>
      <div className="space-y-6">
        <PageHeader
          title="ব্লগ রিভিউ"
          subtitle="স্বেচ্ছাসেবকদের জমা দেওয়া লেখা পর্যালোচনা ও প্রকাশ"
          actions={
            <Link href={`/${locale}/blog`} target="_blank" className="text-sm text-green-700 font-semibold hover:underline">
              সাইটে ব্লগ দেখুন →
            </Link>
          }
        />

        <div className="inline-flex flex-wrap gap-1 p-1 bg-white border border-gray-200 rounded-xl">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => { setTab(t.key); setPage(1); setLoading(true); }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors ${tab === t.key ? 'bg-green-600 text-white shadow-sm' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}`}
            >
              {t.label}
              {t.key !== 'all' && counts[t.key] ? (
                <span className={`text-[11px] px-1.5 rounded-full tabular-nums ${tab === t.key ? 'bg-white/20' : 'bg-gray-100 text-gray-600'}`}>
                  {counts[t.key]}
                </span>
              ) : null}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {loading ? (
            <div className="bg-white rounded-2xl p-8 text-center text-gray-400">লোড হচ্ছে...</div>
          ) : rows.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center text-gray-400 border border-gray-100">কোনো লেখা নেই</div>
          ) : (
            rows.map((r) => (
              <button
                key={r._id}
                onClick={() => setSelected(r._id)}
                className="w-full text-left bg-white rounded-2xl p-5 shadow-sm border border-gray-100 hover:border-green-300 hover:shadow-md transition-all"
              >
                <div className="flex items-center gap-2 mb-1 flex-wrap text-xs">
                  <span className={`px-2 py-0.5 rounded-full font-semibold ${STATUS_STYLES[r.status]}`}>{BLOG_STATUS_LABELS[r.status]}</span>
                  <span className="text-gray-500">✍️ {r.authorName}</span>
                  <span className="text-gray-400">· জমা: {fmt(r.submittedAt)}</span>
                </div>
                <h2 className="font-bold text-gray-900">{r.title}</h2>
                <p className="text-sm text-gray-500 line-clamp-2">{r.excerpt}</p>
              </button>
            ))
          )}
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
        <ReviewModal
          id={selected}
          locale={locale}
          onClose={() => setSelected(null)}
          onChanged={() => { setSelected(null); setLoading(true); setReload((x) => x + 1); router.refresh(); }}
        />
      )}
    </div>
  );
}

function ReviewModal({ id, locale, onClose, onChanged }: { id: string; locale: string; onClose: () => void; onChanged: () => void }) {
  const [post, setPost] = useState<FullPost | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const { toast, confirm } = useFeedback();
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetch(`/api/admin/blogs/${id}`);
      const data = await res.json();
      if (cancelled) return;
      if (!res.ok) setError(data.error || 'লোড করা যায়নি');
      else {
        setPost(data.post);
        setNote(data.post.reviewNote || '');
      }
    })().catch(() => setError('লোড করা যায়নি'));
    return () => {
      cancelled = true;
    };
  }, [id]);

  const act = async (status: BStatus) => {
    setError('');
    if (status === 'rejected' && !note.trim()) {
      setError('ফেরত পাঠাতে হলে লেখককে মন্তব্য / সংশোধনের পরামর্শ লিখুন');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/blogs/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, reviewNote: note }),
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

  const remove = async () => {
    const ok = await confirm({ title: 'লেখাটি স্থায়ীভাবে মুছে ফেলবেন?', message: 'মুছে ফেললে আর ফেরত আনা যাবে না।', confirmLabel: 'মুছে ফেলুন', cancelLabel: 'ফিরে যান', tone: 'danger' });
    if (!ok) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/blogs/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('লেখাটি মুছে ফেলা হয়েছে');
        onChanged();
      } else setError('মুছতে সমস্যা হয়েছে');
    } catch {
      setError('সার্ভারে সংযোগ ত্রুটি');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl max-h-[92vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 bg-white border-b border-gray-100 px-6 py-4 flex items-center justify-between gap-3">
          <h2 className="font-black text-gray-900 truncate">{post?.title || 'লেখা'}</h2>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-gray-100 shrink-0"><XMarkIcon className="w-5 h-5" /></button>
        </div>
        <div className="p-6 space-y-5">
          {error && <div className="bg-red-50 text-red-700 rounded-xl p-3 text-sm">{error}</div>}
          {!post ? (
            !error && <p className="text-gray-400 text-center py-6">লোড হচ্ছে...</p>
          ) : (
            <>
              <p className="text-sm text-gray-500">
                ✍️ {post.authorName} · {BLOG_STATUS_LABELS[post.status]}
                {post.status === 'approved' && (
                  <> · <Link href={`/${locale}/blog/${post.slug}`} target="_blank" className="text-green-700 hover:underline">সাইটে দেখুন</Link></>
                )}
              </p>
              {post.excerpt && <p className="text-gray-600 italic">{post.excerpt}</p>}
              <div className="border border-gray-100 rounded-2xl p-5 bg-gray-50/50">
                <BlogContent content={post.content} />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-800 mb-2">
                  লেখকের জন্য মন্তব্য <span className="text-xs text-gray-400 font-normal">(ফেরত পাঠালে আবশ্যক — লেখককে ইমেইলে যাবে)</span>
                </label>
                <textarea rows={3} value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-green-500 focus:ring-2 focus:ring-green-200 outline-none" />
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-gray-100">
                {post.status !== 'approved' && (
                  <button disabled={busy} onClick={() => act('approved')} className="px-5 py-2.5 rounded-xl bg-green-600 text-white font-bold hover:bg-green-700 disabled:opacity-50">
                    ✓ অনুমোদন ও প্রকাশ
                  </button>
                )}
                {post.status !== 'rejected' && (
                  <button disabled={busy} onClick={() => act('rejected')} className="px-5 py-2.5 rounded-xl bg-red-50 text-red-700 border border-red-200 font-bold hover:bg-red-100 disabled:opacity-50">
                    ↩ সংশোধনের জন্য ফেরত
                  </button>
                )}
                {post.status === 'approved' && (
                  <button disabled={busy} onClick={() => act('pending')} className="px-5 py-2.5 rounded-xl border border-gray-200 text-gray-700 font-semibold hover:bg-gray-50 disabled:opacity-50">
                    প্রকাশ স্থগিত
                  </button>
                )}
                <button disabled={busy} onClick={remove} className="ml-auto px-4 py-2.5 rounded-xl text-red-500 text-sm hover:bg-red-50 disabled:opacity-50">
                  মুছে ফেলুন
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
