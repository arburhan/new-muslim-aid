import { NextRequest, NextResponse, after } from 'next/server';
import bcrypt from 'bcryptjs';
import connectDB from '@/lib/mongodb';
import User, { type IUser } from '@/models/User';
import { rateLimit, clientIp } from '@/lib/rate-limit';
import { getCurrentUser } from '@/lib/current-user';
import { generateReferralCode } from '@/lib/referral';
import { getAdminEmails } from '@/lib/admin';
import { sendAdminNotification } from '@/lib/email';
import {
  consumeAdminRegToken,
  isAdminRegTokenValid,
  logAdminAction,
  restoreAdminRegLink,
} from '@/lib/admin-registration';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CLOSED_MSG = 'এই রেজিস্ট্রেশন লিঙ্কটি আর কার্যকর নেই। একজন অ্যাডমিনের কাছ থেকে নতুন লিঙ্ক নিন।';

/**
 * অ্যাডমিন রেজিস্ট্রেশন (লিঙ্কের token লাগবে)।
 * - সফল হলে লিঙ্ক অটো বন্ধ হয়ে যায় (একটি লিঙ্কে একজনই)।
 * - আবেদন pending থাকে — বর্তমান কোনো admin অনুমোদন দিলে role 'admin' হয়।
 * - login করা থাকলে সেই অ্যাকাউন্টেই আবেদন যুক্ত হয়; না থাকলে নতুন অ্যাকাউন্ট।
 */
export async function POST(request: NextRequest) {
  const ip = clientIp(request.headers);
  try {
    if (!rateLimit(`admin-register:${ip}`, 5, 60 * 60 * 1000)) {
      return NextResponse.json(
        { error: 'অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।' },
        { status: 429 }
      );
    }

    const body = (await request.json()) as Record<string, unknown>;
    const token = typeof body.token === 'string' ? body.token : '';
    if (!(await isAdminRegTokenValid(token))) {
      return NextResponse.json({ error: CLOSED_MSG }, { status: 410 });
    }

    const phone = String(body.phone ?? '').replace(/\s|-/g, '');
    const note = typeof body.note === 'string' ? body.note.trim() : '';
    if (!/^01[3-9]\d{8}$/.test(phone)) {
      return NextResponse.json({ error: 'সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)' }, { status: 400 });
    }
    if (note.length > 500) {
      return NextResponse.json({ error: 'পরিচিতি/কারণ ৫০০ অক্ষরের মধ্যে লিখুন' }, { status: 400 });
    }

    await connectDB();
    const current = await getCurrentUser();
    let name = '';
    let email = '';
    let passwordHash = '';

    // লিঙ্ক দখলের আগে সব যাচাই — যাতে ভুল ইনপুটে লিঙ্ক নষ্ট না হয়
    if (current) {
      if (current.role === 'admin') {
        return NextResponse.json({ error: 'আপনি ইতিমধ্যে অ্যাডমিন।' }, { status: 409 });
      }
      if (current.adminStatus === 'pending') {
        return NextResponse.json({ error: 'আপনার অ্যাডমিন আবেদন ইতিমধ্যে পর্যালোচনায় আছে।' }, { status: 409 });
      }
    } else {
      const rawName = typeof body.name === 'string' ? body.name.trim() : '';
      const rawEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const password = typeof body.password === 'string' ? body.password : '';
      if (rawName.length < 2 || rawName.length > 100) {
        return NextResponse.json({ error: 'সঠিক নাম দিন (কমপক্ষে ২ অক্ষর)' }, { status: 400 });
      }
      if (!EMAIL_RE.test(rawEmail)) {
        return NextResponse.json({ error: 'সঠিক ইমেইল ঠিকানা দিন' }, { status: 400 });
      }
      if (password.length < 8 || password.length > 200) {
        return NextResponse.json({ error: 'পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে' }, { status: 400 });
      }
      if (await User.exists({ email: rawEmail })) {
        return NextResponse.json(
          { error: 'এই ইমেইলে আগেই অ্যাকাউন্ট আছে। লগইন করে তারপর আবেদন করুন।', needLogin: true },
          { status: 409 }
        );
      }
      name = rawName;
      email = rawEmail;
      passwordHash = await bcrypt.hash(password, 12);
    }

    // লিঙ্ক দখল (atomic) — এখানেই অটো বন্ধ হয়
    const link = await consumeAdminRegToken(token);
    if (!link) {
      return NextResponse.json({ error: CLOSED_MSG }, { status: 410 });
    }

    const now = new Date();
    const application = { phone, note: note || undefined };
    let applicant: IUser;
    try {
      if (current) {
        current.adminStatus = 'pending';
        current.adminApplication = application;
        current.adminAppliedAt = now;
        current.adminReviewedAt = undefined;
        await current.save();
        applicant = current;
      } else {
        applicant = await User.create({
          name,
          email,
          passwordHash,
          referralCode: generateReferralCode(name),
          isSubscribed: true,
          adminStatus: 'pending',
          adminApplication: application,
          adminAppliedAt: now,
        });
      }
    } catch (err) {
      // অ্যাকাউন্ট তৈরি ব্যর্থ — লিঙ্ক আবার চালু করে দিই
      await restoreAdminRegLink(link);
      throw err;
    }

    await logAdminAction({
      action: 'registered',
      actor: applicant,
      target: applicant,
      note: `লিঙ্ক চালু করেছিলেন: ${link.openedBy}`,
      ip,
    });

    after(async () => {
      try {
        const to = await getAdminEmails();
        if (to.length === 0) return;
        const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, '');
        await sendAdminNotification({
          to,
          subject: `নতুন অ্যাডমিন আবেদন: ${applicant.name}`,
          message: `${applicant.name} (${applicant.email}) অ্যাডমিন হিসেবে আবেদন করেছেন। রেজিস্ট্রেশন লিঙ্কটি স্বয়ংক্রিয়ভাবে বন্ধ হয়ে গেছে। অনুগ্রহ করে পর্যালোচনা করুন।`,
          url: `${siteUrl}/bn/dashboard/admin/admins`,
        });
      } catch (err) {
        console.error('⚠️ Admin-register notify error:', err);
      }
    });

    return NextResponse.json({
      success: true,
      createdAccount: !current,
      message: 'আপনার আবেদন জমা হয়েছে। বর্তমান অ্যাডমিনদের কেউ অনুমোদন দিলে ইমেইলে জানানো হবে।',
    });
  } catch (err) {
    console.error('❌ Admin register error:', err);
    return NextResponse.json({ error: 'সার্ভারে ত্রুটি হয়েছে। আবার চেষ্টা করুন।' }, { status: 500 });
  }
}
