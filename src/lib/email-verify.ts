import crypto from 'crypto';
import type { IUser } from '@/models/User';
import { sendVerificationEmail } from '@/lib/email';

/**
 * ইমেইল যাচাই।
 * স্বেচ্ছাসেবক রেজিস্ট্রেশনে নতুন অ্যাকাউন্ট সাথে সাথে login হয়ে যায়, কিন্তু
 * ২ দিনের মধ্যে ইমেইল যাচাই না করলে ড্যাশবোর্ড ও ব্লগ লেখা বন্ধ থাকে — যাচাই করলেই আবার চালু।
 * পুরনো / দাতা / admin অ্যাকাউন্টে emailVerifyDeadline নেই, তাই তাদের কিছু বদলায় না।
 */

export const VERIFY_GRACE_MS = 2 * 24 * 60 * 60 * 1000; // ২ দিন
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // লিংক ৭ দিন বৈধ — দেরিতে খুললেও যাচাই হয়ে অ্যাক্সেস ফেরে

export type EmailVerifyState = 'verified' | 'grace' | 'locked';

type VerifyFields = Pick<IUser, 'emailVerifiedAt' | 'emailVerifyDeadline'>;

export function emailVerifyState(user: VerifyFields | null | undefined): EmailVerifyState {
  if (!user || user.emailVerifiedAt || !user.emailVerifyDeadline) return 'verified';
  return new Date(user.emailVerifyDeadline).getTime() > Date.now() ? 'grace' : 'locked';
}

export const isEmailLocked = (user: VerifyFields | null | undefined) => emailVerifyState(user) === 'locked';

export function hashVerifyToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/** নতুন token বানিয়ে user এ hash বসায় (save করা caller এর দায়িত্ব); আসল token ফেরত দেয় */
export function issueVerifyToken(user: IUser): string {
  const token = crypto.randomBytes(32).toString('hex');
  user.emailVerifyTokenHash = hashVerifyToken(token);
  user.emailVerifyTokenExpiry = new Date(Date.now() + TOKEN_TTL_MS);
  return token;
}

export function verifyUrl(token: string): string {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, '');
  return `${siteUrl}/bn/auth/verify-email?token=${token}`;
}

/** token তৈরি + save + ইমেইল পাঠানো */
export async function sendNewVerifyEmail(user: IUser): Promise<boolean> {
  const token = issueVerifyToken(user);
  await user.save();
  return sendVerificationEmail({
    name: user.name,
    email: user.email,
    url: verifyUrl(token),
    deadline: user.emailVerifyDeadline,
  });
}
