'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useEditor, EditorContent, type Editor } from '@tiptap/react';
import { Node, mergeAttributes } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import { TextStyle, Color, FontSize } from '@tiptap/extension-text-style';
import Highlight from '@tiptap/extension-highlight';
import TextAlign from '@tiptap/extension-text-align';
import Youtube from '@tiptap/extension-youtube';
import { TableKit } from '@tiptap/extension-table';
import { Placeholder, CharacterCount } from '@tiptap/extensions';
import { upload } from '@vercel/blob/client';
import {
  AlignCenter, AlignJustify, AlignLeft, AlignRight, Baseline, Bold, Code, Columns3, Highlighter,
  Image as ImageIcon, Italic, Link as LinkIcon, List, ListOrdered, LoaderCircle, Minus, Music, Quote,
  Redo2, RemoveFormatting, Rows3, SquareCode, Strikethrough, Table, Trash2, Underline, Undo2, Unlink,
  Video, X, Youtube as YoutubeIcon,
} from 'lucide-react';
import { BLOG_MEDIA, acceptFor, type BlogMediaKind } from '@/lib/blog-media';

/* ---------- অডিও ও ভিডিও node (Tiptap এ বিল্ট-ইন নেই) ---------- */

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    mediaEmbed: {
      setAudio: (src: string) => ReturnType;
      setVideo: (src: string) => ReturnType;
    };
  }
}

const Audio = Node.create({
  name: 'audio',
  group: 'block',
  atom: true,
  draggable: true,
  addAttributes: () => ({ src: { default: null } }),
  parseHTML: () => [{ tag: 'audio[src]' }],
  renderHTML: ({ HTMLAttributes }) => ['audio', mergeAttributes({ controls: 'true', preload: 'metadata' }, HTMLAttributes)],
  addCommands() {
    return {
      setAudio: (src: string) => ({ commands }) => commands.insertContent({ type: this.name, attrs: { src } }),
    };
  },
});

const VideoNode = Node.create({
  name: 'video',
  group: 'block',
  atom: true,
  draggable: true,
  addAttributes: () => ({ src: { default: null } }),
  parseHTML: () => [{ tag: 'video[src]' }],
  renderHTML: ({ HTMLAttributes }) => ['video', mergeAttributes({ controls: 'true', preload: 'metadata' }, HTMLAttributes)],
  addCommands() {
    return {
      setVideo: (src: string) => ({ commands }) => commands.insertContent({ type: this.name, attrs: { src } }),
    };
  },
});

/* ---------- ছবি — প্রস্থ % এ (মোবাইলেও ঠিক থাকে) ---------- */

const IMAGE_SIZES = [
  { label: 'ছোট', width: '25%' },
  { label: 'মাঝারি', width: '50%' },
  { label: 'বড়', width: '75%' },
  { label: 'পূর্ণ প্রস্থ', width: '100%' },
] as const;

/** প্রস্থ style="width: 50%" হিসেবে সংরক্ষিত হয় (sanitizer এ width style অনুমোদিত) */
const BlogImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: null,
        parseHTML: (el) => (/^\d{1,3}%$/.test(el.style.width) ? el.style.width : null),
        renderHTML: (attrs) => (attrs.width ? { style: `width: ${attrs.width}` } : {}),
      },
      height: { default: null, parseHTML: () => null, renderHTML: () => ({}) },
    };
  },
});

/* ---------- রং ---------- */

const TEXT_COLORS = ['#111827', '#4b5563', '#9ca3af', '#dc2626', '#ea580c', '#ca8a04', '#16a34a', '#0d9488', '#2563eb', '#7c3aed', '#db2777', '#92400e'];
const HIGHLIGHTS = ['#fef08a', '#bbf7d0', '#bfdbfe', '#fbcfe8', '#fed7aa', '#e9d5ff', '#e5e7eb'];
const FONT_SIZES = ['14px', '16px', '18px', '20px', '24px', '28px'];

