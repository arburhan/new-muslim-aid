import { auth } from '@/auth';
import connectDB from '@/lib/mongodb';
import User, { type IUser } from '@/models/User';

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

/** ব্লগ লিখতে পারবেন: অনুমোদিত স্বেচ্ছাসেবক বা admin */
export function canWriteBlog(user: Pick<IUser, 'role' | 'volunteerStatus'> | null): boolean {
  if (!user) return false;
  return user.role === 'admin' || user.volunteerStatus === 'approved';
}
