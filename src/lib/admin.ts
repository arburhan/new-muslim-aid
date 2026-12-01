import { auth } from '@/auth';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';

/**
 * বর্তমান session admin কি না যাচাই করে।
 * admin না হলে null রিটার্ন করে (caller 401/403 দিবে)।
 */
export async function requireAdmin() {
  let session = null;
  try {
    session = await auth();
  } catch {
    return null;
  }
  if (!session?.user) return null;
  const role = (session.user as { role?: string }).role;
  if (role !== 'admin') return null;
  return session;
}

/** সব admin এর ইমেইল — নোটিফিকেশন পাঠানোর জন্য */
export async function getAdminEmails(): Promise<string[]> {
  await connectDB();
  const admins = await User.find({ role: 'admin' }).select('email').lean<{ email: string }[]>();
  return admins.map((a) => a.email).filter(Boolean);
}
