import Link from 'next/link';
import { ArrowRightIcon, PencilSquareIcon } from '@heroicons/react/24/outline';
import connectDB from '@/lib/mongodb';
import BlogPost from '@/models/BlogPost';

// হোম পেজে সর্বশেষ প্রকাশিত (approved) ৩টি ব্লগ দেখায়
interface PostRow {
  _id: unknown;
  title: string;
  slug: string;
  excerpt: string;
  authorName: string;
  publishedAt?: Date;
}

const formatDate = (d?: Date) =>
  d ? new Date(d).toLocaleDateString('bn-BD', { year: 'numeric', month: 'long', day: 'numeric' }) : '';

async function getLatestPosts(): Promise<PostRow[]> {
  try {
    await connectDB();
    return await BlogPost.find({ status: 'approved' })
      .sort({ publishedAt: -1 })
      .limit(3)
      .select('title slug excerpt authorName publishedAt')
      .lean<PostRow[]>();
  } catch (err) {
    // DB সমস্যায় পুরো হোম পেজ যেন না ভাঙে
    console.error('LatestUpdates: blog load failed', err);
    return [];
  }
}

export default async function LatestUpdates({ locale }: { locale: string }) {
  const posts = await getLatestPosts();

  return (
    <section
      className="rounded-3xl py-14 px-4 md:px-8 lg:px-16"
      style={{ background: 'linear-gradient(135deg, rgba(22,163,74,0.07), rgba(245,158,66,0.07))' }}
    >
      <div className="text-center mb-10">
        <h2
          className="text-xl md:text-2xl lg:text-3xl font-bold mb-3"
          style={{
            background: 'linear-gradient(90deg, #16a34a, #f59e42)',
            WebkitBackgroundClip: 'text',
            color: 'transparent',
          }}
        >
          আমাদের ব্লগ
        </h2>
        <p className="text-gray-600 max-w-2xl mx-auto">
          স্বেচ্ছাসেবকদের লেখা — দাওয়াহ, অভিজ্ঞতা ও নওমুসলিমদের জন্য দিকনির্দেশনা
        </p>
      </div>

      {posts.length === 0 ? (
        <div className="max-w-lg mx-auto bg-white rounded-2xl border border-gray-100 shadow-sm p-8 text-center">
          <p className="text-gray-600 mb-4">এখনো কোনো লেখা প্রকাশিত হয়নি।</p>
          <Link
            href={`/${locale}/volunteer`}
            className="inline-flex items-center gap-2 text-green-700 font-semibold hover:underline"
          >
            <PencilSquareIcon className="w-5 h-5" />
            স্বেচ্ছাসেবক হয়ে লিখুন
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {posts.map((p) => (
            <Link
              key={String(p._id)}
              href={`/${locale}/blog/${p.slug}`}
              className="group bg-white rounded-2xl p-6 border border-green-100 shadow-md hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col"
            >
              <h3 className="text-lg font-bold text-gray-900 group-hover:text-green-700 transition-colors mb-2 line-clamp-2">
                {p.title}
              </h3>
              <p className="text-sm text-gray-600 leading-relaxed line-clamp-3 flex-1">{p.excerpt}</p>
              <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between gap-2 text-xs text-gray-500">
                <span className="truncate">✍️ {p.authorName}</span>
                <span className="shrink-0">{formatDate(p.publishedAt)}</span>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-green-700">
                বিস্তারিত পড়ুন
                <ArrowRightIcon className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      )}

      {posts.length > 0 && (
        <div className="text-center mt-10">
          <Link
            href={`/${locale}/blog`}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-white font-semibold shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all"
            style={{ background: 'linear-gradient(135deg, var(--color-islamic-primary), var(--color-islamic-secondary))' }}
          >
            সব লেখা দেখুন
            <ArrowRightIcon className="w-5 h-5" />
          </Link>
        </div>
      )}
    </section>
  );
}