/* ---------- আপলোড ---------- */

async function uploadMedia(kind: BlogMediaKind, file: File): Promise<string> {
  const rule = BLOG_MEDIA[kind];
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (!Object.values(rule.types).some((e) => e.includes(ext))) {
    throw new Error(`এই ধরনের ${rule.label} ফাইল গ্রহণযোগ্য নয়`);
  }
  if (file.size > rule.maxBytes) {
    throw new Error(`${rule.label} সর্বোচ্চ ${Math.round(rule.maxBytes / 1024 / 1024)} MB হতে পারবে`);
  }
  const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-60) || `file.${ext}`;
  const blob = await upload(`blog/${kind}/${safe}`, file, {
    access: 'public',
    handleUploadUrl: '/api/blog/upload',
    multipart: file.size > 5 * 1024 * 1024,
  });
  return blob.url;
}

/* ---------- ছোট UI অংশ ---------- */

function Btn({
  onClick, active, disabled, title, children,
}: { onClick: () => void; active?: boolean; disabled?: boolean; title: string; children: ReactNode }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`h-8 min-w-8 px-1.5 inline-flex items-center justify-center rounded-md text-gray-700 transition-colors disabled:opacity-30 ${
        active ? 'bg-green-100 text-green-800' : 'hover:bg-gray-100'
      }`}
    >
      {children}
    </button>
  );
}

const Sep = () => <span className="w-px h-6 bg-gray-200 mx-1" aria-hidden />;

