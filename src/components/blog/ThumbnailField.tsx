'use client';

import { useRef, useState } from 'react';
import { ArrowPathIcon, ArrowUpTrayIcon, PhotoIcon, TrashIcon } from '@heroicons/react/24/outline';
import BlogThumbnail from '@/components/blog/BlogThumbnail';
import { BLOG_MEDIA, acceptFor } from '@/lib/blog-media';
import { BLOG_THUMBNAIL } from '@/lib/blog-shared';
import { uploadBlogMedia } from '@/lib/blog-upload';
import { bn, buttonClass } from '@/components/dashboard/ui';

/**
 * ব্লগ এডিটরের "থাম্বনেইল (কভার ছবি)" অংশ — লেখার ভেতরের ছবি থেকে আলাদা।
 * ছবি বাছলে বা টেনে ছেড়ে দিলে সরাসরি Vercel Blob-এ আপলোড হয়; value = আপলোড হওয়া ছবির URL (না থাকলে '')।
 * ছবিটি ব্লগ তালিকার কার্ড, পোস্টের উপরে এবং সোশ্যাল মিডিয়ায় শেয়ার করলে দেখায়।
 */
export default function ThumbnailField({ value, onChange }: { value: string; onChange: (url: string) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);

  const maxMb = Math.round(BLOG_MEDIA.image.maxBytes / 1024 / 1024);

  const pick = async (file?: File | null) => {
    if (!file || busy) return;
    setError('');
    if (!file.type.startsWith('image/')) {
      setError('শুধু ছবি ফাইল (JPG, PNG বা WebP) দেওয়া যাবে');
      return;
    }
    setBusy(true);
    try {
      onChange(await uploadBlogMedia('image', file, 'thumb-'));
    } catch (e) {
      // আমাদের নিজস্ব যাচাইয়ের বার্তা বাংলায় থাকে — সেটি দেখাই; লাইব্রেরির ইংরেজি ত্রুটি হলে সাধারণ বার্তা
      const msg = e instanceof Error ? e.message : '';
      setError(/[\u0980-\u09FF]/.test(msg) ? msg : 'ছবি আপলোড করা যায়নি। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const hint = `প্রস্তাবিত আকার ${bn(BLOG_THUMBNAIL.width)}×${bn(BLOG_THUMBNAIL.height)} পিক্সেল · JPG, PNG বা WebP · সর্বোচ্চ ${bn(maxMb)} MB`;

  return (
    <div>
      <div className="mb-1.5 flex flex-wrap items-baseline gap-x-2">
        <span className="text-sm font-medium text-slate-800">থাম্বনেইল (কভার ছবি)</span>
        <span className="text-[13px] text-slate-500">ঐচ্ছিক — ব্লগ তালিকা, পোস্টের উপরে ও শেয়ার করলে দেখাবে</span>
      </div>

      <input ref={inputRef} type="file" accept={acceptFor('image')} className="hidden" onChange={(e) => pick(e.target.files?.[0])} />

      {value ? (
        <div className="flex flex-col gap-4 rounded-lg border border-slate-200 p-3 sm:flex-row sm:items-center">
          <BlogThumbnail src={value} alt="থাম্বনেইলের প্রিভিউ" sizes="320px" className="w-full shrink-0 rounded-md sm:w-72" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-slate-900">থাম্বনেইল যুক্ত হয়েছে</p>
            <p className="mt-0.5 text-[13px] text-slate-500">
              কার্ড ও পোস্টে ছবিটি ঠিক এই অনুপাতেই দেখাবে; বেশি লম্বা বা চওড়া হলে মাঝখান থেকে কেটে মানিয়ে নেওয়া হবে।
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" disabled={busy} onClick={() => inputRef.current?.click()} className={buttonClass('secondary', 'sm')}>
                <ArrowPathIcon className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`} aria-hidden="true" />
                {busy ? 'আপলোড হচ্ছে...' : 'ছবি বদলান'}
              </button>
              <button type="button" disabled={busy} onClick={() => { setError(''); onChange(''); }} className={buttonClass('dangerSoft', 'sm')}>
                <TrashIcon className="h-4 w-4" aria-hidden="true" />
                সরিয়ে ফেলুন
              </button>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => { e.preventDefault(); setDragging(false); pick(e.dataTransfer.files?.[0]); }}
          className={`flex w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-8 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600/30 disabled:opacity-70 ${
            dragging ? 'border-green-600 bg-green-50' : 'border-slate-300 bg-slate-50/60 hover:border-green-600 hover:bg-green-50/50'
          }`}
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-slate-500 shadow-sm ring-1 ring-slate-200">
            {busy ? <ArrowPathIcon className="h-5 w-5 animate-spin" aria-hidden="true" /> : <PhotoIcon className="h-5 w-5" aria-hidden="true" />}
          </span>
          <span className="text-sm font-medium text-slate-800">
            {busy ? 'আপলোড হচ্ছে...' : (
              <>
                <span className="inline-flex items-center gap-1 text-green-700"><ArrowUpTrayIcon className="h-4 w-4" aria-hidden="true" />ছবি বাছুন</span>{' '}
                অথবা এখানে টেনে ছেড়ে দিন
              </>
            )}
          </span>
          <span className="text-[13px] text-slate-500">{hint}</span>
        </button>
      )}

      {value && <p className="mt-1.5 text-[13px] text-slate-500">{hint}</p>}
      {error && <p className="mt-1.5 text-[13px] text-red-600" role="alert">{error}</p>}
    </div>
  );
}
