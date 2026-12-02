import { Schema, Document, Model } from 'mongoose';
import { defineModel } from '@/lib/model';

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  referralCode: string;
  role: 'user' | 'admin';
  isSubscribed: boolean;
  resetToken?: string;
  resetTokenExpiry?: Date;
  /** স্বেচ্ছাসেবক আবেদনের অবস্থা — 'none' মানে আবেদন করেননি */
  volunteerStatus: 'none' | 'pending' | 'approved' | 'rejected';
  /** volunteerConfig অনুযায়ী আবেদনের উত্তর */
  volunteerProfile?: Record<string, unknown>;
  volunteerAppliedAt?: Date;
  volunteerReviewedAt?: Date;
  /** ইমেইল যাচাইয়ের সময় — শুধু যেসব অ্যাকাউন্টে emailVerifyDeadline আছে তাদের জন্য বাধ্যতামূলক */
  emailVerifiedAt?: Date;
  /** এই সময়ের মধ্যে যাচাই না করলে অ্যাক্সেস বন্ধ (পুরনো অ্যাকাউন্টে থাকে না = যাচাই লাগবে না) */
  emailVerifyDeadline?: Date;
  /** যাচাই লিংকের token এর sha256 hash (আসল token শুধু ইমেইলে থাকে) */
  emailVerifyTokenHash?: string;
  emailVerifyTokenExpiry?: Date;
  /** অ্যাডমিন আবেদনের অবস্থা — 'none' মানে কখনো আবেদন করেননি (DB তে সরাসরি বানানো পুরনো admin ও 'none') */
  adminStatus: 'none' | 'pending' | 'approved' | 'rejected' | 'removed';
  /** অ্যাডমিন আবেদনের তথ্য (মোবাইল, কেন যুক্ত হতে চান) */
  adminApplication?: { phone?: string; note?: string };
  adminAppliedAt?: Date;
  adminReviewedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    referralCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
    isSubscribed: {
      type: Boolean,
      default: true,
    },
    resetToken: {
      type: String,
      default: undefined,
    },
    resetTokenExpiry: {
      type: Date,
      default: undefined,
    },
    volunteerStatus: {
      type: String,
      enum: ['none', 'pending', 'approved', 'rejected'],
      default: 'none',
      index: true,
    },
    volunteerProfile: {
      type: Schema.Types.Mixed,
      default: undefined,
    },
    volunteerAppliedAt: { type: Date, default: undefined },
    volunteerReviewedAt: { type: Date, default: undefined },
    emailVerifiedAt: { type: Date, default: undefined },
    emailVerifyDeadline: { type: Date, default: undefined },
    emailVerifyTokenHash: { type: String, default: undefined, index: { sparse: true } },
    emailVerifyTokenExpiry: { type: Date, default: undefined },
    adminStatus: {
      type: String,
      enum: ['none', 'pending', 'approved', 'rejected', 'removed'],
      default: 'none',
      index: true,
    },
    adminApplication: { type: Schema.Types.Mixed, default: undefined },
    adminAppliedAt: { type: Date, default: undefined },
    adminReviewedAt: { type: Date, default: undefined },
  },
  {
    timestamps: true,
  }
);

// Note: explicit index() calls removed — `unique: true` on the schema fields
// already creates unique indexes automatically.

const User: Model<IUser> =
  defineModel<IUser>('User', UserSchema);

export default User;
