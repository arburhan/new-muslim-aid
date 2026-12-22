import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import connectDB from '@/lib/mongodb';
import BlogPost from '@/models/BlogPost';
import BlogContent from '@/components/blog/BlogContent';
import BlogThumbnail from '@/components/blog/BlogThumbnail';
import { BLOG_THUMBNAIL, isBlogImageUrl } from '@/lib/blog-shared';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ locale: string; slug: string }>;
}

interface PostDoc {
  title: string;
  excerpt: string;
  content: string;
  thumbnail?: string;
  authorName: string;
  publishedAt?: Date;
}

async function getPost(slug: string): Promise<PostDoc | null> {
  // slug শুধু ASCII (makeSlug) — অন্য কিছু এলে সরাসরি 404
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return null;
  await connectDB();
  return BlogPost.findOne({ slug, status: 'approved' })
    .select('title excerpt content thumbnail authorName publishedAt')
    .lean<PostDoc>();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return { title: 'ব্লগ | Newmuslim Aid Foundation' };
  const cover = isBlogImageUrl(post.thumbnail) ? post.thumbnail : null;
  return {
    title: `${post.title} | Newmuslim Aid Foundation`,
    description: post.excerpt,
    // থাম্বনেইল থাকলে ফেসবুক/হোয়াটসঅ্যাপে শেয়ার করলে সেটিই বড় ছবি হিসেবে দেখায়
    openGraph: {
      title: post.title,
      description: post.excerpt,
      type: 'article',
      locale: 'bn_BD',
      ...(cover ? { images: [{ url: cover, width: BLOG_THUMBNAIL.width, height: BLOG_THUMBNAIL.height, alt: post.title }] } : {}),
    },
    twitter: cover
      ? { card: 'summary_large_image', title: post.title, description: post.excerpt, images: [cover] }
      : { card: 'summary', title: post.title, description: post.excerpt },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { locale, slug } = await params;
  const post = await getPost(slug);
  if (!post) notFound();

  const date = post.publishedAt
    ? new Date(post.publishedAt).toLocaleDateString('bn-BD', { year: 'numeric', month: 'long', day: 'numeric' })
    : '';

  return (
    <div className="min-h-screen bg-linear-to-br from-green-50 via-white to-emerald-50">
      <article className="max-w-3xl mx-auto px-4 py-10">
        <Link href={`/${locale}/blog`} className="text-sm text-green-700 font-semibold hover:underline">
          ← সব লেখা
        </Link>
        <h1 className="text-xl md:text-2xl lg:text-3xl font-black text-gray-900 leading-tight mt-4 mb-3">{post.title}</h1>
        <p className="text-sm text-gray-500 mb-8">
          ✍️ {post.authorName}
          {date && <> · {date}</>}
        </p>
        {/* কভার ছবি (থাকলে) কার্ডের উপরের অংশ জুড়ে, তার নিচে লেখা */}
        <div className="overflow-hidden rounded-3xl border border-gray-100 bg-white shadow-sm">
          <BlogThumbnail src={post.thumbnail} alt={post.title} sizes="(max-width: 768px) 100vw, 768px" priority />
          <div className="p-6 md:p-10">
            <BlogContent content={post.content} />
          </div>
        </div>
      </article>
    </div>
  );
}
