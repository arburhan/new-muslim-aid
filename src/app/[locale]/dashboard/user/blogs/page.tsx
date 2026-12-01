'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useLocale } from 'next-intl';
import { PlusIcon, PencilSquareIcon, TrashIcon, EyeIcon, ArrowLeftIcon } from '@heroicons/react/24/outline';
import { BLOG_STATUS_LABELS } from '@/lib/blog-shared';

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
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/blog');
        const data = await res.json();
        if (cancelled) return;
        setPosts(data.posts || []);
        setCanWrite(Boolean(data.canWrite));
      } catch {
        /* empty */
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reload]);

  const remove = async (id: string) => {
    if (!confirm('লেখাটি মুছে ফেলতে চান? এটি আর ফেরত আনা যাবে না।')) return;
    const res = await fetch(`/api/blog/${id}`, { method: 'DELETE' });
    if (res.ok) setReload((r) => r + 1);
    else alert('মুছতে সমস্যা হয়েছে');
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-green-50 via-white to-emerald-50">
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        <Link href={`/${locale}/dashboard/user`} className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-green-700">
          <ArrowLeftIcon className="w-4 h-4" /> ড্যাশবোর্ড
        </Link>

        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-black text-gray-900">আমার ব্লগ</h1>
          {canWrite && (
            <Link
              href={`/${locale}/dashboard/user/blogs/editor`}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-green-600 text-white text-sm font-bold hover:bg-green-700"
            >
              <PlusIcon className="w-4 h-4" /> নতুন লেখা
            </Link>
          )}
        </div>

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
          </div>
        )}
      </div>
    </div>
  );
}
