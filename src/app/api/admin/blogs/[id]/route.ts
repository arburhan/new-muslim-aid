import { NextRequest, NextResponse, after } from 'next/server';
import { isValidObjectId } from 'mongoose';
import connectDB from '@/lib/mongodb';
import BlogPost from '@/models/BlogPost';
import User from '@/models/User';
import { requireAdmin } from '@/lib/admin';
import { sendBlogReviewEmail } from '@/lib/email';

type Ctx = { params: Promise<{ id: string }> };

/** admin — পূর্ণ পোস্ট (রিভিউর জন্য) */
export async function GET(_request: NextRequest, { params }: Ctx) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'অনুমতি নেই' }, { status: 403 });
  }
  const { id } = await params;
  if (!isValidObjectId(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  try {
    await connectDB();
    const post = await BlogPost.findById(id).lean();
    if (!post) return NextResponse.json({ error: 'পাওয়া যায়নি' }, { status: 404 });
    return NextResponse.json({ post });
  } catch (err) {
    console.error('❌ Admin blog detail error:', err);
    return NextResponse.json({ error: 'সার্ভারে ত্রুটি হয়েছে' }, { status: 500 });
  }
}

/** admin — অনুমোদন / বাতিল / আবার pending; body: { status, reviewNote? } */
export async function PATCH(request: NextRequest, { params }: Ctx) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'অনুমতি নেই' }, { status: 403 });
  }
  const { id } = await params;
  if (!isValidObjectId(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  try {
    const body = await request.json();
    const status = body?.status;
    const reviewNote = typeof body?.reviewNote === 'string' ? body.reviewNote.trim().slice(0, 1000) : '';
    if (!['approved', 'rejected', 'pending'].includes(status)) {
      return NextResponse.json({ error: 'অবৈধ status' }, { status: 400 });
    }
    if (status === 'rejected' && !reviewNote) {
      return NextResponse.json({ error: 'বাতিলের কারণ / সংশোধনের পরামর্শ লিখুন' }, { status: 400 });
    }

    await connectDB();
    const post = await BlogPost.findById(id);
    if (!post || post.status === 'draft') {
      return NextResponse.json({ error: 'পাওয়া যায়নি' }, { status: 404 });
    }

    const changed = post.status !== status;
    post.status = status;
    post.reviewNote = reviewNote;
    post.reviewedAt = new Date();
    if (status === 'approved') {
      post.publishedAt = post.publishedAt ?? new Date();
    } else {
      post.publishedAt = undefined;
    }
    await post.save();

    if (changed && (status === 'approved' || status === 'rejected')) {
      const authorId = post.author;
      const title = post.title;
      const slug = post.slug;
      after(async () => {
        try {
          const author = await User.findById(authorId).select('name email').lean<{ name: string; email: string }>();
          if (!author) return;
          const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, '');
          await sendBlogReviewEmail({
            name: author.name,
            email: author.email,
            title,
            status,
            note: reviewNote,
            postUrl: `${siteUrl}/bn/blog/${slug}`,
          });
        } catch (err) {
          console.error('⚠️ Blog review email error:', err);
        }
      });
    }

    return NextResponse.json({ success: true, status });
  } catch (err) {
    console.error('❌ Admin blog review error:', err);
    return NextResponse.json({ error: 'সার্ভারে ত্রুটি হয়েছে' }, { status: 500 });
  }
}

/** admin — পোস্ট মুছে ফেলা */
export async function DELETE(_request: NextRequest, { params }: Ctx) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'অনুমতি নেই' }, { status: 403 });
  }
  const { id } = await params;
  if (!isValidObjectId(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  try {
    await connectDB();
    await BlogPost.deleteOne({ _id: id });
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('❌ Admin blog delete error:', err);
    return NextResponse.json({ error: 'সার্ভারে ত্রুটি হয়েছে' }, { status: 500 });
  }
}
