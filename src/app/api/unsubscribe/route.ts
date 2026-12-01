import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import { verifyUnsubscribeToken } from '@/lib/tokens';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');

    if (!token) {
      return NextResponse.redirect(
        new URL('/bn/auth/login', request.url)
      );
    }

    // signed token (userId.signature) — referralCode আর গ্রহণযোগ্য না, কারণ সেটা প্রকাশ্য
    const userId = verifyUnsubscribeToken(token);
    if (!userId) {
      return NextResponse.redirect(
        new URL('/bn/unsubscribe?status=invalid', request.url)
      );
    }

    await connectDB();

    const user = await User.findById(userId);

    if (!user) {
      return NextResponse.redirect(
        new URL('/bn/unsubscribe?status=invalid', request.url)
      );
    }

    user.isSubscribed = false;
    await user.save();

    return NextResponse.redirect(
      new URL('/bn/unsubscribe?status=success', request.url)
    );
  } catch (error) {
    console.error('❌ Unsubscribe error:', error);
    return NextResponse.redirect(
      new URL('/bn/unsubscribe?status=error', request.url)
    );
  }
}
