/**
 * ব্লগের HTML পরিষ্কার করা (XSS প্রতিরোধ) — সংরক্ষণের সময় server এ এবং দেখানোর সময়ও (server + browser)।
 *
 * কেন নিজস্ব কোড: আগে isomorphic-dompurify (jsdom) ব্যবহার হতো, যা Vercel-এর server এ লোড হতেই
 * ভেঙে পড়ত — ফলে /api/blog, ব্লগ পোস্টের পেজ ও এডিটর পেজ 500 দিত। এই ফাইলে কোনো বাইরের
 * প্যাকেজ বা DOM লাগে না, তাই server ও browser দুই জায়গায় একইভাবে চলে।
 *
 * পদ্ধতি ("ভেঙে আবার গড়া"): ইনপুটকে টোকেনে ভাগ করে আউটপুট সম্পূর্ণ নতুন করে লেখা হয় —
 *  - লেখা (text) সবসময় escape হয়ে যায়,
 *  - শুধু অনুমোদিত ট্যাগ, এবং প্রতিটি ট্যাগে শুধু অনুমোদিত ও যাচাই করা অ্যাট্রিবিউট আবার লেখা হয়,
 *  - ইনপুটের কোনো অংশ কাঁচা অবস্থায় আউটপুটে যায় না।
 * তাই script, on* handler, javascript: লিংক, অজানা ট্যাগ — কিছুই টিকে থাকে না।
 * iframe শুধু YouTube embed, মিডিয়া src শুধু https।
 *
 * নতুন ট্যাগ/অ্যাট্রিবিউট দরকার হলে (এডিটরে নতুন ফিচার) নিচের তালিকাগুলোতে যোগ করুন।
 */

/** যেসব ট্যাগ আউটপুটে থাকতে পারে (এডিটর এগুলোই তৈরি করে) */
const ALLOWED_TAGS = new Set([
  'p', 'br', 'h2', 'h3', 'h4', 'strong', 'b', 'em', 'i', 'u', 's', 'mark', 'span', 'a', 'code', 'pre',
  'ul', 'ol', 'li', 'blockquote', 'hr', 'img', 'audio', 'video', 'source', 'iframe', 'div',
  'table', 'thead', 'tbody', 'tr', 'th', 'td', 'colgroup', 'col',
]);

/** বন্ধ ট্যাগ নেই এমন ট্যাগ */
const VOID_TAGS = new Set(['br', 'hr', 'img', 'source', 'col']);

/** এই ট্যাগগুলো ভেতরের সবকিছু সহ বাদ (ভেতরের লেখা দেখানোর মতো নয় বা বিপজ্জনক) */
const DROP_WITH_CONTENT = new Set([
  'script', 'style', 'template', 'noscript', 'textarea', 'title', 'xmp', 'svg', 'math', 'object',
  'embed', 'select', 'noembed', 'noframes', 'plaintext', 'head', 'frameset', 'applet',
]);

/** সব ট্যাগে চলে এমন অ্যাট্রিবিউট */
const GLOBAL_ATTRS = new Set(['style', 'title', 'data-text-align']);

/** নির্দিষ্ট ট্যাগের বাড়তি অ্যাট্রিবিউট */
const TAG_ATTRS: Record<string, string[]> = {
  a: ['href'],
  img: ['src', 'alt', 'width', 'height'],
  audio: ['src', 'controls', 'preload'],
  video: ['src', 'controls', 'preload', 'width', 'height'],
  source: ['src'],
  iframe: ['src', 'width', 'height', 'allowfullscreen', 'frameborder', 'allow'],
  div: ['data-youtube-video'],
  mark: ['data-color'],
  td: ['colspan', 'rowspan', 'colwidth'],
  th: ['colspan', 'rowspan', 'colwidth'],
  col: ['width'],
};

// style এ শুধু এই CSS property গুলো রাখা হয়
const ALLOWED_STYLE = new Set(['color', 'background-color', 'text-align', 'font-size', 'min-width', 'width']);
// CSS মানে শুধু নিরীহ অক্ষর — ':' '/' উদ্ধৃতি বা '\' না থাকায় url()/expression লেখা অসম্ভব
const SAFE_CSS_VALUE = /^[a-zA-Z0-9#%.,()\s-]{1,60}$/;

const YOUTUBE_EMBED = /^https:\/\/(www\.)?(youtube\.com|youtube-nocookie\.com)\/embed\/[\w-]{6,20}(\?[\w=&%.-]*)?$/;
const SAFE_LINK = /^(https?:\/\/|mailto:)/i;

const MAX_DEPTH = 60;

const escText = (s: string) => s.replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escAttr = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** লেখার মধ্যের '&': বৈধ entity হলে যেমন আছে তেমন, নাহলে &amp; */
const escAmp = (s: string) => s.replace(/&(?!(#\d{1,7}|#x[0-9a-fA-F]{1,6}|[a-zA-Z][a-zA-Z0-9]{1,31});)/g, '&amp;');

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };

/**
 * অ্যাট্রিবিউটের মানের entity খোলা (যাচাইয়ের আগে) — সংখ্যা-entity ও মৌলিক নামগুলো।
 * অজানা নামের entity লেখা হিসেবেই থেকে যায়; আউটপুটে '&' আবার escape হয় বলে ব্রাউজারও
 * সেটিকে entity হিসেবে খোলে না — অর্থাৎ আমরা যা যাচাই করি, ব্রাউজার হুবহু সেটাই দেখে।
 */
function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-fA-F]{1,6}|#\d{1,7}|[a-zA-Z]{2,6});?/g, (m, e: string) => {
    if (e[0] === '#') {
      const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      if (!Number.isFinite(code) || code <= 0 || code > 0x10ffff) return '';
      try {
        return String.fromCodePoint(code);
      } catch {
        return '';
      }
    }
    return Object.prototype.hasOwnProperty.call(NAMED, e) ? NAMED[e] : m;
  });
}