/** টুলবারের ড্রপডাউন — বাইরে ক্লিক করলে বন্ধ */
function Dropdown({ title, icon, children }: { title: string; icon: ReactNode; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as globalThis.Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);
  return (
    <div className="relative" ref={ref}>
      <Btn title={title} onClick={() => setOpen((o) => !o)} active={open}>
        {icon}
      </Btn>
      {open && (
        <div className="absolute z-30 top-full left-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-xl p-3 min-w-48">
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

type DialogKind = 'link' | 'image' | 'audio' | 'video' | 'youtube' | null;

const DIALOG_TITLE: Record<Exclude<DialogKind, null>, string> = {
  link: 'লিংক যুক্ত করুন',
  image: 'ছবি যুক্ত করুন',
  audio: 'অডিও যুক্ত করুন',
  video: 'ভিডিও যুক্ত করুন',
  youtube: 'YouTube ভিডিও যুক্ত করুন',
};

/** লিংক/মিডিয়া যুক্ত করার ডায়ালগ — ফাইল আপলোড অথবা URL */
function InsertDialog({
  kind, editor, onClose,
}: { kind: Exclude<DialogKind, null>; editor: Editor; onClose: () => void }) {
  const [url, setUrl] = useState(kind === 'link' ? (editor.getAttributes('link').href as string) || '' : '');
  const [alt, setAlt] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const isMedia = kind === 'image' || kind === 'audio' || kind === 'video';

  const insert = (src: string) => {
    const chain = editor.chain().focus();
    if (kind === 'image') chain.setImage({ src, alt: alt.trim() || undefined }).run();
    else if (kind === 'audio') chain.setAudio(src).run();
    else if (kind === 'video') chain.setVideo(src).run();
    else if (kind === 'youtube') chain.setYoutubeVideo({ src }).run();
    onClose();
  };

  const submitUrl = () => {
    setError('');
    const u = url.trim();
    if (kind === 'link') {
      if (!u) {
        editor.chain().focus().extendMarkRange('link').unsetLink().run();
        onClose();
        return;
      }
      const href = /^(https?:|mailto:|tel:)/i.test(u) ? u : `https://${u}`;
      if (editor.state.selection.empty && !editor.isActive('link')) {
        // কিছু সিলেক্ট করা না থাকলে URL টাই লেখা হিসেবে বসাই
        editor.chain().focus().insertContent({ type: 'text', text: u, marks: [{ type: 'link', attrs: { href } }] }).run();
      } else {
        editor.chain().focus().extendMarkRange('link').setLink({ href }).run();
      }
      onClose();
      return;
    }
    if (!/^https:\/\//i.test(u)) {
      setError('https:// দিয়ে শুরু হওয়া সঠিক লিংক দিন');
      return;
    }
    if (kind === 'youtube' && !/(youtube\.com|youtu\.be)\//i.test(u)) {
      setError('সঠিক YouTube লিংক দিন');
      return;
    }
    insert(u);
  };

  const onFile = async (file?: File) => {
    if (!file || !isMedia) return;
    setError('');
    setBusy(true);
    try {
      insert(await uploadMedia(kind, file));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'আপলোড ব্যর্থ হয়েছে');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onMouseDown={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-5" onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-gray-900">{DIALOG_TITLE[kind]}</h3>
          <button type="button" onClick={onClose} className="p-1 rounded-md hover:bg-gray-100" aria-label="বন্ধ করুন">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {isMedia && (
          <>
            <input ref={fileRef} type="file" accept={acceptFor(kind)} className="hidden"
              onChange={(e) => onFile(e.target.files?.[0])} />
            <button
              type="button"
              disabled={busy}
              onClick={() => fileRef.current?.click()}
              className="w-full border-2 border-dashed border-green-300 bg-green-50/50 hover:bg-green-50 rounded-xl py-6 text-sm text-green-800 font-semibold flex flex-col items-center gap-1 disabled:opacity-60"
            >
              {busy ? (
                <><LoaderCircle className="w-6 h-6 animate-spin" /> আপলোড হচ্ছে...</>
              ) : (
                <>
                  কম্পিউটার/মোবাইল থেকে ফাইল বাছাই করুন
                  <span className="text-xs font-normal text-gray-500">
                    সর্বোচ্চ {Math.round(BLOG_MEDIA[kind].maxBytes / 1024 / 1024)} MB
                  </span>
                </>
              )}
            </button>
            <div className="flex items-center gap-3 my-4 text-xs text-gray-400">
              <span className="flex-1 h-px bg-gray-200" /> অথবা লিংক দিন <span className="flex-1 h-px bg-gray-200" />
            </div>
          </>
        )}

        <input
          autoFocus={!isMedia}
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), submitUrl())}
          placeholder={kind === 'youtube' ? 'https://www.youtube.com/watch?v=...' : 'https://...'}
          className="w-full px-3 py-2.5 rounded-xl border border-gray-200 focus:border-green-500 focus:ring-2 focus:ring-green-200 outline-none text-sm"
        />
        {kind === 'image' && (
          <input
            value={alt}
            onChange={(e) => setAlt(e.target.value)}
            placeholder="ছবির বিবরণ (ঐচ্ছিক)"
            className="w-full mt-2 px-3 py-2.5 rounded-xl border border-gray-200 focus:border-green-500 focus:ring-2 focus:ring-green-200 outline-none text-sm"
          />
        )}
        {error && <p className="text-sm text-red-600 mt-2">{error}</p>}

        <div className="flex justify-end gap-2 mt-4">
          {kind === 'link' && editor.isActive('link') && (
            <button type="button" onClick={() => { editor.chain().focus().extendMarkRange('link').unsetLink().run(); onClose(); }}
              className="mr-auto px-3 py-2 text-sm rounded-xl text-red-600 hover:bg-red-50">
              লিংক সরান
            </button>
          )}
          <button type="button" onClick={onClose} className="px-4 py-2 text-sm rounded-xl text-gray-600 hover:bg-gray-100">
            বাতিল
          </button>
          <button type="button" onClick={submitUrl} disabled={busy}
            className="px-4 py-2 text-sm rounded-xl bg-green-600 text-white font-semibold hover:bg-green-700 disabled:opacity-60">
            যুক্ত করুন
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- মূল এডিটর ---------- */

export default function RichTextEditor({
  value, onChange, placeholder = 'এখানে আপনার লেখা শুরু করুন...',
}: { value: string; onChange: (html: string) => void; placeholder?: string }) {
  const [dialog, setDialog] = useState<DialogKind>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const editor = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
        link: {
          openOnClick: false,
          autolink: true,
          defaultProtocol: 'https',
          HTMLAttributes: { target: '_blank', rel: 'noopener noreferrer nofollow' },
        },
      }),
      TextStyle,
      Color,
      FontSize,
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      BlogImage.configure({ allowBase64: false }),
      Audio,
      VideoNode,
      Youtube.configure({ nocookie: true, width: 640, height: 360 }),
      TableKit.configure({ table: { resizable: true } }),
      Placeholder.configure({ placeholder }),
      CharacterCount,
    ],
    content: value,
    editorProps: {
      attributes: { class: 'blog-prose' },
      // কপি করা বা টেনে আনা ছবি সরাসরি আপলোড
      handlePaste: (_view, event) => handleImageFiles(event.clipboardData?.files),
      // ফাইল যেখানে ছাড়া হয়েছে সেখানেই বসাই; এডিটরের ভেতরের drag (moved) এ হাত দিই না
      handleDrop: (view, event, _slice, moved) => {
        if (moved) return false;
        const e = event as DragEvent;
        const pos = view.posAtCoords({ left: e.clientX, top: e.clientY })?.pos;
        return handleImageFiles(e.dataTransfer?.files, pos);
      },
    },
    onUpdate: ({ editor }) => onChange(editor.isEmpty ? '' : editor.getHTML()),
  });

  // paste/drop এর ছবি — editor তৈরির আগে closure এ ref লাগে
  const editorRef = useRef<Editor | null>(null);
  useEffect(() => {
    editorRef.current = editor;
  }, [editor]);

  function handleImageFiles(files?: FileList | null, pos?: number): boolean {
    const images = Array.from(files || []).filter((f) => f.type.startsWith('image/'));
    if (images.length === 0) return false;
    (async () => {
      setUploadError('');
      setUploading(true);
      try {
        const srcs: string[] = [];
        for (const f of images) srcs.push(await uploadMedia('image', f));
        const nodes = srcs.map((src) => ({ type: 'image', attrs: { src } }));
        const ed = editorRef.current;
        if (!ed) return;
        if (pos !== undefined && pos <= ed.state.doc.content.size) ed.chain().focus().insertContentAt(pos, nodes).run();
        else ed.chain().focus().insertContent(nodes).run();
      } catch (e) {
        setUploadError(e instanceof Error ? e.message : 'ছবি আপলোড ব্যর্থ হয়েছে');
      } finally {
        setUploading(false);
      }
    })();
    return true;
  }

  if (!editor) {
    return <div className="rounded-xl border border-gray-200 min-h-105 animate-pulse bg-gray-50" />;
  }

  const heading = editor.isActive('heading', { level: 2 })
    ? 'h2'
    : editor.isActive('heading', { level: 3 })
      ? 'h3'
      : editor.isActive('heading', { level: 4 })
        ? 'h4'
        : 'p';
  const fontSize = (editor.getAttributes('textStyle').fontSize as string) || '';
  const inTable = editor.isActive('table');
  const imageSelected = editor.isActive('image');
  const imageWidth = (editor.getAttributes('image').width as string | null) || '';
  const words = editor.storage.characterCount.words();
  const chars = editor.storage.characterCount.characters();

  return (
    <div className="blog-editor rounded-xl border border-gray-200 bg-white focus-within:border-green-500 focus-within:ring-2 focus-within:ring-green-200 transition-all">
      {/* টুলবার */}
      <div className="sticky top-[65px] z-20 flex flex-wrap items-center gap-0.5 p-1.5 border-b border-gray-200 bg-gray-50/95 backdrop-blur rounded-t-xl">
        <Btn title="আগের অবস্থায় (Ctrl+Z)" onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()}>
          <Undo2 className="w-4 h-4" />
        </Btn>
        <Btn title="পুনরায় (Ctrl+Y)" onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()}>
          <Redo2 className="w-4 h-4" />
        </Btn>
        <Sep />

        <select
          title="লেখার ধরন"
          value={heading}
          onChange={(e) => {
            const v = e.target.value;
            if (v === 'p') editor.chain().focus().setParagraph().run();
            else editor.chain().focus().toggleHeading({ level: Number(v.slice(1)) as 2 | 3 | 4 }).run();
          }}
          className="h-8 rounded-md border border-gray-200 bg-white text-sm px-1.5 text-gray-700"
        >
          <option value="p">সাধারণ লেখা</option>
          <option value="h2">শিরোনাম ১</option>
          <option value="h3">শিরোনাম ২</option>
          <option value="h4">শিরোনাম ৩</option>
        </select>
        <select
          title="অক্ষরের আকার"
          value={fontSize}
          onChange={(e) => {
            const v = e.target.value;
            if (v) editor.chain().focus().setFontSize(v).run();
            else editor.chain().focus().unsetFontSize().run();
          }}
          className="h-8 rounded-md border border-gray-200 bg-white text-sm px-1.5 text-gray-700 ml-1"
        >
          <option value="">আকার</option>
          {FONT_SIZES.map((s) => (
            <option key={s} value={s}>{s.replace('px', '')}</option>
          ))}
        </select>
        <Sep />

        <Btn title="মোটা (Ctrl+B)" active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()}>
          <Bold className="w-4 h-4" />
        </Btn>
        <Btn title="বাঁকা (Ctrl+I)" active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()}>
          <Italic className="w-4 h-4" />
        </Btn>
        <Btn title="নিচে দাগ (Ctrl+U)" active={editor.isActive('underline')} onClick={() => editor.chain().focus().toggleUnderline().run()}>
          <Underline className="w-4 h-4" />
        </Btn>
        <Btn title="কাটা দাগ" active={editor.isActive('strike')} onClick={() => editor.chain().focus().toggleStrike().run()}>
          <Strikethrough className="w-4 h-4" />
        </Btn>
        <Btn title="কোড" active={editor.isActive('code')} onClick={() => editor.chain().focus().toggleCode().run()}>
          <Code className="w-4 h-4" />
        </Btn>

        <Dropdown title="লেখার রং" icon={<Baseline className="w-4 h-4" style={{ color: (editor.getAttributes('textStyle').color as string) || undefined }} />}>
          {(close) => (
            <div>
              <p className="text-xs text-gray-500 mb-2">লেখার রং</p>
              <div className="grid grid-cols-6 gap-1.5">
                {TEXT_COLORS.map((c) => (
                  <button key={c} type="button" title={c} onMouseDown={(e) => e.preventDefault()}
                    onClick={() => { editor.chain().focus().setColor(c).run(); close(); }}
                    className="w-6 h-6 rounded-md border border-black/10 hover:scale-110 transition-transform" style={{ background: c }} />
                ))}
              </div>
              <label className="flex items-center gap-2 mt-3 text-xs text-gray-600 cursor-pointer">
                <input type="color" className="w-7 h-7 p-0 border-0 bg-transparent cursor-pointer"
                  onChange={(e) => editor.chain().focus().setColor(e.target.value).run()} />
                নিজের পছন্দের রং
              </label>
              <button type="button" onClick={() => { editor.chain().focus().unsetColor().run(); close(); }}
                className="mt-2 text-xs text-gray-600 hover:text-red-600">রং মুছুন</button>
            </div>
          )}
        </Dropdown>
        <Dropdown title="হাইলাইট" icon={<Highlighter className="w-4 h-4" />}>
          {(close) => (
            <div>
              <p className="text-xs text-gray-500 mb-2">হাইলাইট</p>
              <div className="flex gap-1.5">
                {HIGHLIGHTS.map((c) => (
                  <button key={c} type="button" title={c} onMouseDown={(e) => e.preventDefault()}
                    onClick={() => { editor.chain().focus().setHighlight({ color: c }).run(); close(); }}
                    className="w-6 h-6 rounded-md border border-black/10 hover:scale-110 transition-transform" style={{ background: c }} />
                ))}
              </div>
              <button type="button" onClick={() => { editor.chain().focus().unsetHighlight().run(); close(); }}
                className="mt-2 text-xs text-gray-600 hover:text-red-600">হাইলাইট মুছুন</button>
            </div>
          )}
        </Dropdown>
        <Sep />

        <Btn title="বামে" active={editor.isActive({ textAlign: 'left' })} onClick={() => editor.chain().focus().setTextAlign('left').run()}>
          <AlignLeft className="w-4 h-4" />
        </Btn>
        <Btn title="মাঝে" active={editor.isActive({ textAlign: 'center' })} onClick={() => editor.chain().focus().setTextAlign('center').run()}>
          <AlignCenter className="w-4 h-4" />
        </Btn>
        <Btn title="ডানে" active={editor.isActive({ textAlign: 'right' })} onClick={() => editor.chain().focus().setTextAlign('right').run()}>
          <AlignRight className="w-4 h-4" />
        </Btn>
        <Btn title="দুই পাশে সমান" active={editor.isActive({ textAlign: 'justify' })} onClick={() => editor.chain().focus().setTextAlign('justify').run()}>
          <AlignJustify className="w-4 h-4" />
        </Btn>
        <Sep />

        <Btn title="বুলেট তালিকা" active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()}>
          <List className="w-4 h-4" />
        </Btn>
        <Btn title="নম্বর তালিকা" active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
          <ListOrdered className="w-4 h-4" />
        </Btn>
        <Btn title="উদ্ধৃতি (আয়াত/হাদিস)" active={editor.isActive('blockquote')} onClick={() => editor.chain().focus().toggleBlockquote().run()}>
          <Quote className="w-4 h-4" />
        </Btn>
        <Btn title="কোড ব্লক" active={editor.isActive('codeBlock')} onClick={() => editor.chain().focus().toggleCodeBlock().run()}>
          <SquareCode className="w-4 h-4" />
        </Btn>
        <Btn title="বিভাজক রেখা" onClick={() => editor.chain().focus().setHorizontalRule().run()}>
          <Minus className="w-4 h-4" />
        </Btn>
        <Sep />

        <Btn title="লিংক" active={editor.isActive('link')} onClick={() => setDialog('link')}>
          <LinkIcon className="w-4 h-4" />
        </Btn>
        {editor.isActive('link') && (
          <Btn title="লিংক সরান" onClick={() => editor.chain().focus().extendMarkRange('link').unsetLink().run()}>
            <Unlink className="w-4 h-4" />
          </Btn>
        )}
        <Btn title="ছবি" onClick={() => setDialog('image')}>
          <ImageIcon className="w-4 h-4" />
        </Btn>
        <Btn title="অডিও" onClick={() => setDialog('audio')}>
          <Music className="w-4 h-4" />
        </Btn>
        <Btn title="ভিডিও" onClick={() => setDialog('video')}>
          <Video className="w-4 h-4" />
        </Btn>
        <Btn title="YouTube ভিডিও" onClick={() => setDialog('youtube')}>
          <YoutubeIcon className="w-4 h-4" />
        </Btn>
        <Btn title="টেবিল" active={inTable}
          onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}>
          <Table className="w-4 h-4" />
        </Btn>
        <Sep />
        <Btn title="ফরম্যাট মুছুন" onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()}>
          <RemoveFormatting className="w-4 h-4" />
        </Btn>

        {/* ছবি সিলেক্ট করা থাকলে আকার বদলানোর অপশন */}
        {imageSelected && (
          <div className="w-full flex flex-wrap items-center gap-1 pt-1.5 mt-1 border-t border-gray-200 text-xs">
            <span className="text-gray-500 mr-1">ছবির আকার:</span>
            {IMAGE_SIZES.map((sz) => (
              <button key={sz.width} type="button" onMouseDown={(e) => e.preventDefault()}
                onClick={() => editor.chain().focus().updateAttributes('image', { width: sz.width }).run()}
                className={`px-2 py-1 rounded-md ${imageWidth === sz.width ? 'bg-green-100 text-green-800 font-semibold' : 'hover:bg-gray-100'}`}>
                {sz.label}
              </button>
            ))}
            <button type="button" onMouseDown={(e) => e.preventDefault()}
              onClick={() => editor.chain().focus().updateAttributes('image', { width: null }).run()}
              className={`px-2 py-1 rounded-md ${!imageWidth ? 'bg-green-100 text-green-800 font-semibold' : 'hover:bg-gray-100'}`}>
              স্বয়ংক্রিয়
            </button>
            <button type="button" onMouseDown={(e) => e.preventDefault()}
              onClick={() => editor.chain().focus().deleteSelection().run()}
              className="px-2 py-1 rounded-md text-red-600 hover:bg-red-50 inline-flex items-center gap-1 ml-auto">
              <Trash2 className="w-3.5 h-3.5" /> ছবি মুছুন
            </button>
          </div>
        )}

        {/* টেবিলের ভেতরে থাকলে অতিরিক্ত অপশন */}
        {inTable && (
          <div className="w-full flex flex-wrap items-center gap-1 pt-1.5 mt-1 border-t border-gray-200 text-xs">
            <span className="text-gray-500 mr-1">টেবিল:</span>
            <button type="button" className="px-2 py-1 rounded-md hover:bg-gray-100 inline-flex items-center gap-1"
              onClick={() => editor.chain().focus().addRowAfter().run()}><Rows3 className="w-3.5 h-3.5" /> সারি যোগ</button>
            <button type="button" className="px-2 py-1 rounded-md hover:bg-gray-100 inline-flex items-center gap-1"
              onClick={() => editor.chain().focus().addColumnAfter().run()}><Columns3 className="w-3.5 h-3.5" /> কলাম যোগ</button>
            <button type="button" className="px-2 py-1 rounded-md hover:bg-gray-100"
              onClick={() => editor.chain().focus().deleteRow().run()}>সারি মুছুন</button>
            <button type="button" className="px-2 py-1 rounded-md hover:bg-gray-100"
              onClick={() => editor.chain().focus().deleteColumn().run()}>কলাম মুছুন</button>
            <button type="button" className="px-2 py-1 rounded-md hover:bg-gray-100"
              onClick={() => editor.chain().focus().toggleHeaderRow().run()}>হেডার সারি</button>
            <button type="button" className="px-2 py-1 rounded-md text-red-600 hover:bg-red-50 inline-flex items-center gap-1"
              onClick={() => editor.chain().focus().deleteTable().run()}><Trash2 className="w-3.5 h-3.5" /> টেবিল মুছুন</button>
          </div>
        )}
      </div>

      <EditorContent editor={editor} />

      <div className="flex items-center justify-between gap-2 px-4 py-2 border-t border-gray-100 text-xs text-gray-400">
        <span>
          {uploading && <span className="inline-flex items-center gap-1 text-green-700"><LoaderCircle className="w-3.5 h-3.5 animate-spin" /> ছবি আপলোড হচ্ছে...</span>}
          {uploadError && <span className="text-red-600">{uploadError}</span>}
        </span>
        <span>{words} শব্দ · {chars} অক্ষর</span>
      </div>

      {dialog && <InsertDialog kind={dialog} editor={editor} onClose={() => setDialog(null)} />}
    </div>
  );
}
