import connectDB from '@/lib/mongodb';
import SiteSetting from '@/models/SiteSetting';

/** সব setting key ও তাদের default মান — DB তে না থাকলে default ব্যবহার হয় */
export const SETTING_DEFAULTS = {
  /** স্বেচ্ছাসেবক রেজিস্ট্রেশন চালু কি না (default চালু — আগে নেভিগেশনের লিঙ্ক সবসময় খোলা ছিল) */
  volunteerRegistrationOpen: true,
} as const;

export type SettingKey = keyof typeof SETTING_DEFAULTS;

export async function getSetting(key: SettingKey): Promise<boolean> {
  await connectDB();
  const doc = await SiteSetting.findOne({ key }).lean<{ value: unknown }>();
  if (!doc || typeof doc.value !== 'boolean') return SETTING_DEFAULTS[key];
  return doc.value;
}

export async function setSetting(key: SettingKey, value: boolean): Promise<void> {
  await connectDB();
  await SiteSetting.updateOne({ key }, { $set: { value } }, { upsert: true });
}

export async function isVolunteerRegistrationOpen(): Promise<boolean> {
  return getSetting('volunteerRegistrationOpen');
}
