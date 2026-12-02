import crypto from 'crypto';
import connectDB from '@/lib/mongodb';
import SiteSetting from '@/models/SiteSetting';
import AdminLog, { type AdminLogAction } from '@/models/AdminLog';
import type { IUser } from '@/models/User';

/**
 * অ্যাডমিন রেজিস্ট্রেশন লিঙ্ক।
 * - admin চালু করলে একটি গোপন token তৈরি হয় → লিঙ্ক `/bn/admin-register?token=...`
 * - একজন আবেদন করলেই লিঙ্ক অটো বন্ধ (token মুছে যায়) — আবার চালু করলে নতুন token।
 * SiteSetting এ key `adminRegistration`, value `{ token, openedAt, openedBy }` অথবা null (বন্ধ)।
 */
const KEY = 'adminRegistration';

export interface AdminRegLink {
  token: string;
  openedAt: string;
  openedBy: string;
}

function isLink(v: unknown): v is AdminRegLink {
  return Boolean(v && typeof v === 'object' && typeof (v as AdminRegLink).token === 'string');
}

/** বর্তমান লিঙ্ক (বন্ধ থাকলে null) */
export async function getAdminRegLink(): Promise<AdminRegLink | null> {
  await connectDB();
  const doc = await SiteSetting.findOne({ key: KEY }).lean<{ value: unknown }>();
  return isLink(doc?.value) ? doc.value : null;
}

/** token টি এখন বৈধ কি না (শুধু দেখা — দখল নয়) */
export async function isAdminRegTokenValid(token: string): Promise<boolean> {
  if (!token) return false;
  const link = await getAdminRegLink();
  return Boolean(link && safeEqual(link.token, token));
}

/** নতুন token দিয়ে লিঙ্ক চালু (আগের লিঙ্ক থাকলে সেটা বাতিল হয়ে যায়) */
export async function openAdminRegLink(actor: IUser): Promise<AdminRegLink> {
  await connectDB();
  const link: AdminRegLink = {
    token: crypto.randomBytes(24).toString('hex'),
    openedAt: new Date().toISOString(),
    openedBy: actor.name,
  };
  await SiteSetting.updateOne({ key: KEY }, { $set: { value: link } }, { upsert: true });
  return link;
}

/** লিঙ্ক বন্ধ */
export async function closeAdminRegLink(): Promise<void> {
  await connectDB();
  await SiteSetting.updateOne({ key: KEY }, { $set: { value: null } }, { upsert: true });
}

/**
 * token দখল — atomic: একই সাথে দুজন জমা দিলেও শুধু একজন সফল হবেন।
 * সফল হলে পুরনো লিঙ্ক রিটার্ন করে (পরে কোনো ত্রুটি হলে restore করার জন্য), না হলে null।
 */
export async function consumeAdminRegToken(token: string): Promise<AdminRegLink | null> {
  if (!/^[a-f0-9]{48}$/.test(token)) return null;
  await connectDB();
  const before = await SiteSetting.findOneAndUpdate(
    { key: KEY, 'value.token': token },
    { $set: { value: null } },
    { returnDocument: 'before' }
  ).lean<{ value: unknown }>();
  return isLink(before?.value) ? before.value : null;
}

/** দখলের পরে অ্যাকাউন্ট তৈরিতে ত্রুটি হলে লিঙ্ক আগের অবস্থায় ফেরত (এর মধ্যে কেউ নতুন লিঙ্ক না খুলে থাকলে) */
export async function restoreAdminRegLink(link: AdminRegLink): Promise<void> {
  await connectDB();
  await SiteSetting.updateOne({ key: KEY, value: null }, { $set: { value: link } });
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}

type Person = Pick<IUser, '_id' | 'name' | 'email'>;

const snap = (u: Person) => ({ userId: u._id, name: u.name, email: u.email });

/** লগ লেখা — ব্যর্থ হলেও মূল কাজ আটকাবে না, তবে console এ ত্রুটি থাকবে */
export async function logAdminAction(params: {
  action: AdminLogAction;
  actor: Person;
  target?: Person;
  note?: string;
  ip?: string;
}): Promise<void> {
  try {
    await connectDB();
    await AdminLog.create({
      action: params.action,
      actor: snap(params.actor),
      target: params.target ? snap(params.target) : undefined,
      note: params.note?.slice(0, 500),
      ip: params.ip,
    });
  } catch (err) {
    console.error('❌ AdminLog write error:', err);
  }
}
