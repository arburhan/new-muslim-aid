import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import AdminLog from '@/models/AdminLog';
import { requireAdmin } from '@/lib/admin';

/** admin — অ্যাডমিন কার্যক্রমের লগ (নতুন আগে), ?page= (২০/পেজ)। শুধু পড়া যায় — মোছার API নেই। */
export async function GET(request: NextRequest) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'অনুমতি নেই' }, { status: 403 });
  }
  const page = Math.max(1, parseInt(new URL(request.url).searchParams.get('page') || '1', 10) || 1);
  const limit = 20;
  try {
    await connectDB();
    const [rows, total] = await Promise.all([
      AdminLog.find({})
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .select('action actor.name actor.email target.name target.email note createdAt')
        .lean(),
      AdminLog.countDocuments({}),
    ]);
    return NextResponse.json({ rows, page, totalPages: Math.max(1, Math.ceil(total / limit)) });
  } catch (err) {
    console.error('❌ Admin logs error:', err);
    return NextResponse.json({ error: 'সার্ভারে ত্রুটি হয়েছে' }, { status: 500 });
  }
}
