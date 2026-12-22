import Link from 'next/link';
import type { Metadata } from 'next';
import connectDB from '@/lib/mongodb';
import BlogPost from '@/models/BlogPost';
import BlogCard from '@/components/blog/BlogCard';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'ব্লগ | Newmuslim Aid Foundation',
  description: 'নিউমুসলিম এইড ফাউন্ডেশনের স্বেচ্ছাসেবকদের লেখা — দাওয়াহ, অভিজ্ঞতা ও নওমুসলিমদের জন্য দিকনির্দেশনা।',
};

const PAGE_SIZE = 12;

interface PostRow {
  _id: unknown;
  title: string;
  slug: string;
  excerpt: string;
  authorName: string;
  thumbnail?: string;
  publishedAt?: Date;
}

export default async function BlogListPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { locale } = await params;
  const { page: pageParam } = await searchParams;
  const page = Math.max(1, parseInt(pageParam || '1', 10) || 1);

  await connectDB();
  const filter = { status: 'approved' as const };
  const [posts, total] = await Promise.all([
    BlogPost.find(filter)
      .sort({ publishedAt: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .select('title slug excerpt thumbnail authorName publishedAt')
      .lean<PostRow[]>(),
    BlogPost.countDocuments(filter),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="min-h-screen bg-linear-to-br from-green-50 via-white to-emerald-50">
      <section className="pt-8 pb-6 text-center px-4">
        <h1 className="text-xl md:text-2xl lg:text-3xl font-black text-gray-900 mb-3">
          আমাদের{' '}
          <span className="bg-linear-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">ব্লগ</span>
        </h1>
        <p className="text-gray-600 max-w-2xl mx-auto">
          স্বেচ্ছাসেবকদের লেখা — দাওয়াহ, অভিজ্ঞতা ও নওমুসলিমদের জন্য দিকনির্দেশনা।
        </p>
      </section>

      <section className="pb-16 px-4">
        <div className="max-w-5xl mx-auto">
          {posts.length === 0 ? (
            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-10 text-center text-gray-500">
              এখনো কোনো লেখা প্রকাশিত হয়নি।
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {posts.map((p, i) => (
                <BlogCard
                  key={String(p._id)}
                  locale={locale}
                  priority={i < 3}
                  heading="h2"
                  post={{ title: p.title, slug: p.slug, excerpt: p.excerpt, authorName: p.authorName, thumbnail: p.thumbnail, publishedAt: p.publishedAt }}
                />
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex justify-center items-center gap-3 mt-10">
              {page > 1 && (
                <Link href={`/${locale}/blog?page=${page - 1}`} className="px-4 py-2 rounded-xl bg-white border border-gray-200 hover:border-green-400 text-sm font-semibold">
                  ← আগের
                </Link>
              )}
              <span className="text-sm text-gray-500">
                পৃষ্ঠা {page} / {totalPages}
              </span>
              {page < totalPages && (
                <Link href={`/${locale}/blog?page=${page + 1}`} className="px-4 py-2 rounded-xl bg-white border border-gray-200 hover:border-green-400 text-sm font-semibold">
                  পরের →
                </Link>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
