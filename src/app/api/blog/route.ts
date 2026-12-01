import { NextRequest, NextResponse, after } from 'next/server';
import connectDB from '@/lib/mongodb';
import BlogPost from '@/models/BlogPost';
import { getCurrentUser, canWriteBlog } from '@/lib/current-user';
import { validateBlogInput, makeSlug, autoExcerpt } from '@/lib/blog';
import { rateLimit, clientIp } from '@/lib/rate-limit';
import { notifyAdminsBlogSubmitted } from '@/lib/blog-notify';

/** আমার লেখা ব্লগগুলো (লেখক নিজে) */
export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    await connectDB();
    const posts = await BlogPost.find({ author: user._id })
      .sort({ updatedAt: -1 })
      .select('title slug excerpt status reviewNote submittedAt publishedAt updatedAt createdAt')
      .lean();

    return NextResponse.json({ posts, canWrite: canWriteBlog(user) });
  } catch (err) {
    console.error('❌ My blogs error:', err);
    return NextResponse.json({ error: 'সার্ভারে ত্রুটি হয়েছে' }, { status: 500 });
  }
}

/** নতুন ব্লগ — body: { title, excerpt, content, submit:boolean } */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (!canWriteBlog(user)) {
      return NextResponse.json({ error: 'শুধু অনুমোদিত স্বেচ্ছাসেবকরা ব্লগ লিখতে পারবেন' }, { status: 403 });
    }
    if (!rateLimit(`blog-create:${String(user._id)}:${clientIp(request.headers)}`, 20, 60 * 60 * 1000)) {
      return NextResponse.json({ error: 'অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পর চেষ্টা করুন।' }, { status: 429 });
    }

    const body = await request.json();
    const v = validateBlogInput(body);
    if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });

    const submit = body?.submit === true;
    await connectDB();
    const post = await BlogPost.create({
      ...v.data,
      excerpt: v.data.excerpt || autoExcerpt(v.data.content),
      slug: makeSlug(v.data.title),
      author: user._id,
      authorName: user.name,
      status: submit ? 'pending' : 'draft',
      submittedAt: submit ? new Date() : undefined,
    });

    if (submit) {
      const title = post.title;
      const authorName = user.name;
      after(() => notifyAdminsBlogSubmitted(title, authorName));
    }

    return NextResponse.json({
      success: true,
      id: String(post._id),
      status: post.status,
      message: submit ? 'লেখাটি রিভিউর জন্য জমা হয়েছে।' : 'খসড়া সংরক্ষণ হয়েছে।',
    });
  } catch (err) {
    console.error('❌ Blog create error:', err);
    return NextResponse.json({ error: 'সার্ভারে ত্রুটি হয়েছে' }, { status: 500 });
  }
}
