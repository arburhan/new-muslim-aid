import { Schema, Document, Model, Types } from 'mongoose';
import { defineModel } from '@/lib/model';

/**
 * স্বেচ্ছাসেবকদের লেখা ব্লগ পোস্ট।
 * status flow: draft → pending (রিভিউর জন্য জমা) → approved (প্রকাশিত) / rejected
 * approved পোস্ট লেখক আবার edit করলে আবার pending এ যায়।
 */
export type BlogStatus = 'draft' | 'pending' | 'approved' | 'rejected';

export interface IBlogPost extends Document {
  title: string;
  slug: string;
  excerpt: string;
  /** কভার ছবি (থাম্বনেইল) — Vercel Blob URL; না থাকলে ফাঁকা */
  thumbnail: string;
  content: string;
  author: Types.ObjectId;
  authorName: string;
  status: BlogStatus;
  reviewNote: string;
  submittedAt?: Date;
  publishedAt?: Date;
  reviewedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const BlogPostSchema = new Schema<IBlogPost>(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    slug: { type: String, required: true, unique: true, trim: true },
    excerpt: { type: String, default: '', trim: true, maxlength: 300 },
    thumbnail: { type: String, default: '', trim: true, maxlength: 500 },
    content: { type: String, required: true },
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    authorName: { type: String, default: '', trim: true },
    status: {
      type: String,
      enum: ['draft', 'pending', 'approved', 'rejected'],
      default: 'draft',
    },
    reviewNote: { type: String, default: '', maxlength: 1000 },
    submittedAt: { type: Date, default: undefined },
    publishedAt: { type: Date, default: undefined },
    reviewedAt: { type: Date, default: undefined },
  },
  { timestamps: true }
);

BlogPostSchema.index({ status: 1, publishedAt: -1 });
BlogPostSchema.index({ author: 1, updatedAt: -1 });

const BlogPost: Model<IBlogPost> =
  defineModel<IBlogPost>('BlogPost', BlogPostSchema);

export default BlogPost;
