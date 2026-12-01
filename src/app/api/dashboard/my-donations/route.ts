import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import connectDB from '@/lib/mongodb';
import Donation from '@/models/Donation';

const LIMIT = 10;

/** আমার দানের ইতিহাস — পেজ অনুযায়ী (?page=), মোট পরিমাণ ও সংখ্যা সব দানের উপর */
export async function GET(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const page = Math.max(1, parseInt(request.nextUrl.searchParams.get('page') || '1', 10) || 1);

    await connectDB();

    const match = { donorEmail: session.user.email, status: 'Successful' };
    const [donations, totals] = await Promise.all([
      Donation.find(match)
        .sort({ date: -1 })
        .skip((page - 1) * LIMIT)
        .limit(LIMIT)
        .select('donorName amount transactionId paymentMethod type date')
        .lean(),
      Donation.aggregate<{ total: number; n: number }>([
        { $match: match },
        { $group: { _id: null, total: { $sum: '$amount' }, n: { $sum: 1 } } },
      ]),
    ]);

    const count = totals[0]?.n ?? 0;

    return NextResponse.json({
      donations,
      totalAmount: totals[0]?.total ?? 0,
      count,
      page,
      totalPages: Math.max(1, Math.ceil(count / LIMIT)),
    });
  } catch (error) {
    console.error('❌ My donations error:', error);
    return NextResponse.json(
      { error: 'সার্ভারে ত্রুটি হয়েছে' },
      { status: 500 }
    );
  }
}
