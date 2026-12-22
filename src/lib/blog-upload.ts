import { upload } from '@vercel/blob/client';
import { BLOG_MEDIA, type BlogMediaKind } from '@/lib/blog-media';

/**
 * ব্লগের ছবি/অডিও/ভিডিও সরাসরি ব্রাউজার থেকে Vercel Blob-এ আপলোড (client-only)।
 * ধরন ও সাইজ এখানে আগে যাচাই হয়; আসল সীমা token route (/api/blog/upload) এ বাঁধা।
 * prefix: ফাইলের নামের আগে বসে — থাম্বনেইলের জন্য 'thumb-' (স্টোরে আলাদা করে চেনা যায়)।
 * ফেরত: আপলোড হওয়া ফাইলের পাবলিক URL।
 */
export async function uploadBlogMedia(kind: BlogMediaKind, file: File, prefix = ''): Promise<string> {
  const rule = BLOG_MEDIA[kind];
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (!Object.values(rule.types).some((e) => e.includes(ext))) {
    throw new Error(`এই ধরনের ${rule.label} ফাইল গ্রহণযোগ্য নয়`);
  }
  if (file.size > rule.maxBytes) {
    throw new Error(`${rule.label} সর্বোচ্চ ${Math.round(rule.maxBytes / 1024 / 1024)} MB হতে পারবে`);
  }
  const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-60) || `file.${ext}`;
  const blob = await upload(`blog/${kind}/${prefix}${safe}`, file, {
    access: 'public',
    handleUploadUrl: '/api/blog/upload',
    multipart: file.size > 5 * 1024 * 1024,
  });
  return blob.url;
}
