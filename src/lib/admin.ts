import { auth } from '@/auth';
import connectDB from '@/lib/mongodb';
import User, { type IUser } from '@/models/User';

/**
 * বর্তমান session admin কি না যাচাই করে।
 * JWT এর role এ ভরসা করা হয় না — কোনো admin অপসারিত হলে তার পুরনো token এ তখনো 'admin' থাকে,
 * আর নতুন অনুমোদিত admin এর token এ থাকে 'user'। তাই সবসময় DB থেকে role দেখা হয়।
 * admin না হলে null রিটার্ন করে (caller 401/403 দিবে)।
 */
export async function requireAdmin() {
  const user = await requireAdminUser();
  return user ? { user } : null;
}

/** requireAdmin এর মতোই, কিন্তু DB এর User ডকুমেন্ট রিটার্ন করে (লগে actor হিসেবে লাগে) */
export async function requireAdminUser(): Promise<IUser | null> {
  let session = null;
  try {
    session = await auth();
  } catch {
    return null;
  }
  const id = (session?.user as { id?: string } | undefined)?.id;
  if (!id) return null;
  await connectDB();
  const user = await User.findById(id);
  if (!user || user.role !== 'admin') return null;
  return user;
}

/** সব admin এর ইমেইল — নোটিফিকেশন পাঠানোর জন্য */
export async function getAdminEmails(): Promise<string[]> {
  await connectDB();
  const admins = await User.find({ role: 'admin' }).select('email').lean<{ email: string }[]>();
  return admins.map((a) => a.email).filter(Boolean);
}
