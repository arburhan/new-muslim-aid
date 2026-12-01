import DOMPurify from 'isomorphic-dompurify';

/**
 * ব্লগের HTML পরিষ্কার করা (XSS প্রতিরোধ) — সংরক্ষণের সময় server এ এবং দেখানোর সময়ও।
 * শুধু এডিটরের তৈরি ট্যাগ/অ্যাট্রিবিউট রাখা হয়; script, on* handler, javascript: লিংক বাদ।
 * iframe শুধু YouTube embed, মিডিয়া src শুধু https।
 */

const ALLOWED_TAGS = [
  'p', 'br', 'h2', 'h3', 'h4', 'strong', 'b', 'em', 'i', 'u', 's', 'mark', 'span', 'a', 'code', 'pre',
  'ul', 'ol', 'li', 'blockquote', 'hr', 'img', 'audio', 'video', 'source', 'iframe', 'div',
  'table', 'thead', 'tbody', 'tr', 'th', 'td', 'colgroup', 'col',
];

const ALLOWED_ATTR = [
  'href', 'target', 'rel', 'src', 'alt', 'title', 'style', 'controls', 'preload', 'width', 'height',
  'colspan', 'rowspan', 'colwidth', 'data-youtube-video', 'allowfullscreen', 'frameborder', 'allow',
  'data-color', 'data-text-align',
];

// style এ শুধু এই CSS property গুলো রাখা হয়
const ALLOWED_STYLE = new Set(['color', 'background-color', 'text-align', 'font-size', 'min-width', 'width']);

const YOUTUBE_EMBED = /^https:\/\/(www\.)?(youtube\.com|youtube-nocookie\.com)\/embed\/[\w-]{6,20}(\?[\w=&%.-]*)?$/;

let hooksAdded = false;
function addHooks() {
  if (hooksAdded) return;
  hooksAdded = true;

  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    const el = node as Element;
    if (!el.tagName) return;
    const tag = el.tagName.toLowerCase();

    // style — অনুমোদিত property ছাড়া সব বাদ
    const style = el.getAttribute('style');
    if (style !== null) {
      const kept = style
        .split(';')
        .map((d) => d.trim())
        .filter((d) => {
          const [prop, ...rest] = d.split(':');
          const val = rest.join(':').toLowerCase();
          return ALLOWED_STYLE.has(prop?.trim().toLowerCase()) && !/url\(|expression|javascript/.test(val);
        })
        .join('; ');
      if (kept) el.setAttribute('style', kept);
      else el.removeAttribute('style');
    }

    // লিংক সবসময় নতুন ট্যাবে, নিরাপদ rel সহ
    if (tag === 'a' && el.getAttribute('href')) {
      el.setAttribute('target', '_blank');
      el.setAttribute('rel', 'noopener noreferrer nofollow');
    }

    // মিডিয়া — শুধু https
    if (['img', 'audio', 'video', 'source'].includes(tag)) {
      const src = el.getAttribute('src') || '';
      if (!src.startsWith('https://')) el.removeAttribute('src');
    }

    // iframe — শুধু YouTube embed; নাহলে src সরিয়ে দিই (ফাঁকা iframe ক্ষতিকর নয়)
    if (tag === 'iframe') {
      const src = el.getAttribute('src') || '';
      if (!YOUTUBE_EMBED.test(src)) el.removeAttribute('src');
      el.removeAttribute('srcdoc');
    }
  });
}

export function sanitizeBlogHtml(html: string): string {
  addHooks();
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ADD_TAGS: ['iframe'],
    ALLOW_DATA_ATTR: false,
  });
}
