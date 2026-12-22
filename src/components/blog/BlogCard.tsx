import Link from 'next/link';
import { ArrowRightIcon } from '@heroicons/react/24/outline';
import BlogThumbnail from '@/components/blog/BlogThumbnail';

export interface BlogCardPost {
  title: string;
  slug: string;
  excerpt: string;
  authorName: string;
  thumbnail?: string;
  publishedAt?: Date | string;
}

const formatDate = (d?: Date | string) =>
  d ? new Date(d).toLocaleDateString('bn-BD', { year: 'numeric', month: 'long', day: 'numeric' }) : '';

/**
 * পাবলিক ব্লগ কার্ড — ব্লগ তালিকা ও হোম পেজে একই কার্ড।
 * উপরে কভার ছবি (না থাকলে হালকা সবুজ placeholder, যাতে সারির সব কার্ড সমান দেখায়), নিচে তারিখ, শিরোনাম, সারাংশ ও লেখক।
 */
export default function BlogCard({
  post,
  locale,
  priority = false,
  heading: Heading = 'h3',
}: {
  post: BlogCardPost;
  locale: string;
  priority?: boolean;
  /** শিরোনামের স্তর — পেজের কাঠামো অনুযায়ী (তালিকা পেজে h2, হোমে h3) */
  heading?: 'h2' | 'h3';
}) {
  const date = formatDate(post.publishedAt);
  return (
    <Link
      href={`/${locale}/blog/${post.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-lg transition-all duration-300 hover:-translate-y-1 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-500"
    >
      <BlogThumbnail
        src={post.thumbnail}
        alt=""
        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px"
        priority={priority}
        placeholder
        zoomOnHover
      />
      <div className="flex flex-1 flex-col p-6">
        {date && <p className="mb-2 text-xs font-medium text-green-700">{date}</p>}
        <Heading className="mb-2 text-lg font-bold leading-snug text-gray-900 transition-colors line-clamp-2 group-hover:text-green-700">
          {post.title}
        </Heading>
        <p className="flex-1 text-sm leading-relaxed text-gray-600 line-clamp-3">{post.excerpt}</p>
        <div className="mt-5 flex items-center justify-between gap-3 border-t border-gray-100 pt-4">
          <span className="flex min-w-0 items-center gap-2 text-xs text-gray-500">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-green-100 text-[11px] font-bold text-green-700" aria-hidden="true">
              {[...(post.authorName || '?').trim()][0] ?? '?'}
            </span>
            <span className="truncate">{post.authorName}</span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-green-700">
            পড়ুন
            <ArrowRightIcon className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </span>
        </div>
      </div>
    </Link>
  );
}
