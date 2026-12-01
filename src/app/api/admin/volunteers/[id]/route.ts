import { NextRequest, NextResponse, after } from 'next/server';
import { isValidObjectId } from 'mongoose';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import { requireAdmin } from '@/lib/admin';
import { volunteerConfig } from '@/lib/form-configs';
import { sendVolunteerStatusEmail } from '@/lib/email';

/** admin — একজন আবেদনকারীর বিস্তারিত */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'অনুমতি নেই' }, { status: 403 });
  }
  const { id } = await params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  try {
    await connectDB();
    const doc = await User.findById(id)
      .select('name email createdAt volunteerStatus volunteerProfile volunteerAppliedAt volunteerReviewedAt')
      .lean();
    if (!doc) {
      return NextResponse.json({ error: 'পাওয়া যায়নি' }, { status: 404 });
    }
    return NextResponse.json({ doc, fields: volunteerConfig.fields });
  } catch (err) {
    console.error('❌ Admin volunteer detail error:', err);
    return NextResponse.json({ error: 'সার্ভারে ত্রুটি হয়েছে' }, { status: 500 });
  }
}

/** admin — অনুমোদন / বাতিল / আবার pending; body: { status } */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'অনুমতি নেই' }, { status: 403 });
  }
  const { id } = await params;
  if (!isValidObjectId(id)) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  try {
    const { status } = await request.json();
    if (!['approved', 'rejected', 'pending'].includes(status)) {
      return NextResponse.json({ error: 'অবৈধ status' }, { status: 400 });
    }
    await connectDB();
    const user = await User.findById(id);
    if (!user || user.volunteerStatus === 'none') {
      return NextResponse.json({ error: 'পাওয়া যায়নি' }, { status: 404 });
    }
    const changed = user.volunteerStatus !== status;
    user.volunteerStatus = status;
    user.volunteerReviewedAt = new Date();
    await user.save();

    // অবস্থা বদলালে আবেদনকারীকে মেইল
    if (changed && (status === 'approved' || status === 'rejected')) {
      const { name, email } = user;
      after(async () => {
        await sendVolunteerStatusEmail({ name, email, status });
      });
    }

    return NextResponse.json({ success: true, status });
  } catch (err) {
    console.error('❌ Admin volunteer update error:', err);
    return NextResponse.json({ error: 'সার্ভারে ত্রুটি হয়েছে' }, { status: 500 });
  }
}
