import mongoose, { Schema, Document, Model } from 'mongoose';

/**
 * সাইট-ব্যাপী ছোট ছোট সেটিং (key → value)।
 * যেমন: volunteerRegistrationOpen = true/false (admin ড্যাশবোর্ড থেকে চালু/বন্ধ)।
 */
export interface ISiteSetting extends Document {
  key: string;
  value: unknown;
  updatedAt: Date;
}

const SiteSettingSchema = new Schema<ISiteSetting>(
  {
    key: { type: String, required: true, unique: true, trim: true },
    value: { type: Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

const SiteSetting: Model<ISiteSetting> =
  mongoose.models.SiteSetting ||
  mongoose.model<ISiteSetting>('SiteSetting', SiteSettingSchema);

export default SiteSetting;