/** নিয়ন্ত্রণ-অক্ষর ও আগে-পরের ফাঁকা বাদ */
const cleanValue = (s: string) => s.replace(/[\u0000-\u001f\u007f]/g, '').trim();

function cleanStyle(style: string): string {
  return style
    .split(';')
    .map((d) => {
      const i = d.indexOf(':');
      if (i < 0) return '';
      const prop = d.slice(0, i).trim().toLowerCase();
      const val = d.slice(i + 1).trim();
      if (!ALLOWED_STYLE.has(prop) || !SAFE_CSS_VALUE.test(val)) return '';
      if (/url|expression|javascript|var\(|attr\(/i.test(val)) return '';
      return `${prop}: ${val}`;
    })
    .filter(Boolean)
    .join('; ');
}

/** একটি অ্যাট্রিবিউট যাচাই — রাখা গেলে পরিষ্কার মান, নাহলে null */
function cleanAttr(tag: string, name: string, raw: string): string | null {
  const allowed = GLOBAL_ATTRS.has(name) || (TAG_ATTRS[tag]?.includes(name) ?? false);
  if (!allowed) return null;
  const v = cleanValue(decodeEntities(raw));

  switch (name) {
    case 'style': {
      const s = cleanStyle(v);
      return s || null;
    }
    case 'href':
      return SAFE_LINK.test(v) && v.length <= 2000 ? v : null;
    case 'src':
      if (tag === 'iframe') return YOUTUBE_EMBED.test(v) ? v : null;
      return v.startsWith('https://') && v.length <= 2000 ? v : null;
    case 'alt':
    case 'title':
      return v.slice(0, 300);
    case 'width':
    case 'height':
      return /^\d{1,4}(px|%)?$/.test(v) ? v : null;
    case 'colspan':
    case 'rowspan':
      return /^\d{1,3}$/.test(v) ? v : null;
    case 'colwidth':
      return /^[\d,]{1,60}$/.test(v) ? v : null;
    case 'frameborder':
      return /^\d$/.test(v) ? v : null;
    case 'allow':
      return /^[a-zA-Z;\s-]{1,200}$/.test(v) ? v : null;
    case 'preload':
      return ['none', 'metadata', 'auto'].includes(v) ? v : null;
    case 'controls':
    case 'allowfullscreen':
      return ''; // boolean অ্যাট্রিবিউট — মান লাগে না
    case 'data-youtube-video':
      return '';
    case 'data-text-align':
      return ['left', 'center', 'right', 'justify'].includes(v) ? v : null;
    case 'data-color':
      return /^[a-zA-Z0-9#%.,()\s-]{1,40}$/.test(v) ? v : null;
    default:
      return null;
  }
}

/** '<' এর পরের অংশ থেকে ট্যাগের অ্যাট্রিবিউট পড়া; ফেরত: অ্যাট্রিবিউট ও ট্যাগ শেষ হওয়ার অবস্থান ('>' এর পরে) */
function readAttrs(html: string, start: number): { attrs: [string, string][]; end: number } {
  const attrs: [string, string][] = [];
  const n = html.length;
  let i = start;
  while (i < n) {
    // ফাঁকা ও '/' বাদ
    while (i < n && /[\s/]/.test(html[i])) i++;
    if (i >= n) break;
    if (html[i] === '>') return { attrs, end: i + 1 };

    // নাম
    let j = i;
    while (j < n && !/[\s/=>]/.test(html[j])) j++;
    const name = html.slice(i, j).toLowerCase();
    i = j;
    while (i < n && /\s/.test(html[i])) i++;

    let value = '';
    if (html[i] === '=') {
      i++;
      while (i < n && /\s/.test(html[i])) i++;
      const q = html[i];
      if (q === '"' || q === "'") {
        const close = html.indexOf(q, i + 1);
        if (close < 0) {
          // উদ্ধৃতি বন্ধ হয়নি — বাকি সব এই মানের অংশ, ট্যাগ এখানেই শেষ
          value = html.slice(i + 1);
          i = n;
        } else {
          value = html.slice(i + 1, close);
          i = close + 1;
        }
      } else {
        j = i;
        while (j < n && !/[\s>]/.test(html[j])) j++;
        value = html.slice(i, j);
        i = j;
      }
    }
    if (name && attrs.length < 40) attrs.push([name, value]);
  }
  return { attrs, end: n };
}

export function sanitizeBlogHtml(html: string): string {
  if (typeof html !== 'string' || !html) return '';
  const lower = html.toLowerCase();
  const n = html.length;
  const out: string[] = [];
  const stack: string[] = [];
  let i = 0;

  const text = (s: string) => {
    if (s) out.push(escAmp(escText(s)));
  };

  while (i < n) {
    const lt = html.indexOf('<', i);
    if (lt < 0) {
      text(html.slice(i));
      break;
    }
    text(html.slice(i, lt));
    i = lt;

    // মন্তব্য <!-- ... -->
    if (html.startsWith('<!--', i)) {
      const close = html.indexOf('-->', i + 4);
      i = close < 0 ? n : close + 3;
      continue;
    }
    // <!doctype ...>, <?xml ...>
    if (html[i + 1] === '!' || html[i + 1] === '?') {
      const close = html.indexOf('>', i + 2);
      i = close < 0 ? n : close + 1;
      continue;
    }

    // বন্ধ ট্যাগ </name>
    const endTag = /^<\/([a-zA-Z][a-zA-Z0-9]*)/.exec(html.slice(i, i + 40));
    if (endTag) {
      const name = endTag[1].toLowerCase();
      const close = html.indexOf('>', i + endTag[0].length);
      i = close < 0 ? n : close + 1;
      const at = stack.lastIndexOf(name);
      if (at >= 0) {
        // মাঝের খোলা ট্যাগগুলোও ক্রমানুসারে বন্ধ করে দিই
        while (stack.length > at) out.push(`</${stack.pop()}>`);
      }
      continue;
    }

    // শুরুর ট্যাগ <name ...>
    const startTag = /^<([a-zA-Z][a-zA-Z0-9]*)/.exec(html.slice(i, i + 40));
    if (!startTag) {
      // একা '<' — সাধারণ লেখা
      out.push('&lt;');
      i++;
      continue;
    }

    const tag = startTag[1].toLowerCase();
    const { attrs, end } = readAttrs(html, i + startTag[0].length);
    i = end;

    if (DROP_WITH_CONTENT.has(tag)) {
      // মিলে যাওয়া বন্ধ ট্যাগ পর্যন্ত সব বাদ; না পেলে বাকি সবটাই বাদ
      const close = lower.indexOf(`</${tag}`, i);
      if (close < 0) {
        i = n;
      } else {
        const gt = html.indexOf('>', close);
        i = gt < 0 ? n : gt + 1;
      }
      continue;
    }

    if (!ALLOWED_TAGS.has(tag)) continue; // অজানা ট্যাগ বাদ, ভেতরের লেখা থাকবে

    // অ্যাট্রিবিউট — শুধু অনুমোদিত ও যাচাই করা, প্রতিটি নাম একবার
    const seen = new Set<string>();
    let attrText = '';
    let hasHref = false;
    for (const [name, raw] of attrs) {
      if (seen.has(name) || !/^[a-z][a-z0-9-]*$/.test(name)) continue;
      const v = cleanAttr(tag, name, raw);
      if (v === null) continue;
      seen.add(name);
      if (name === 'href') hasHref = true;
      attrText += v === '' ? ` ${name}=""` : ` ${name}="${escAttr(v)}"`;
    }
    // লিংক সবসময় নতুন ট্যাবে, নিরাপদ rel সহ
    if (tag === 'a' && hasHref) attrText += ' target="_blank" rel="noopener noreferrer nofollow"';

    if (tag === 'iframe') {
      // iframe এর ভেতরের কিছুই রাখা হয় না
      out.push(`<iframe${attrText}></iframe>`);
      const close = lower.indexOf('</iframe', i);
      if (close < 0) {
        i = n;
      } else {
        const gt = html.indexOf('>', close);
        i = gt < 0 ? n : gt + 1;
      }
      continue;
    }

    out.push(`<${tag}${attrText}>`);
    if (!VOID_TAGS.has(tag)) {
      if (stack.length >= MAX_DEPTH) {
        // অস্বাভাবিক গভীর নেস্টিং — এই ট্যাগ সাথে সাথে বন্ধ
        out.push(`</${tag}>`);
      } else {
        stack.push(tag);
      }
    }
  }

  // খোলা থেকে যাওয়া ট্যাগ বন্ধ
  while (stack.length) out.push(`</${stack.pop()}>`);
  return out.join('');
}
