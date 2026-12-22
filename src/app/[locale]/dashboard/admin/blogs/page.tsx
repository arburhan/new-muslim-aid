'use client';

import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/dashboard/DashboardShell';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useLocale } from 'next-intl';
import { ArrowTopRightOnSquareIcon, CheckIcon, ArrowUturnLeftIcon, NewspaperIcon, PauseIcon, TrashIcon, LockClosedIcon } from '@heroicons/react/24/outline';
import { useFeedback } from '@/components/ui/Feedback';
import BlogContent from '@/components/blog/BlogContent';
import BlogThumbnail from '@/components/blog/BlogThumbnail';
import { BLOG_STATUS_LABELS } from '@/lib/blog-shared';
import Modal from '@/components/dashboard/Modal';
import Pagination from '@/components/dashboard/Pagination';
import { Avatar, Badge, BLOG_STATUS_TONE, Card, EmptyState, Notice, SkeletonRows, Tabs, buttonClass, inputClass } from '@/components/dashboard/ui';

type BStatus = 'pending' | 'approved' | 'rejected';

interface Row {
  _id: string;
  title: string;
  slug: string;
  excerpt: string;
  thumbnail?: string;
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
        <PageHeader
          title="ব্লগ রিভিউ"
          subtitle="স্বেচ্ছাসেবকদের জমা দেওয়া লেখা পর্যালোচনা ও প্রকাশ"
          actions={
            <Link href={`/${locale}/blog`} target="_blank" className={buttonClass('secondary')}>
              <ArrowTopRightOnSquareIcon className="h-4 w-4" aria-hidden="true" />
              সাইটে ব্লগ দেখুন
            </Link>
          }
        />

        <Tabs
          tabs={TABS.map((t) => ({ ...t, count: t.key === 'all' ? undefined : counts[t.key] }))}
          value={tab}
          onChange={(k) => { setTab(k); setPage(1); setLoading(true); }}
        />

        <Card className="overflow-hidden">
          {loading ? (
            <SkeletonRows rows={4} />
          ) : rows.length === 0 ? (
            <EmptyState icon={NewspaperIcon} title="কোনো লেখা নেই" hint="এই তালিকায় এখন কোনো লেখা নেই।" />
          ) : (
            <ul className="divide-y divide-slate-100">
              {rows.map((r) => (
                <li key={r._id}>
                  <button
                    type="button"
                    onClick={() => setSelected(r._id)}
                    className="flex w-full items-start gap-3.5 px-5 py-4 text-left transition-colors hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:outline-none"
                  >
                    <BlogThumbnail src={r.thumbnail} alt="" sizes="160px" placeholder className="hidden w-32 shrink-0 rounded-lg sm:block" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[15px] font-semibold text-slate-900">{r.title}</span>
                      <span className="mt-0.5 block text-sm text-slate-500 line-clamp-2">{r.excerpt}</span>
                      <span className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-slate-500">
                        <Avatar name={r.authorName} size="sm" />
                        <span className="font-medium text-slate-700">{r.authorName}</span>
                        <span aria-hidden="true">·</span>
                        <span>জমা: {fmt(r.submittedAt)}</span>
                        {!r.thumbnail && <span className="text-slate-400">· থাম্বনেইল নেই</span>}
                      </span>
                    </span>
                    <Badge tone={BLOG_STATUS_TONE[r.status]}>{BLOG_STATUS_LABELS[r.status]}</Badge>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <Pagination page={page} totalPages={totalPages} onChange={(p) => { setPage(p); setLoading(true); }} className="border-t border-slate-100 px-5 py-3" />
        </Card>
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
      else {
        toast.success(status === 'approved' ? 'লেখাটি প্রকাশিত হয়েছে' : status === 'rejected' ? 'লেখাটি সংশোধনের জন্য ফেরত পাঠানো হয়েছে' : 'প্রকাশ স্থগিত করা হয়েছে');
        onChanged();
      }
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
    <Modal
      size="lg"
      title={post?.title || 'লেখা'}
      subtitle={
        post && (
          <span className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-slate-700">{post.authorName}</span>
            <Badge tone={BLOG_STATUS_TONE[post.status]}>{BLOG_STATUS_LABELS[post.status]}</Badge>
            {post.status === 'approved' && (
              <Link href={`/${locale}/blog/${post.slug}`} target="_blank" className="inline-flex items-center gap-1 font-medium text-green-700 hover:text-green-900">
                সাইটে দেখুন <ArrowTopRightOnSquareIcon className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
          </span>
        )
      }
      onClose={onClose}
      footer={
        post && (
          <>
            {post.status !== 'approved' && (
              <button type="button" disabled={busy} onClick={() => act('approved')} className={buttonClass('primary')}>
                <CheckIcon className="h-4 w-4" aria-hidden="true" /> অনুমোদন ও প্রকাশ
              </button>
            )}
            {post.status !== 'rejected' && (
              <button type="button" disabled={busy} onClick={() => act('rejected')} className={buttonClass('dangerSoft')}>
                <ArrowUturnLeftIcon className="h-4 w-4" aria-hidden="true" /> সংশোধনের জন্য ফেরত
              </button>
            )}
            {post.status === 'approved' && (
              <button type="button" disabled={busy} onClick={() => act('pending')} className={buttonClass('secondary')}>
                <PauseIcon className="h-4 w-4" aria-hidden="true" /> প্রকাশ স্থগিত
              </button>
            )}
            <button type="button" disabled={busy} onClick={remove} className={`${buttonClass('ghost')} ml-auto !text-red-600 hover:!bg-red-50`}>
              <TrashIcon className="h-4 w-4" aria-hidden="true" /> মুছে ফেলুন
            </button>
          </>
        )
      }
    >
      <div className="space-y-5">
        {error && <Notice tone="red">{error}</Notice>}
        {!post ? (
          !error && <SkeletonRows rows={4} />
        ) : (
          <>
            {post.excerpt && (
              <div>
                <p className="mb-1 text-[13px] font-medium text-slate-500">সারসংক্ষেপ</p>
                <p className="text-sm text-slate-700">{post.excerpt}</p>
              </div>
            )}
            {/* সাইটে যেমন দেখাবে: উপরে কভার ছবি (থাকলে), নিচে লেখা */}
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
              <BlogThumbnail src={post.thumbnail} alt={post.title} sizes="(max-width: 768px) 100vw, 720px" />
              <div className="p-5">
                <BlogContent content={post.content} />
              </div>
            </div>
            <div>
              <label htmlFor="review-note" className="mb-1.5 block text-sm font-medium text-slate-800">
                লেখকের জন্য মন্তব্য{' '}
                <span className="text-[13px] font-normal text-slate-500">(ফেরত পাঠালে আবশ্যক — লেখককে ইমেইলে যাবে)</span>
              </label>
              <textarea id="review-note" rows={3} value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} className={inputClass} />
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
