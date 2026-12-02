import { Schema, Document, Model, Types } from 'mongoose';
import { defineModel } from '@/lib/model';

/**
 * অ্যাডমিন সংক্রান্ত সব কাজের স্থায়ী লগ — কে কাকে যুক্ত/বাতিল/অপসারণ করেছেন, কে লিঙ্ক চালু/বন্ধ করেছেন।
 * নাম/ইমেইল snapshot হিসেবে রাখা হয়, যাতে পরে অ্যাকাউন্ট বদলালেও লগ ঠিক থাকে।
 * এই কালেকশনে মুছে ফেলার কোনো API নেই — ইচ্ছাকৃতভাবে।
 */
export type AdminLogAction =
  | 'link_opened' // রেজিস্ট্রেশন লিঙ্ক চালু
  | 'link_closed' // রেজিস্ট্রেশন লিঙ্ক হাতে বন্ধ
  | 'registered' // কেউ লিঙ্ক দিয়ে আবেদন করলেন (লিঙ্ক অটো বন্ধ)
  | 'approved'
  | 'rejected'
  | 'removed';

export interface AdminLogPerson {
  userId?: Types.ObjectId;
  name: string;
  email: string;
}

export interface IAdminLog extends Document {
  action: AdminLogAction;
  actor: AdminLogPerson;
  target?: AdminLogPerson;
  note?: string;
  ip?: string;
  createdAt: Date;
}

const PersonSchema = new Schema<AdminLogPerson>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User' },
    name: { type: String, default: '' },
    email: { type: String, default: '' },
  },
  { _id: false }
);

const AdminLogSchema = new Schema<IAdminLog>(
  {
    action: {
      type: String,
      enum: ['link_opened', 'link_closed', 'registered', 'approved', 'rejected', 'removed'],
      required: true,
    },
    actor: { type: PersonSchema, required: true },
    target: { type: PersonSchema, default: undefined },
    note: { type: String, maxlength: 500, default: undefined },
    ip: { type: String, default: undefined },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

AdminLogSchema.index({ createdAt: -1 });

const AdminLog: Model<IAdminLog> = defineModel<IAdminLog>('AdminLog', AdminLogSchema);

export default AdminLog;
