import { NextRequest, NextResponse, after } from 'next/server';
import bcrypt from 'bcryptjs';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import { volunteerConfig } from '@/lib/form-configs';
import { validateSubmission } from '@/lib/form-submit';
import { rateLimit, clientIp } from '@/lib/rate-limit';
import { getCurrentUser } from '@/lib/current-user';
import { isVolunteerRegistrationOpen } from '@/lib/settings';
import { generateReferralCode } from '@/lib/referral';
import { getAdminEmails } from '@/lib/admin';
import { sendAdminNotification } from '@/lib/email';
import { VERIFY_GRACE_MS, sendNewVerifyEmail } from '@/lib/email-verify';
import type { IUser } from '@/models/User';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * স্বেচ্ছাসেবক রেজিস্ট্রেশন।
 * - login করা থাকলে: শুধু প্রোফাইল তথ্য নিয়ে বর্তমান অ্যাকাউন্টে আবেদন যুক্ত হয়।
 * - login না থাকলে: name/email/password দিয়ে নতুন অ্যাকাউন্ট + আবেদন (দানের শর্ত লাগে না)।
 * আবেদন pending থাকে — admin অনুমোদন দিলে approved হয়।
 */
export async function POST(request: NextRequest) {
  try {
    if (!rateLimit(`volunteer-register:${clientIp(request.headers)}`, 5, 60 * 60 * 1000)) {
      return NextResponse.json(
        { error: 'অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।' },
        { status: 429 }
      );
    }

    if (!(await isVolunteerRegistrationOpen())) {
      return NextResponse.json(
        { error: 'বর্তমানে স্বেচ্ছাসেবক রেজিস্ট্রেশন বন্ধ আছে।' },
        { status: 403 }
      );
    }

    const body = await request.json();

    const { ok, error, answers } = validateSubmission(volunteerConfig, body);
    if (!ok) {
      return NextResponse.json({ error }, { status: 400 });
    }
    if (!/^01[3-9]\d{8}$/.test(String(answers.phone).replace(/\s|-/g, ''))) {
      return NextResponse.json({ error: 'সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)' }, { status: 400 });
    }

    await connectDB();
    const now = new Date();
    let createdAccount = false;
    let applicantName = '';
    let newUser: IUser | null = null;

    const current = await getCurrentUser();

    if (current) {
      if (current.volunteerStatus === 'pending') {
        return NextResponse.json({ error: 'আপনার আবেদন ইতিমধ্যে পর্যালোচনায় আছে।' }, { status: 409 });
      }
      if (current.volunteerStatus === 'approved') {
        return NextResponse.json({ error: 'আপনি ইতিমধ্যে অনুমোদিত স্বেচ্ছাসেবক।' }, { status: 409 });
      }
      current.volunteerStatus = 'pending';
      current.volunteerProfile = answers;
      current.volunteerAppliedAt = now;
      current.volunteerReviewedAt = undefined;
      await current.save();
      applicantName = current.name;
    } else {
      const { name, email, password } = body as { name?: unknown; email?: unknown; password?: unknown };

      if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 100) {
        return NextResponse.json({ error: 'সঠিক নাম দিন (কমপক্ষে ২ অক্ষর)' }, { status: 400 });
      }
      if (typeof email !== 'string' || !EMAIL_RE.test(email.trim())) {
        return NextResponse.json({ error: 'সঠিক ইমেইল ঠিকানা দিন' }, { status: 400 });
      }
      if (typeof password !== 'string' || password.length < 6 || password.length > 200) {
        return NextResponse.json({ error: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে' }, { status: 400 });
      }

      const normalizedEmail = email.toLowerCase().trim();
      const existing = await User.findOne({ email: normalizedEmail }).select('_id');
      if (existing) {
        return NextResponse.json(
          {
            error: 'এই ইমেইলে আগেই অ্যাকাউন্ট আছে। লগইন করে তারপর আবেদন করুন।',
            needLogin: true,
          },
          { status: 409 }
        );
      }

      newUser = await User.create({
        name: name.trim(),
        email: normalizedEmail,
        passwordHash: await bcrypt.hash(password, 12),
        referralCode: generateReferralCode(name),
        isSubscribed: true,
        volunteerStatus: 'pending',
        volunteerProfile: answers,
        volunteerAppliedAt: now,
        // সাথে সাথে login হবে, কিন্তু ২ দিনের মধ্যে ইমেইল যাচাই করতে হবে
        emailVerifyDeadline: new Date(now.getTime() + VERIFY_GRACE_MS),
      });
      createdAccount = true;
      applicantName = name.trim();
    }

    // নতুন অ্যাকাউন্ট — যাচাই লিংক পাঠানো (response এর পরে)
    if (newUser) {
      const u = newUser;
      after(async () => {
        try {
          await sendNewVerifyEmail(u);
        } catch (err) {
          console.error('⚠️ Verify email error:', err);
        }
      });
    }

    // admin দের জানানো — response এর পরে background এ
    after(async () => {
      try {
        const to = await getAdminEmails();
        if (to.length === 0) return;
        const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, '');
        await sendAdminNotification({
          to,
          subject: `নতুন স্বেচ্ছাসেবক আবেদন: ${applicantName}`,
          message: `${applicantName} স্বেচ্ছাসেবক হিসেবে আবেদন করেছেন। অনুগ্রহ করে পর্যালোচনা করুন।`,
          url: `${siteUrl}/bn/dashboard/admin/volunteers`,
        });
      } catch (err) {
        console.error('⚠️ Volunteer admin notify error:', err);
      }
    });

    return NextResponse.json({
      success: true,
      createdAccount,
      message: 'আপনার আবেদন সফলভাবে জমা হয়েছে। অনুমোদন হলে ইমেইলে জানানো হবে, ইনশা আল্লাহ।',
    });
  } catch (err) {
    console.error('❌ Volunteer register error:', err);
    return NextResponse.json({ error: 'সার্ভারে ত্রুটি হয়েছে। আবার চেষ্টা করুন।' }, { status: 500 });
  }
}
