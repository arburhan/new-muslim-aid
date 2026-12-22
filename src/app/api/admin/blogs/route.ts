import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import BlogPost, { type BlogStatus } from '@/models/BlogPost';
import { requireAdmin } from '@/lib/admin';

const STATUSES: BlogStatus[] = ['pending', 'approved', 'rejected', 'draft'];
const REVIEWABLE: BlogStatus[] = ['pending', 'approved', 'rejected'];

/** admin — ব্লগ তালিকা (?status=pending|approved|rejected|draft|all&page=) */
export async function GET(request: NextRequest) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'অনুমতি নেই' }, { status: 403 });
  }
  const { searchParams } = new URL(request.url);
  const statusParam = searchParams.get('status') || 'pending';
  // admin এর "সব" তালিকায় খসড়া দেখানো হয় না — ওগুলো লেখকের ব্যক্তিগত
  const status: BlogStatus = STATUSES.includes(statusParam as BlogStatus)
    ? (statusParam as BlogStatus)
    : 'pending';
  const filter = statusParam === 'all' ? { status: { $in: REVIEWABLE } } : { status };
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
  const limit = 20;

  try {
    await connectDB();
    const [rows, total, counts] = await Promise.all([
      BlogPost.find(filter)
        .sort({ submittedAt: -1, updatedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .select('title slug excerpt thumbnail authorName status submittedAt publishedAt updatedAt')
        .lean(),
      BlogPost.countDocuments(filter),
      BlogPost.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
    ]);
    return NextResponse.json({
      rows,
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      counts: Object.fromEntries(counts.map((c: { _id: string; n: number }) => [c._id, c.n])),
    });
  } catch (err) {
    console.error('❌ Admin blogs list error:', err);
    return NextResponse.json({ error: 'সার্ভারে ত্রুটি হয়েছে' }, { status: 500 });
  }
}
