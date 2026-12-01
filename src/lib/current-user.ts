import { auth } from '@/auth';
import connectDB from '@/lib/mongodb';
import User, { type IUser } from '@/models/User';
import { isEmailLocked } from '@/lib/email-verify';

/**
 * বর্তমান login করা ইউজারকে DB থেকে আনে।
 * JWT এ volunteerStatus থাকে না (admin approve করলে পুরনো token stale হয়ে যেত),
 * তাই permission এর জন্য সবসময় DB দেখা হয়।
 */
export async function getCurrentUser(): Promise<IUser | null> {
  let session = null;
  try {
    session = await auth();
  } catch {
    return null; // stale cookie
  }
  const id = (session?.user as { id?: string } | undefined)?.id;
  if (!id) return null;
  await connectDB();
  return User.findById(id);
}

/** ব্লগ লিখতে পারবেন: অনুমোদিত স্বেচ্ছাসেবক বা admin — ইমেইল যাচাইয়ের সময় পেরিয়ে গেলে নয় */
export function canWriteBlog(
  user: Pick<IUser, 'role' | 'volunteerStatus' | 'emailVerifiedAt' | 'emailVerifyDeadline'> | null
): boolean {
  if (!user || isEmailLocked(user)) return false;
  return user.role === 'admin' || user.volunteerStatus === 'approved';
}

/** ব্লগ লেখার অনুমতি না থাকলে কারণসহ বার্তা (ইমেইল যাচাই বাকি থাকলে সেটাই জানাই) */
export function blogDeniedMessage(
  user: Pick<IUser, 'emailVerifiedAt' | 'emailVerifyDeadline'> | null,
  fallback = 'শুধু অনুমোদিত স্বেচ্ছাসেবকরা ব্লগ লিখতে পারবেন'
): string {
  return isEmailLocked(user) ? 'আগে আপনার ইমেইল যাচাই করুন। ড্যাশবোর্ড থেকে যাচাই লিংক আবার পাঠাতে পারবেন।' : fallback;
}
