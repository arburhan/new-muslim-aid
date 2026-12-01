import { NextRequest, NextResponse } from 'next/server';
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { getCurrentUser, canWriteBlog, blogDeniedMessage } from '@/lib/current-user';
import { rateLimit } from '@/lib/rate-limit';
import { BLOG_MEDIA, mediaKindOf } from '@/lib/blog-media';

/**
 * ব্লগ এডিটরের ছবি/অডিও/ভিডিও আপলোডের token endpoint (client-direct upload)।
 * শুধু ব্লগ লেখার অনুমতি আছে এমন ইউজার; path `blog/<kind>/...`, ধরন ও সাইজ token এ বাঁধা।
 */
export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!canWriteBlog(user)) {
    return NextResponse.json({ error: blogDeniedMessage(user, 'ব্লগ লেখার অনুমতি নেই') }, { status: 403 });
  }
  if (!rateLimit(`blog-upload:${String(user!._id)}`, 60, 60 * 60 * 1000)) {
    return NextResponse.json({ error: 'অনেকবার আপলোড করা হয়েছে। কিছুক্ষণ পর চেষ্টা করুন।' }, { status: 429 });
  }

  let body: HandleUploadBody;
  try {
    body = (await request.json()) as HandleUploadBody;
  } catch {
    return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  }

  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        const kind = mediaKindOf(pathname);
        if (!kind || !pathname.startsWith(`blog/${kind}/`) || pathname.includes('..')) {
          throw new Error('অনুমোদিত নয়');
        }
        return {
          allowedContentTypes: Object.keys(BLOG_MEDIA[kind].types),
          maximumSizeInBytes: BLOG_MEDIA[kind].maxBytes,
          addRandomSuffix: true,
        };
      },
    });
    return NextResponse.json(result);
  } catch (err) {
    console.error('❌ Blog upload token error:', err);
    return NextResponse.json({ error: 'আপলোড অনুমোদন করা যায়নি' }, { status: 400 });
  }
}
