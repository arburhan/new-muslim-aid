import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import NikahApplication from '@/models/NikahApplication';
import { nikahAidConfig } from '@/lib/form-configs';
import { validateSubmission } from '@/lib/form-submit';
import { rateLimit, clientIp } from '@/lib/rate-limit';

export async function POST(request: NextRequest) {
  try {
    // spam ঠেকাতে — প্রতি IP থেকে ১ ঘণ্টায় সর্বোচ্চ ১০টি আবেদন
    if (!rateLimit(`nikah-aid:${clientIp(request.headers)}`, 10, 60 * 60 * 1000)) {
      return NextResponse.json(
        { error: 'অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।' },
        { status: 429 }
      );
    }

    const body = await request.json();

    const { ok, error, answers } = validateSubmission(nikahAidConfig, body);
    if (!ok) {
      return NextResponse.json({ error }, { status: 400 });
    }

    await connectDB();

    await NikahApplication.create({
      candidateName: answers.candidateName as string,
      lookingFor: (answers.lookingFor as string) || '',
      guardianPhone: (answers.guardianPhone as string) || '',
      answers,
    });

    return NextResponse.json({
      success: true,
      message: 'আপনার তথ্য সফলভাবে জমা হয়েছে। জাযাকাল্লাহু খাইরান।',
    });
  } catch (err) {
    console.error('❌ Nikah Aid submission error:', err);
    return NextResponse.json(
      { error: 'সার্ভারে ত্রুটি হয়েছে। আবার চেষ্টা করুন।' },
      { status: 500 }
    );
  }
}
