/** client ও server দুই জায়গায় ব্যবহারযোগ্য (node module import নেই) */

/** ব্লগ ইনপুট সীমা (content সীমা = শুধু লেখার অক্ষর, HTML ট্যাগ বাদে) */
export const BLOG_LIMITS = {
  titleMin: 5,
  titleMax: 150,
  excerptMax: 300,
  contentMin: 100,
  contentMax: 50000,
  /** HTML সহ মোট আকার (ট্যাগ/স্টাইল সহ) */
  contentHtmlMax: 400000,
};

export const BLOG_STATUS_LABELS: Record<string, string> = {
  draft: 'খসড়া',
  pending: 'রিভিউর অপেক্ষায়',
  approved: 'প্রকাশিত',
  rejected: 'সংশোধন প্রয়োজন',
};

/** নতুন (rich text) লেখা HTML এ থাকে; পুরনো লেখা সাধারণ টেক্সট */
export function isHtmlContent(content: string): boolean {
  return /^\s*</.test(content);
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' };

/** HTML থেকে সাধারণ টেক্সট — অক্ষর গণনা ও সারসংক্ষেপের জন্য */
export function htmlToText(html: string): string {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, '')
    .replace(/<(br|\/p|\/h[1-6]|\/li|\/blockquote|\/tr|\/div)[^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, e: string) => ENTITIES[e])
    .replace(/\s+/g, ' ')
    .trim();
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** পুরনো টেক্সট ফরম্যাট (## উপশিরোনাম, > উদ্ধৃতি) → HTML, এডিটরে খোলার জন্য */
export function legacyToHtml(content: string): string {
  return content
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean)
    .map((b) => {
      if (b.startsWith('## ')) return `<h2>${esc(b.slice(3))}</h2>`;
      if (b.startsWith('> ')) return `<blockquote><p>${esc(b.replace(/^> ?/gm, '')).replace(/\n/g, '<br>')}</p></blockquote>`;
      return `<p>${esc(b).replace(/\n/g, '<br>')}</p>`;
    })
    .join('');
}
