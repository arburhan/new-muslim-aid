import Link from 'next/link';
import { ArrowRightIcon } from '@heroicons/react/24/outline';
import connectDB from '@/lib/mongodb';
import BlogPost from '@/models/BlogPost';
import BlogCard from '@/components/blog/BlogCard';

// হোম পেজে সর্বশেষ প্রকাশিত (approved) ৩টি ব্লগ দেখায়
interface PostRow {
  _id: unknown;
  title: string;
  slug: string;
  excerpt: string;
  authorName: string;
  thumbnail?: string;
  publishedAt?: Date;
}

async function getLatestPosts(): Promise<PostRow[]> {
  try {
    await connectDB();
    return await BlogPost.find({ status: 'approved' })
      .sort({ publishedAt: -1 })
      .limit(3)
      .select('title slug excerpt thumbnail authorName publishedAt')
      .lean<PostRow[]>();
  } catch (err) {
    // DB সমস্যায় পুরো হোম পেজ যেন না ভাঙে
    console.error('LatestUpdates: blog load failed', err);
    return [];
  }
}

export default async function LatestUpdates({ locale }: { locale: string }) {
  const posts = await getLatestPosts();

  // কোনো প্রকাশিত লেখা না থাকলে পুরো অংশটাই লুকানো থাকে — হোম পেজে খালি বাক্স দেখানো হয় না
  if (posts.length === 0) return null;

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

      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {posts.map((p) => (
          <BlogCard
            key={String(p._id)}
            locale={locale}
            post={{ title: p.title, slug: p.slug, excerpt: p.excerpt, authorName: p.authorName, thumbnail: p.thumbnail, publishedAt: p.publishedAt }}
          />
        ))}
      </div>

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
    </section>
  );
}
