'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useLocale } from 'next-intl';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import BlogContent from '@/components/blog/BlogContent';
import RichTextEditor from '@/components/blog/RichTextEditor';
import { PageHeader } from '@/components/dashboard/DashboardShell';
import { useFeedback } from '@/components/ui/Feedback';
import { BLOG_LIMITS, BLOG_STATUS_LABELS, htmlToText, isHtmlContent, legacyToHtml } from '@/lib/blog-shared';

const inputBase =
  'w-full px-4 py-3 rounded-xl border border-gray-200 bg-white text-gray-800 focus:border-green-500 focus:ring-2 focus:ring-green-200 outline-none transition-all';

/** নতুন লেখা / সম্পাদনা (?id=...) */
export default function BlogEditor() {
  const locale = useLocale();
  const router = useRouter();
  const id = useSearchParams().get('id');

  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [status, setStatus] = useState<string>('draft');
  const [reviewNote, setReviewNote] = useState('');
  const [loading, setLoading] = useState(Boolean(id));
  const [saving, setSaving] = useState(false);
  const { toast, confirm } = useFeedback();
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/blog/${id}`);
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok) {
          setError(data.error || 'লেখাটি পাওয়া যায়নি');
        } else {
          setTitle(data.post.title || '');
          setExcerpt(data.post.excerpt || '');
          // পুরনো টেক্সট ফরম্যাটের লেখা এডিটরের জন্য HTML এ রূপান্তর
          const c: string = data.post.content || '';
          setContent(c && !isHtmlContent(c) ? legacyToHtml(c) : c);
          setStatus(data.post.status || 'draft');
          setReviewNote(data.post.reviewNote || '');
        }
      } catch {
        if (!cancelled) setError('সার্ভারে সংযোগ ত্রুটি');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const save = async (submit: boolean) => {
    setError('');
    if (submit) {
      const ok = await confirm({ title: 'রিভিউর জন্য জমা দেবেন?', message: 'অ্যাডমিন অনুমোদন দিলে লেখাটি প্রকাশিত হবে।', confirmLabel: 'জমা দিন', cancelLabel: 'ফিরে যান' });
      if (!ok) return;
    }
    setSaving(true);
    try {
      const res = await fetch(id ? `/api/blog/${id}` : '/api/blog', {
        method: id ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, excerpt, content, submit }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'সংরক্ষণ ব্যর্থ হয়েছে');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      toast.success(submit ? 'লেখাটি রিভিউর জন্য জমা হয়েছে' : 'খসড়া সংরক্ষিত হয়েছে');
      router.push(`/${locale}/dashboard/user/blogs`);
    } catch {
      setError('সার্ভারে সংযোগ ত্রুটি। আবার চেষ্টা করুন।');
    } finally {
      setSaving(false);
    }
  };

  const textLength = htmlToText(content).length;

  if (loading) {
    return <div className="p-10 text-center text-gray-400 animate-pulse">লোড হচ্ছে...</div>;
  }

  return (
    <div>
      <div className="max-w-5xl space-y-4">
        <Link href={`/${locale}/dashboard/user/blogs`} className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-green-700">
          <ArrowLeftIcon className="w-4 h-4" /> আমার ব্লগ
        </Link>

        <PageHeader
          title={id ? 'লেখা সম্পাদনা' : 'নতুন লেখা'}
          actions={id && <span className="text-xs px-2.5 py-1 rounded-full bg-gray-100 text-gray-600 font-medium">{BLOG_STATUS_LABELS[status]}</span>}
        />

        {status === 'approved' && (
          <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-2xl p-4 text-sm">
            এই লেখাটি প্রকাশিত। সম্পাদনা করে সংরক্ষণ করলে আবার অনুমোদন না হওয়া পর্যন্ত সাইট থেকে সরে যাবে।
          </div>
        )}
        {status === 'rejected' && reviewNote && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">
            <b>রিভিউ মন্তব্য:</b> {reviewNote}
          </div>
        )}
        {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-2xl p-4 text-sm">{error}</div>}

        <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-800 mb-2">শিরোনাম *</label>
            <input className={inputBase} value={title} maxLength={BLOG_LIMITS.titleMax}
              onChange={(e) => setTitle(e.target.value)} placeholder="লেখার শিরোনাম" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-800 mb-2">
              সারসংক্ষেপ <span className="text-xs text-gray-400 font-normal">(ঐচ্ছিক — না দিলে লেখার শুরু থেকে নেওয়া হবে)</span>
            </label>
            <textarea className={`${inputBase} resize-y`} rows={2} value={excerpt} maxLength={BLOG_LIMITS.excerptMax}
              onChange={(e) => setExcerpt(e.target.value)} />
          </div>
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-semibold text-gray-800">লেখা *</label>
              <button type="button" onClick={() => setPreview((p) => !p)} className="text-xs font-semibold text-green-700 hover:underline">
                {preview ? 'সম্পাদনায় ফিরুন' : 'প্রিভিউ দেখুন'}
              </button>
            </div>
            {/* এডিটর লুকিয়ে রাখি (unmount নয়) যাতে undo ইতিহাস হারিয়ে না যায় */}
            {preview && (
              <div className="rounded-xl border border-gray-200 p-5 min-h-60">
                <BlogContent content={content} />
              </div>
            )}
            <div className={preview ? 'hidden' : ''}>
              <RichTextEditor value={content} onChange={setContent} />
            </div>
            <p className="text-xs text-gray-400 mt-1">
              কমপক্ষে {BLOG_LIMITS.contentMin} অক্ষর লিখতে হবে
              {textLength < BLOG_LIMITS.contentMin && ` — এখন ${textLength}`}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <button type="button" disabled={saving} onClick={() => save(false)}
            className="flex-1 py-3 rounded-xl border-2 border-green-600 text-green-700 font-bold hover:bg-green-50 disabled:opacity-60">
            খসড়া সংরক্ষণ
          </button>
          <button type="button" disabled={saving} onClick={() => save(true)}
            className="flex-1 py-3 rounded-xl bg-linear-to-r from-green-600 to-emerald-600 text-white font-bold hover:shadow-lg disabled:opacity-60">
            {saving ? 'সংরক্ষণ হচ্ছে...' : 'রিভিউর জন্য জমা দিন'}
          </button>
        </div>
      </div>
    </div>
  );
}
