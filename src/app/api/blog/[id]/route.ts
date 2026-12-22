import { NextRequest, NextResponse, after } from 'next/server';
import { isValidObjectId } from 'mongoose';
import connectDB from '@/lib/mongodb';
import BlogPost from '@/models/BlogPost';
import { getCurrentUser, canWriteBlog, blogDeniedMessage } from '@/lib/current-user';
import { validateBlogInput, autoExcerpt } from '@/lib/blog';
import { notifyAdminsBlogSubmitted } from '@/lib/blog-notify';

type Ctx = { params: Promise<{ id: string }> };

/** লেখক নিজের পোস্ট আনবে (edit এর জন্য) */
export async function GET(_request: NextRequest, { params }: Ctx) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const { id } = await params;
    if (!isValidObjectId(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    await connectDB();
    const post = await BlogPost.findOne({ _id: id, author: user._id }).lean();
    if (!post) return NextResponse.json({ error: 'পাওয়া যায়নি' }, { status: 404 });
    return NextResponse.json({ post });
  } catch (err) {
    console.error('❌ Blog get error:', err);
    return NextResponse.json({ error: 'সার্ভারে ত্রুটি হয়েছে' }, { status: 500 });
  }
}

/**
 * লেখক নিজের পোস্ট আপডেট — body: { title, excerpt, content, thumbnail, submit:boolean }
 * প্রকাশিত পোস্ট edit করলে আবার রিভিউতে যায় (অনুমোদন না হওয়া পর্যন্ত সাইটে দেখাবে না)।
 */
export async function PUT(request: NextRequest, { params }: Ctx) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (!canWriteBlog(user)) {
      return NextResponse.json({ error: blogDeniedMessage(user) }, { status: 403 });
    }
    const { id } = await params;
    if (!isValidObjectId(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const body = await request.json();
    const v = validateBlogInput(body);
    if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });
    const submit = body?.submit === true;

    await connectDB();
    const post = await BlogPost.findOne({ _id: id, author: user._id });
    if (!post) return NextResponse.json({ error: 'পাওয়া যায়নি' }, { status: 404 });

    post.title = v.data.title;
    post.excerpt = v.data.excerpt || autoExcerpt(v.data.content);
    post.content = v.data.content;
    post.thumbnail = v.data.thumbnail;
    post.authorName = user.name;
    post.status = submit ? 'pending' : 'draft';
    if (submit) post.submittedAt = new Date();
    // আগের প্রকাশ বাতিল — পুনরায় অনুমোদনের পর আবার publishedAt সেট হবে
    post.publishedAt = undefined;
    await post.save();

    if (submit) {
      const title = post.title;
      const authorName = user.name;
      after(() => notifyAdminsBlogSubmitted(title, authorName));
    }

    return NextResponse.json({
      success: true,
      status: post.status,
      message: submit ? 'লেখাটি রিভিউর জন্য জমা হয়েছে।' : 'খসড়া সংরক্ষণ হয়েছে।',
    });
  } catch (err) {
    console.error('❌ Blog update error:', err);
    return NextResponse.json({ error: 'সার্ভারে ত্রুটি হয়েছে' }, { status: 500 });
  }
}

/** লেখক নিজের পোস্ট মুছবে */
export async function DELETE(_request: NextRequest, { params }: Ctx) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const { id } = await params;
    if (!isValidObjectId(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    await connectDB();
    const res = await BlogPost.deleteOne({ _id: id, author: user._id });
    if (res.deletedCount === 0) return NextResponse.json({ error: 'পাওয়া যায়নি' }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('❌ Blog delete error:', err);
    return NextResponse.json({ error: 'সার্ভারে ত্রুটি হয়েছে' }, { status: 500 });
  }
}
