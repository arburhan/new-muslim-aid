import { NextRequest, NextResponse, after } from 'next/server';
import mongoose from 'mongoose';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import { requireAdminUser } from '@/lib/admin';
import { clientIp } from '@/lib/rate-limit';
import { logAdminAction } from '@/lib/admin-registration';
import { sendAdminStatusEmail } from '@/lib/email';

type Action = 'approve' | 'reject' | 'remove';

/**
 * admin — আবেদন অনুমোদন/বাতিল, বা বর্তমান admin অপসারণ।
 * body: { action: 'approve' | 'reject' | 'remove', note?: string }
 * প্রতিটি কাজ AdminLog এ লেখা হয় (কে, কাকে, কখন)।
 */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const me = await requireAdminUser();
  if (!me) return NextResponse.json({ error: 'অনুমতি নেই' }, { status: 403 });

  const { id } = await params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json({ error: 'পাওয়া যায়নি' }, { status: 404 });
  }

  try {
    const body = (await request.json()) as { action?: Action; note?: unknown };
    const action = body.action;
    const note = typeof body.note === 'string' ? body.note.trim().slice(0, 500) : '';
    if (action !== 'approve' && action !== 'reject' && action !== 'remove') {
      return NextResponse.json({ error: 'অবৈধ অনুরোধ' }, { status: 400 });
    }

    await connectDB();
    const now = new Date();
    let target;

    if (action === 'approve' || action === 'reject') {
      // শুধু pending আবেদনে — atomic, যাতে দুজন admin একসাথে চাপলে দুবার না হয়
      target = await User.findOneAndUpdate(
        { _id: id, adminStatus: 'pending' },
        action === 'approve'
          ? { $set: { role: 'admin', adminStatus: 'approved', adminReviewedAt: now } }
          : { $set: { adminStatus: 'rejected', adminReviewedAt: now } },
        { returnDocument: 'after' }
      );
      if (!target) {
        return NextResponse.json({ error: 'আবেদনটি আর অপেক্ষমাণ নেই (হয়তো অন্য কেউ ইতিমধ্যে সিদ্ধান্ত নিয়েছেন)' }, { status: 409 });
      }
    } else {
      if (String(me._id) === id) {
        return NextResponse.json({ error: 'নিজেকে অপসারণ করা যাবে না' }, { status: 400 });
      }
      const adminCount = await User.countDocuments({ role: 'admin' });
      if (adminCount <= 1) {
        return NextResponse.json({ error: 'অন্তত একজন অ্যাডমিন থাকতে হবে' }, { status: 400 });
      }
      target = await User.findOneAndUpdate(
        { _id: id, role: 'admin' },
        { $set: { role: 'user', adminStatus: 'removed', adminReviewedAt: now } },
        { returnDocument: 'after' }
      );
      if (!target) {
        return NextResponse.json({ error: 'এই ব্যবহারকারী এখন অ্যাডমিন নন' }, { status: 409 });
      }
    }

    const logAction = action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'removed';
    await logAdminAction({
      action: logAction,
      actor: me,
      target,
      note: note || undefined,
      ip: clientIp(request.headers),
    });

    const { name, email } = target;
    after(async () => {
      try {
        await sendAdminStatusEmail({ name, email, status: logAction });
      } catch (err) {
        console.error('⚠️ Admin status email error:', err);
      }
    });

    return NextResponse.json({
      success: true,
      message:
        action === 'approve' ? 'অ্যাডমিন হিসেবে যুক্ত করা হয়েছে' : action === 'reject' ? 'আবেদন বাতিল করা হয়েছে' : 'অ্যাডমিন থেকে অপসারণ করা হয়েছে',
    });
  } catch (err) {
    console.error('❌ Admin action error:', err);
    return NextResponse.json({ error: 'সার্ভারে ত্রুটি হয়েছে' }, { status: 500 });
  }
}
