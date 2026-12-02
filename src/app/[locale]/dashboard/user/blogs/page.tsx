'use client';

import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/dashboard/DashboardShell';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { PlusIcon, PencilSquareIcon, TrashIcon, EyeIcon } from '@heroicons/react/24/outline';
import { BLOG_STATUS_LABELS } from '@/lib/blog-shared';
import Pagination from '@/components/dashboard/Pagination';
import { useFeedback } from '@/components/ui/Feedback';

interface MyPost {
  _id: string;
  title: string;
  slug: string;
  excerpt: string;
  status: 'draft' | 'pending' | 'approved' | 'rejected';
  reviewNote: string;
  updatedAt: string;
}

const STATUS_STYLES: Record<string, string> = {
  draft: 'bg-gray-100 text-gray-600',
  pending: 'bg-amber-100 text-amber-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
};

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

  return (
    <div>
      <div className="space-y-6">
        <PageHeader
          title="আমার ব্লগ"
          subtitle={`আপনার লেখা, খসড়া ও রিভিউর অবস্থা${total ? ` — মোট ${total.toLocaleString('bn-BD')}টি` : ''}`}
          actions={
            canWrite && (
              <Link
                href={`/${locale}/dashboard/user/blogs/editor`}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-green-600 text-white text-sm font-semibold hover:bg-green-700"
              >
                <PlusIcon className="w-4 h-4" /> নতুন লেখা
              </Link>
            )
          }
        />

        {loading ? (
          <div className="bg-white rounded-2xl p-8 text-center text-gray-400 animate-pulse">লোড হচ্ছে...</div>
        ) : !canWrite && posts.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center text-gray-600 border border-gray-100">
            শুধু অনুমোদিত স্বেচ্ছাসেবকরা ব্লগ লিখতে পারবেন।{' '}
            <Link href={`/${locale}/volunteer`} className="text-green-700 font-semibold hover:underline">
              স্বেচ্ছাসেবক হিসেবে আবেদন করুন
            </Link>
          </div>
        ) : posts.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center text-gray-500 border border-gray-100">
            এখনো কোনো লেখা নেই। &quot;নতুন লেখা&quot; বাটনে ক্লিক করে শুরু করুন।
          </div>
        ) : (
          <div className="space-y-3">
            {posts.map((p) => (
              <div key={p._id} className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
                <div className="flex flex-col sm:flex-row sm:items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${STATUS_STYLES[p.status]}`}>
                        {BLOG_STATUS_LABELS[p.status]}
                      </span>
                      <span className="text-xs text-gray-400">
                        {new Date(p.updatedAt).toLocaleDateString('bn-BD')}
                      </span>
                    </div>
                    <h2 className="font-bold text-gray-900 truncate">{p.title}</h2>
                    <p className="text-sm text-gray-500 line-clamp-2">{p.excerpt}</p>
                    {p.status === 'rejected' && p.reviewNote && (
                      <p className="mt-2 text-sm bg-red-50 text-red-700 rounded-xl px-3 py-2">
                        <b>রিভিউ মন্তব্য:</b> {p.reviewNote}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-2 shrink-0">
                    {p.status === 'approved' && (
                      <Link href={`/${locale}/blog/${p.slug}`} target="_blank" title="দেখুন"
                        className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50">
                        <EyeIcon className="w-4 h-4 text-gray-600" />
                      </Link>
                    )}
                    {canWrite && (
                      <Link href={`/${locale}/dashboard/user/blogs/editor?id=${p._id}`} title="সম্পাদনা"
                        className="p-2 rounded-lg border border-gray-200 hover:bg-green-50">
                        <PencilSquareIcon className="w-4 h-4 text-green-700" />
                      </Link>
                    )}
                    <button onClick={() => remove(p._id)} title="মুছুন"
                      className="p-2 rounded-lg border border-gray-200 hover:bg-red-50">
                      <TrashIcon className="w-4 h-4 text-red-500" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            <Pagination page={page} totalPages={totalPages} onChange={(p) => { setPage(p); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
              className="pt-2" />
          </div>
        )}
      </div>
    </div>
  );
}
