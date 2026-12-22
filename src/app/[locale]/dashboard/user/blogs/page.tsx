'use client';

import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/dashboard/DashboardShell';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { PlusIcon, PencilSquareIcon, TrashIcon, EyeIcon, NewspaperIcon, HandRaisedIcon } from '@heroicons/react/24/outline';
import { BLOG_STATUS_LABELS } from '@/lib/blog-shared';
import Pagination from '@/components/dashboard/Pagination';
import { useFeedback } from '@/components/ui/Feedback';
import BlogThumbnail from '@/components/blog/BlogThumbnail';
import { Badge, BLOG_STATUS_TONE, Card, EmptyState, Notice, SkeletonRows, bn, buttonClass, iconButtonClass } from '@/components/dashboard/ui';

interface MyPost {
  _id: string;
  title: string;
  slug: string;
  excerpt: string;
  thumbnail?: string;
  status: 'draft' | 'pending' | 'approved' | 'rejected';
  reviewNote: string;
  updatedAt: string;
}

export default function MyBlogsPage() {
  const locale = useLocale();
  const [posts, setPosts] = useState<MyPost[]>([]);
  const [canWrite, setCanWrite] = useState(false);
  const { toast, confirm } = useFeedback();
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/blog?page=${page}`);
        const data = await res.json();
        if (cancelled) return;
        const pages = data.totalPages || 1;
        // শেষ পেজের শেষ লেখা মুছলে আগের পেজে ফিরে যাই
        if (page > pages) {
          setPage(pages);
          return;
        }
        setPosts(data.posts || []);
        setCanWrite(Boolean(data.canWrite));
        setTotalPages(pages);
        setTotal(data.total || 0);
      } catch {
        /* empty */
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reload, page]);

  const remove = async (id: string) => {
    const ok = await confirm({ title: 'লেখাটি মুছে ফেলতে চান?', message: 'এটি আর ফেরত আনা যাবে না।', confirmLabel: 'মুছে ফেলুন', cancelLabel: 'ফিরে যান', tone: 'danger' });
    if (!ok) return;
    try {
      const res = await fetch(`/api/blog/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setReload((r) => r + 1);
        toast.success('লেখাটি মুছে ফেলা হয়েছে');
      } else toast.error('মুছতে সমস্যা হয়েছে');
    } catch {
      toast.error('সার্ভারে সংযোগ ত্রুটি');
    }
  };

  const fmtDate = (d: string) => new Date(d).toLocaleDateString('bn-BD', { year: 'numeric', month: 'short', day: 'numeric' });

  return (
    <div className="space-y-5">
      <PageHeader
        title="আমার ব্লগ"
        subtitle={`আপনার লেখা, খসড়া ও রিভিউর অবস্থা${total ? ` · মোট ${bn(total)}টি` : ''}`}
        actions={
          canWrite && (
            <Link href={`/${locale}/dashboard/user/blogs/editor`} className={buttonClass('primary')}>
              <PlusIcon className="h-4 w-4" aria-hidden="true" /> নতুন লেখা
            </Link>
          )
        }
      />

      <Card className="overflow-hidden">
        {loading ? (
          <SkeletonRows rows={4} />
        ) : !canWrite && posts.length === 0 ? (
          <EmptyState
            icon={HandRaisedIcon}
            title="শুধু অনুমোদিত স্বেচ্ছাসেবকরা ব্লগ লিখতে পারবেন"
            action={
              <Link href={`/${locale}/volunteer`} className={buttonClass('primary', 'sm')}>
                স্বেচ্ছাসেবক হিসেবে আবেদন করুন
              </Link>
            }
          />
        ) : posts.length === 0 ? (
          <EmptyState
            icon={NewspaperIcon}
            title="এখনো কোনো লেখা নেই"
            hint="আপনার অভিজ্ঞতা বা দিকনির্দেশনামূলক প্রথম লেখাটি শুরু করুন।"
            action={
              <Link href={`/${locale}/dashboard/user/blogs/editor`} className={buttonClass('primary', 'sm')}>
                <PlusIcon className="h-4 w-4" aria-hidden="true" /> নতুন লেখা
              </Link>
            }
          />
        ) : (
          <ul className="divide-y divide-slate-100">
            {posts.map((p) => (
              <li key={p._id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start">
                {/* কভার ছবি — না থাকলে একই মাপের placeholder, যাতে সারিগুলো সমান থাকে */}
                <BlogThumbnail src={p.thumbnail} alt="" sizes="160px" placeholder className="hidden w-36 shrink-0 rounded-lg sm:block" />
                <div className="min-w-0 flex-1">
                  <div className="mb-1.5 flex flex-wrap items-center gap-2">
                    <Badge tone={BLOG_STATUS_TONE[p.status]}>{BLOG_STATUS_LABELS[p.status]}</Badge>
                    <span className="text-[13px] text-slate-500">হালনাগাদ: {fmtDate(p.updatedAt)}</span>
                  </div>
                  <h2 className="truncate text-[15px] font-semibold text-slate-900">
                    {canWrite ? (
                      <Link href={`/${locale}/dashboard/user/blogs/editor?id=${p._id}`} className="hover:text-green-800">{p.title}</Link>
                    ) : (
                      p.title
                    )}
                  </h2>
                  <p className="mt-0.5 text-sm text-slate-500 line-clamp-2">{p.excerpt}</p>
                  {p.status === 'rejected' && p.reviewNote && (
                    <div className="mt-3">
                      <Notice tone="red"><span className="font-semibold">রিভিউ মন্তব্য:</span> {p.reviewNote}</Notice>
                    </div>
                  )}
                </div>
                <div className="flex shrink-0 gap-1">
                  {p.status === 'approved' && (
                    <Link href={`/${locale}/blog/${p.slug}`} target="_blank" title="সাইটে দেখুন" aria-label="সাইটে দেখুন" className={iconButtonClass}>
                      <EyeIcon className="h-4.5 w-4.5" />
                    </Link>
                  )}
                  {canWrite && (
                    <Link href={`/${locale}/dashboard/user/blogs/editor?id=${p._id}`} title="সম্পাদনা" aria-label="সম্পাদনা" className={iconButtonClass}>
                      <PencilSquareIcon className="h-4.5 w-4.5" />
                    </Link>
                  )}
                  <button type="button" onClick={() => remove(p._id)} title="মুছুন" aria-label="মুছুন" className={`${iconButtonClass} hover:!bg-red-50 hover:!text-red-600`}>
                    <TrashIcon className="h-4.5 w-4.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <Pagination page={page} totalPages={totalPages} onChange={(p) => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
          className="border-t border-slate-100 px-5 py-3" />
      </Card>
    </div>
  );
}
