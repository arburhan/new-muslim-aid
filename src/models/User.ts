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
