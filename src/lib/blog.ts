import crypto from 'crypto';

import { BLOG_LIMITS } from './blog-shared';

export { BLOG_LIMITS, BLOG_STATUS_LABELS } from './blog-shared';

/**
 * URL slug — শুধু ASCII অংশ রাখা হয় (বাংলা শিরোনামে শুধু random অংশ থাকবে),
 * কারণ non-ASCII URL segment এ encoding সমস্যা এড়াতে চাই।
 */
export function makeSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/[\s-]+/g, '-')
    .slice(0, 60)
    .replace(/^-+|-+$/g, '');
  const suffix = crypto.randomBytes(4).toString('hex');
  return base ? `${base}-${suffix}` : `post-${suffix}`;
}

export interface BlogInput {
  title: string;
  excerpt: string;
  content: string;
}

/** লেখকের পাঠানো ব্লগ ইনপুট যাচাই — ঠিক থাকলে clean মান, নাহলে Bangla error */
export function validateBlogInput(raw: unknown): { ok: true; data: BlogInput } | { ok: false; error: string } {
  const r = (raw ?? {}) as Record<string, unknown>;
  const title = typeof r.title === 'string' ? r.title.trim() : '';
  const excerpt = typeof r.excerpt === 'string' ? r.excerpt.trim() : '';
  const content = typeof r.content === 'string' ? r.content.replace(/\r\n/g, '\n').trim() : '';

  if (title.length < BLOG_LIMITS.titleMin || title.length > BLOG_LIMITS.titleMax) {
    return { ok: false, error: `শিরোনাম ${BLOG_LIMITS.titleMin}–${BLOG_LIMITS.titleMax} অক্ষরের মধ্যে হতে হবে` };
  }
  if (excerpt.length > BLOG_LIMITS.excerptMax) {
    return { ok: false, error: `সারসংক্ষেপ সর্বোচ্চ ${BLOG_LIMITS.excerptMax} অক্ষর` };
  }
  if (content.length < BLOG_LIMITS.contentMin) {
    return { ok: false, error: `লেখা কমপক্ষে ${BLOG_LIMITS.contentMin} অক্ষরের হতে হবে` };
  }
  if (content.length > BLOG_LIMITS.contentMax) {
    return { ok: false, error: 'লেখাটি অনেক বড় হয়ে গেছে' };
  }
  return { ok: true, data: { title, excerpt, content } };
}

/** excerpt না দিলে content এর শুরু থেকে বানানো */
export function autoExcerpt(content: string, max = 200): string {
  const plain = content.replace(/^#+\s*/gm, '').replace(/\s+/g, ' ').trim();
  return plain.length > max ? plain.slice(0, max).trimEnd() + '…' : plain;
}
