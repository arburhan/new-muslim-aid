/** ব্লগ মিডিয়া আপলোডের নিয়ম — client (এডিটর) ও server (token route) দুই জায়গায় ব্যবহৃত */

export type BlogMediaKind = 'image' | 'audio' | 'video';

export const BLOG_MEDIA: Record<BlogMediaKind, { types: Record<string, string[]>; maxBytes: number; label: string }> = {
  image: {
    types: {
      'image/jpeg': ['jpg', 'jpeg'],
      'image/png': ['png'],
      'image/webp': ['webp'],
      'image/gif': ['gif'],
    },
    maxBytes: 5 * 1024 * 1024,
    label: 'ছবি',
  },
  audio: {
    types: {
      'audio/mpeg': ['mp3'],
      'audio/mp4': ['m4a'],
      'audio/x-m4a': ['m4a'],
      'audio/ogg': ['ogg', 'oga'],
      'audio/wav': ['wav'],
      'audio/x-wav': ['wav'],
      'audio/webm': ['weba'],
    },
    maxBytes: 20 * 1024 * 1024,
    label: 'অডিও',
  },
  video: {
    types: {
      'video/mp4': ['mp4'],
      'video/webm': ['webm'],
    },
    maxBytes: 50 * 1024 * 1024,
    label: 'ভিডিও',
  },
};

/** input[accept] এর জন্য */
export function acceptFor(kind: BlogMediaKind): string {
  const { types } = BLOG_MEDIA[kind];
  return [...Object.keys(types), ...Object.values(types).flat().map((e) => `.${e}`)].join(',');
}

/** ফাইল নাম থেকে kind ও extension যাচাই */
export function mediaKindOf(filename: string): BlogMediaKind | null {
  const ext = (filename.split('.').pop() || '').toLowerCase();
  for (const kind of Object.keys(BLOG_MEDIA) as BlogMediaKind[]) {
    if (Object.values(BLOG_MEDIA[kind].types).some((e) => e.includes(ext))) return kind;
  }
  return null;
}
