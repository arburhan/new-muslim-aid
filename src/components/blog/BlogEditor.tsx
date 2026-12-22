'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useLocale } from 'next-intl';
import { ArrowLeftIcon } from '@heroicons/react/24/outline';
import BlogContent from '@/components/blog/BlogContent';
import RichTextEditor from '@/components/blog/RichTextEditor';
import ThumbnailField from '@/components/blog/ThumbnailField';
import { PageHeader } from '@/components/dashboard/DashboardShell';
import { useFeedback } from '@/components/ui/Feedback';
import { BLOG_LIMITS, BLOG_STATUS_LABELS, htmlToText, isHtmlContent, legacyToHtml } from '@/lib/blog-shared';
import { Badge, BLOG_STATUS_TONE, Notice, bn, buttonClass, cardClass, inputClass } from '@/components/dashboard/ui';

/** নতুন লেখা / সম্পাদনা (?id=...) */
export default function BlogEditor() {
  const locale = useLocale();
  const router = useRouter();
  const id = useSearchParams().get('id');

  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [thumbnail, setThumbnail] = useState('');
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
          setThumbnail(data.post.thumbnail || '');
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
        body: JSON.stringify({ title, excerpt, content, thumbnail, submit }),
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
    return (
      <div className="max-w-4xl space-y-4" aria-busy="true" aria-label="লোড হচ্ছে">
        <div className="h-7 w-40 animate-pulse rounded bg-slate-200" />
        <div className={`${cardClass} h-96 animate-pulse`} />
      </div>
    );
  }

  const tooShort = textLength < BLOG_LIMITS.contentMin;

  return (
    <div className="max-w-4xl space-y-4">
      <Link href={`/${locale}/dashboard/user/blogs`} className="inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-500 hover:text-slate-900">
        <ArrowLeftIcon className="h-4 w-4" aria-hidden="true" /> আমার ব্লগ
      </Link>

      <PageHeader
        title={id ? 'লেখা সম্পাদনা' : 'নতুন লেখা'}
        subtitle="খসড়া হিসেবে রাখুন, অথবা রিভিউর জন্য জমা দিন — অ্যাডমিন অনুমোদন দিলে প্রকাশিত হবে।"
        actions={id && <Badge tone={BLOG_STATUS_TONE[status]}>{BLOG_STATUS_LABELS[status]}</Badge>}
      />

      {status === 'approved' && (
        <Notice tone="amber">এই লেখাটি প্রকাশিত। সম্পাদনা করে সংরক্ষণ করলে আবার অনুমোদন না হওয়া পর্যন্ত সাইট থেকে সরে যাবে।</Notice>
      )}
      {status === 'rejected' && reviewNote && (
        <Notice tone="red"><span className="font-semibold">রিভিউ মন্তব্য:</span> {reviewNote}</Notice>
      )}
      {error && <Notice tone="red">{error}</Notice>}

      <div className={`${cardClass} space-y-5 p-5`}>
        <div>
          <label htmlFor="blog-title" className="mb-1.5 block text-sm font-medium text-slate-800">শিরোনাম <span className="text-red-600">*</span></label>
          <input id="blog-title" className={`${inputClass} !py-2.5 !text-base`} value={title} maxLength={BLOG_LIMITS.titleMax}
            onChange={(e) => setTitle(e.target.value)} placeholder="লেখার শিরোনাম" />
        </div>
        <div>
          <label htmlFor="blog-excerpt" className="mb-1.5 block text-sm font-medium text-slate-800">
            সারসংক্ষেপ <span className="text-[13px] font-normal text-slate-500">(ঐচ্ছিক — না দিলে লেখার শুরু থেকে নেওয়া হবে)</span>
          </label>
          <textarea id="blog-excerpt" className={`${inputClass} resize-y`} rows={2} value={excerpt} maxLength={BLOG_LIMITS.excerptMax}
            onChange={(e) => setExcerpt(e.target.value)} />
        </div>
        <ThumbnailField value={thumbnail} onChange={setThumbnail} />
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-sm font-medium text-slate-800">লেখা <span className="text-red-600">*</span></span>
            <button type="button" onClick={() => setPreview((p) => !p)} className={buttonClass('ghost', 'sm')}>
              {preview ? 'সম্পাদনায় ফিরুন' : 'প্রিভিউ দেখুন'}
            </button>
          </div>
          {/* এডিটর লুকিয়ে রাখি (unmount নয়) যাতে undo ইতিহাস হারিয়ে না যায় */}
          {preview && (
            <div className="min-h-60 rounded-lg border border-slate-200 p-5">
              <BlogContent content={content} />
            </div>
          )}
          <div className={preview ? 'hidden' : ''}>
            <RichTextEditor value={content} onChange={setContent} />
          </div>
          <p className={`mt-1.5 text-[13px] ${tooShort ? 'text-amber-700' : 'text-slate-500'}`}>
            {tooShort
              ? `কমপক্ষে ${bn(BLOG_LIMITS.contentMin)} অক্ষর লিখতে হবে — এখন ${bn(textLength)}`
              : `${bn(textLength)} অক্ষর`}
          </p>
        </div>
      </div>

      {/* নিচে স্থির action বার — লম্বা লেখাতেও সংরক্ষণ বাটন হাতের কাছে */}
      <div className={`${cardClass} sticky bottom-3 z-30 flex flex-col-reverse gap-2 p-3 sm:flex-row sm:items-center sm:justify-end`}>
        <Link href={`/${locale}/dashboard/user/blogs`} className={`${buttonClass('ghost', 'lg')} sm:mr-auto`}>বাতিল</Link>
        <button type="button" disabled={saving} onClick={() => save(false)} className={buttonClass('secondary', 'lg')}>
          খসড়া সংরক্ষণ
        </button>
        <button type="button" disabled={saving} onClick={() => save(true)} className={buttonClass('primary', 'lg')}>
          {saving ? 'সংরক্ষণ হচ্ছে...' : 'রিভিউর জন্য জমা দিন'}
        </button>
      </div>
    </div>
  );
}
