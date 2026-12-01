import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import { requireAdmin } from '@/lib/admin';

type AppliedStatus = 'pending' | 'approved' | 'rejected';
const STATUSES: AppliedStatus[] = ['pending', 'approved', 'rejected'];

/** admin — স্বেচ্ছাসেবক আবেদনের তালিকা (?status=pending|approved|rejected|all&page=) */
export async function GET(request: NextRequest) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'অনুমতি নেই' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const statusParam = searchParams.get('status') || 'pending';
  const status: AppliedStatus = STATUSES.includes(statusParam as AppliedStatus)
    ? (statusParam as AppliedStatus)
    : 'pending';
  const filter =
    statusParam === 'all' ? { volunteerStatus: { $in: STATUSES } } : { volunteerStatus: status };
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
  const limit = 20;

  try {
    await connectDB();
    const [rows, total, counts] = await Promise.all([
      User.find(filter)
        .sort({ volunteerAppliedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .select('name email volunteerStatus volunteerAppliedAt volunteerReviewedAt volunteerProfile.phone volunteerProfile.district emailVerifiedAt emailVerifyDeadline')
        .lean(),
      User.countDocuments(filter),
      User.aggregate([
        { $match: { volunteerStatus: { $in: STATUSES } } },
        { $group: { _id: '$volunteerStatus', n: { $sum: 1 } } },
      ]),
    ]);

    return NextResponse.json({
      // ইমেইল যাচাই বাকি থাকলে admin কে দেখাতে; deadline/hash বাইরে পাঠাই না
      rows: rows.map(({ emailVerifiedAt, emailVerifyDeadline, ...r }) => ({
        ...r,
        emailUnverified: !emailVerifiedAt && Boolean(emailVerifyDeadline),
      })),
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      counts: Object.fromEntries(counts.map((c: { _id: string; n: number }) => [c._id, c.n])),
    });
  } catch (err) {
    console.error('❌ Admin volunteers list error:', err);
    return NextResponse.json({ error: 'সার্ভারে ত্রুটি হয়েছে' }, { status: 500 });
  }
}
