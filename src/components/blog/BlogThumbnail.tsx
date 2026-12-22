import Image from 'next/image';
import { PhotoIcon } from '@heroicons/react/24/outline';
import { BLOG_THUMBNAIL, isBlogImageUrl } from '@/lib/blog-shared';

/**
 * ব্লগের কভার ছবি — সব জায়গায় একই অনুপাতে (১২০০×৬৩০) দেখায়, ছবি যে মাপেরই হোক কেটে মানিয়ে নেয়।
 * ছবি না থাকলে (বা ঠিকানা আমাদের স্টোরের না হলে) placeholder=true হলে হালকা সবুজ নকশা দেখায়,
 * নাহলে কিছুই দেখায় না।
 *
 * sizes: পর্দায় ছবিটি কত চওড়া দেখাবে — ব্রাউজার সেই অনুযায়ী ছোট/বড় ফাইল নামায়।
 */
export default function BlogThumbnail({
  src,
  alt,
  sizes,
  priority = false,
  placeholder = false,
  zoomOnHover = false,
  className = '',
}: {
  src?: string | null;
  alt: string;
  sizes: string;
  /** পেজের প্রধান ছবি হলে true (আগে লোড হয়) */
  priority?: boolean;
  placeholder?: boolean;
  /** কার্ডের উপর মাউস নিলে ছবি সামান্য বড় হয় — মূল কার্ডে `group` class থাকতে হবে */
  zoomOnHover?: boolean;
  className?: string;
}) {
  const ok = isBlogImageUrl(src);
  if (!ok && !placeholder) return null;

  return (
    <div
      className={`relative overflow-hidden bg-gray-100 ${className}`}
      style={{ aspectRatio: `${BLOG_THUMBNAIL.width} / ${BLOG_THUMBNAIL.height}` }}
    >
      {ok ? (
        <>
          <Image
            src={src}
            alt={alt}
            fill
            sizes={sizes}
            priority={priority}
            className={`object-cover ${zoomOnHover ? 'transition-transform duration-500 ease-out group-hover:scale-105' : ''}`}
          />
          {/* কিনারায় খুব হালকা রেখা — সাদা ছবিও যেন কার্ড থেকে আলাদা বোঝা যায় */}
          <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-black/5" aria-hidden="true" />
        </>
      ) : (
        <div
          className="absolute inset-0 flex items-center justify-center bg-linear-to-br from-green-50 via-emerald-50 to-teal-100"
          aria-hidden="true"
        >
          <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/40" />
          <div className="absolute -bottom-10 -left-6 h-28 w-28 rounded-full bg-emerald-200/40" />
          <span className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-white/80 text-green-600 shadow-sm">
            <PhotoIcon className="h-7 w-7" />
          </span>
        </div>
      )}
    </div>
  );
}
