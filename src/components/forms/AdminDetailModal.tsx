'use client';

import { useEffect, useState } from 'react';
import { ArrowTopRightOnSquareIcon, ArrowDownTrayIcon } from '@heroicons/react/24/outline';
import Modal from '@/components/dashboard/Modal';
import { Badge, DetailList, FORM_STATUS, SkeletonRows, buttonClass, inputClass } from '@/components/dashboard/ui';
import type { FieldConfig } from '@/lib/form-configs';

interface Props {
  form: string;
  id: string;
  onClose: () => void;
  onStatusChange: () => void;
}

interface DocData {
  _id: string;
  status: string;
  createdAt: string;
  answers: Record<string, unknown>;
  [key: string]: unknown;
}

const STATUS_OPTIONS = [
  { value: 'new', label: 'নতুন' },
  { value: 'reviewed', label: 'দেখা হয়েছে' },
  { value: 'contacted', label: 'যোগাযোগ হয়েছে' },
  { value: 'archived', label: 'সংরক্ষিত' },
];

export default function AdminDetailModal({ form, id, onClose, onStatusChange }: Props) {
  const [doc, setDoc] = useState<DocData | null>(null);
  const [fields, setFields] = useState<FieldConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [savingStatus, setSavingStatus] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/admin/${form}/${id}`);
        const data = await res.json();
        if (!active) return;
        setDoc(data.doc);
        setFields(data.fields || []);
        setStatus(data.doc?.status || 'new');
      } catch {
        /* empty */
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [form, id]);

  const updateStatus = async (newStatus: string) => {
    setStatus(newStatus);
    setSavingStatus(true);
    try {
      await fetch(`/api/admin/${form}/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      onStatusChange();
    } catch {
      /* empty */
    } finally {
      setSavingStatus(false);
    }
  };

  const isUrl = (v: unknown) => typeof v === 'string' && /^https?:\/\//.test(v);

  const renderValue = (field: FieldConfig, value: unknown) => {
    if (value == null || value === '' || (Array.isArray(value) && value.length === 0)) {
      return <span className="text-slate-300">—</span>;
    }
    if (field.type === 'file' && isUrl(value)) {
      return (
        <a
          href={value as string}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-medium text-green-700 hover:text-green-900"
        >
          ফাইল দেখুন <ArrowTopRightOnSquareIcon className="h-4 w-4" />
        </a>
      );
    }
    if (Array.isArray(value)) {
      return (
        <div className="flex flex-wrap gap-1.5">
          {value.map((v, i) => (
            <Badge key={i} tone="slate" dot={false}>{String(v)}</Badge>
          ))}
        </div>
      );
    }
    return String(value);
  };

  const dataFields = fields.filter((f) => f.type !== 'section');
  const created = doc?.createdAt
    ? new Date(doc.createdAt).toLocaleDateString('bn-BD', { year: 'numeric', month: 'long', day: 'numeric' })
    : '';

  return (
    <Modal
      title="আবেদনের বিস্তারিত"
      subtitle={
        doc && (
          <span className="flex flex-wrap items-center gap-2">
            {created && <span>জমা: {created}</span>}
            {typeof doc.emailSent === 'boolean' && (
              <Badge tone={doc.emailSent ? 'green' : 'red'}>{doc.emailSent ? 'মেইল পাঠানো হয়েছে' : 'মেইল যায়নি'}</Badge>
            )}
          </span>
        )
      }
      onClose={onClose}
      footer={
        doc && (
          <>
            <label htmlFor="app-status" className="text-[13px] font-medium text-slate-600">অবস্থা</label>
            <select
              id="app-status"
              value={status}
              onChange={(e) => updateStatus(e.target.value)}
              disabled={savingStatus}
              className={`${inputClass} !w-auto !py-1.5`}
            >
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            {savingStatus ? (
              <span className="text-xs text-slate-400">সংরক্ষণ হচ্ছে...</span>
            ) : (
              FORM_STATUS[status] && <Badge tone={FORM_STATUS[status].tone}>{FORM_STATUS[status].label}</Badge>
            )}
            <a
              href={`/api/admin/${encodeURIComponent(form)}/${encodeURIComponent(id)}/docx`}
              className={`${buttonClass('primary')} ml-auto`}
            >
              <ArrowDownTrayIcon className="h-4 w-4" />
              Word ডাউনলোড
            </a>
          </>
        )
      }
    >
      {loading ? (
        <SkeletonRows rows={5} />
      ) : !doc ? (
        <p className="py-12 text-center text-sm text-slate-500">তথ্য পাওয়া যায়নি</p>
      ) : (
        <DetailList items={dataFields.map((field) => ({ label: field.label, value: renderValue(field, doc.answers?.[field.name]) }))} />
      )}
    </Modal>
  );
}
