'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  CheckCircleIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  XCircleIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';

/**
 * ব্রাউজারের alert/confirm/prompt এর বদলে সাইটের নিজস্ব toast ও confirm dialog।
 * ব্যবহার:
 *   const { toast, confirm } = useFeedback();
 *   toast.success('সংরক্ষিত হয়েছে');
 *   const r = await confirm({ title: 'মুছবেন?', tone: 'danger' });  // false অথবা { value }
 *   if (!r) return;
 */

type ToastKind = 'success' | 'error' | 'info';
interface ToastItem {
  id: number;
  kind: ToastKind;
  message: string;
}

export interface ConfirmOptions {
  title: string;
  message?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** danger = লাল বাটন (মুছে ফেলা, অপসারণ, বাতিল) */
  tone?: 'default' | 'danger';
  /** দিলে dialog এ একটি লেখার ঘর থাকবে (যেমন কারণ/মন্তব্য) */
  input?: { label: string; placeholder?: string; required?: boolean; multiline?: boolean; maxLength?: number };
}

type ConfirmResult = false | { value: string };

interface FeedbackApi {
  toast: Record<ToastKind, (message: string) => void>;
  confirm: (opts: ConfirmOptions) => Promise<ConfirmResult>;
}

const FeedbackContext = createContext<FeedbackApi | null>(null);

export function useFeedback(): FeedbackApi {
  const ctx = useContext(FeedbackContext);
  if (!ctx) throw new Error('useFeedback must be used inside <FeedbackProvider>');
  return ctx;
}

const TOAST_STYLE: Record<ToastKind, { icon: typeof CheckCircleIcon; color: string }> = {
  success: { icon: CheckCircleIcon, color: 'text-green-600' },
  error: { icon: XCircleIcon, color: 'text-red-600' },
  info: { icon: InformationCircleIcon, color: 'text-blue-600' },
};

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [dialog, setDialog] = useState<(ConfirmOptions & { resolve: (r: ConfirmResult) => void }) | null>(null);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const push = useCallback(
    (kind: ToastKind, message: string) => {
      const id = nextId.current++;
      setToasts((t) => [...t.slice(-3), { id, kind, message }]); // একসাথে সর্বোচ্চ ৪টি
      setTimeout(() => dismiss(id), kind === 'error' ? 6000 : 4000);
    },
    [dismiss]
  );

  const api = useMemo<FeedbackApi>(
    () => ({
      toast: {
        success: (m) => push('success', m),
        error: (m) => push('error', m),
        info: (m) => push('info', m),
      },
      confirm: (opts) => new Promise<ConfirmResult>((resolve) => setDialog({ ...opts, resolve })),
    }),
    [push]
  );

  const close = (r: ConfirmResult) => {
    dialog?.resolve(r);
    setDialog(null);
  };

  return (
    <FeedbackContext.Provider value={api}>
      {children}

      {/* Toasts — উপরে ডানে (মোবাইলে মাঝখানে) */}
      <div aria-live="polite" className="fixed z-100 top-4 inset-x-4 sm:inset-x-auto sm:right-4 sm:w-96 flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => {
          const { icon: Icon, color } = TOAST_STYLE[t.kind];
          return (
            <div
              key={t.id}
              role={t.kind === 'error' ? 'alert' : 'status'}
              className="pointer-events-auto flex items-start gap-3 bg-white border border-gray-200 shadow-lg rounded-xl px-4 py-3 animate-toast-in"
            >
              <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${color}`} />
              <p className="flex-1 text-sm text-gray-800 leading-relaxed">{t.message}</p>
              <button onClick={() => dismiss(t.id)} aria-label="বন্ধ করুন" className="p-0.5 rounded text-gray-400 hover:text-gray-700">
                <XMarkIcon className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>

      {dialog && <ConfirmDialog key={dialog.title} {...dialog} onClose={close} />}
    </FeedbackContext.Provider>
  );
}

function ConfirmDialog({
  title,
  message,
  confirmLabel = 'নিশ্চিত করুন',
  cancelLabel = 'বাতিল',
  tone = 'default',
  input,
  onClose,
}: ConfirmOptions & { onClose: (r: ConfirmResult) => void }) {
  const [value, setValue] = useState('');
  const confirmRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const danger = tone === 'danger';
  const blocked = Boolean(input?.required && !value.trim());

  // খোলার সময় একবার focus; Esc চাপলে বন্ধ (onClose প্রতি render এ নতুন হয় — তাই ref এ রাখি)
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });
  useEffect(() => {
    (inputRef.current ?? confirmRef.current)?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!blocked) onClose({ value: value.trim() });
  };

  const field = 'w-full px-3 py-2 rounded-lg border border-gray-200 text-sm text-gray-800 focus:border-green-500 focus:ring-2 focus:ring-green-200 outline-none';

  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-gray-900/40 backdrop-blur-[1px]" onClick={() => onClose(false)} />
      <form
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        onSubmit={submit}
        className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 animate-toast-in"
      >
        <div className="flex gap-4">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${danger ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
            {danger ? <ExclamationTriangleIcon className="w-5 h-5" /> : <InformationCircleIcon className="w-5 h-5" />}
          </div>
          <div className="flex-1 min-w-0">
            <h2 id="confirm-title" className="font-bold text-gray-900">{title}</h2>
            {message && <div className="mt-1 text-sm text-gray-600 leading-relaxed">{message}</div>}
            {input && (
              <label className="block mt-4">
                <span className="block text-xs font-semibold text-gray-600 mb-1">
                  {input.label} {input.required && <span className="text-red-500">*</span>}
                </span>
                {input.multiline ? (
                  <textarea ref={inputRef} rows={3} maxLength={input.maxLength} placeholder={input.placeholder} value={value} onChange={(e) => setValue(e.target.value)} className={field} />
                ) : (
                  <input ref={inputRef} maxLength={input.maxLength} placeholder={input.placeholder} value={value} onChange={(e) => setValue(e.target.value)} className={field} />
                )}
              </label>
            )}
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-6">
          <button type="button" onClick={() => onClose(false)} className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-50">
            {cancelLabel}
          </button>
          <button
            ref={confirmRef}
            type="submit"
            disabled={blocked}
            className={`px-4 py-2 rounded-lg text-sm font-bold text-white disabled:opacity-50 ${danger ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'}`}
          >
            {confirmLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
