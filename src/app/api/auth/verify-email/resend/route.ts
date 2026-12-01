import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/current-user';
import { emailVerifyState, sendNewVerifyEmail } from '@/lib/email-verify';
import { rateLimit } from '@/lib/rate-limit';

/** login করা ইউজারকে নতুন যাচাই লিংক পাঠানো (আগের লিংক অকার্যকর হয়ে যায়) */
export async function POST() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'আগে লগইন করুন' }, { status: 401 });

    if (emailVerifyState(user) === 'verified') {
      return NextResponse.json({ error: 'আপনার ইমেইল ইতিমধ্যে যাচাই করা হয়েছে।' }, { status: 400 });
    }
    if (!rateLimit(`verify-resend:${String(user._id)}`, 3, 60 * 60 * 1000)) {
      return NextResponse.json(
        { error: 'অনেকবার পাঠানো হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।' },
        { status: 429 }
      );
    }

    const sent = await sendNewVerifyEmail(user);
    if (!sent) {
      return NextResponse.json({ error: 'ইমেইল পাঠানো যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।' }, { status: 500 });
    }
    return NextResponse.json({
      success: true,
      message: `${user.email} ঠিকানায় নতুন যাচাই লিংক পাঠানো হয়েছে।`,
    });
  } catch (err) {
    console.error('❌ Verify resend error:', err);
    return NextResponse.json({ error: 'সার্ভারে ত্রুটি হয়েছে' }, { status: 500 });
  }
}
