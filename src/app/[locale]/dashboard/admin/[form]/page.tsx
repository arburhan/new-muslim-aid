'use client';

import { useEffect, useState, useCallback, use } from 'react';
import { PageHeader } from '@/components/dashboard/DashboardShell';
import { useRouter } from 'next/navigation';
import {
  ChevronUpDownIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  InboxIcon,
  LockClosedIcon,
} from '@heroicons/react/24/outline';
import AdminDetailModal from '@/components/forms/AdminDetailModal';
import Pagination from '@/components/dashboard/Pagination';
import { Avatar, Badge, Card, EmptyState, FORM_STATUS, SkeletonRows, bn, tableClass } from '@/components/dashboard/ui';

interface Column {
  key: string;
  label: string;
}
interface Row {
  _id: string;
  status: string;
  createdAt: string;
  [key: string]: unknown;
}

export default function AdminFormListPage({
  params,
}: {
  params: Promise<{ form: string }>;
}) {
  const { form } = use(params);
  const router = useRouter();

  const [rows, setRows] = useState<Row[]>([]);
  const [columns, setColumns] = useState<Column[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [sort, setSort] = useState('createdAt');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const fetchRows = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/${form}?sort=${sort}&order=${order}&page=${page}`
      );
      if (res.status === 403) {
        setForbidden(true);
        return;
      }
      const data = await res.json();
      setRows(data.rows || []);
      setColumns(data.columns || []);
      setTotal(data.total || 0);
      setTotalPages(data.totalPages || 1);
    } catch {
      /* empty */
    } finally {
      setLoading(false);
    }
  }, [form, sort, order, page]);

  useEffect(() => {
    fetchRows();
  }, [fetchRows]);

  const toggleSort = (key: string) => {
    if (sort === key) {
      setOrder((o) => (o === 'asc' ? 'desc' : 'asc'));
    } else {
      setSort(key);
      setOrder('asc');
    }
    setPage(1);
  };

  const sortIcon = (key: string) => {
    if (sort !== key) return <ChevronUpDownIcon className="inline h-4 w-4 text-slate-300" />;
    return order === 'asc' ? (
      <ArrowUpIcon className="inline h-3.5 w-3.5 text-green-700" />
    ) : (
      <ArrowDownIcon className="inline h-3.5 w-3.5 text-green-700" />
    );
  };

  const formatDate = (s: string) =>
    new Date(s).toLocaleDateString('bn-BD', { year: 'numeric', month: 'short', day: 'numeric' });

  const isNikah = form === 'nikah-aid';
  const title = isNikah ? 'নিকাহ সহায়তা' : 'জন্মনিবন্ধন সংশোধন';
  const description = isNikah
    ? 'Nikah Aid — পাত্র/পাত্রীর তথ্য ফর্মে জমা পড়া আবেদন'
    : 'নওমুসলিমদের জন্ম নিবন্ধনে নাম পরিবর্তন সহায়তার আবেদন';

  if (forbidden) {
    return (
      <Card>
        <EmptyState icon={LockClosedIcon} title="অনুমতি নেই" hint="এই পেজটি শুধুমাত্র অ্যাডমিনদের জন্য।" />
      </Card>
    );
  }

  // কলামের শিরোনাম — ক্লিক করলে সাজানো বদলায়
  const sortableTh = (key: string, label: string) => (
    <th key={key} scope="col" className={tableClass.th} aria-sort={sort === key ? (order === 'asc' ? 'ascending' : 'descending') : undefined}>
      <button type="button" onClick={() => toggleSort(key)} className="inline-flex items-center gap-1 rounded hover:text-slate-900">
        {label} {sortIcon(key)}
      </button>
    </th>
  );

  return (
    <div>
      <PageHeader title={title} subtitle={`${description} · মোট ${bn(total)} টি`} />

      <Card className="overflow-hidden">
        {loading ? (
          <SkeletonRows rows={6} />
        ) : rows.length === 0 ? (
          <EmptyState icon={InboxIcon} title="কোনো আবেদন পাওয়া যায়নি" hint="নতুন আবেদন জমা পড়লে এখানে দেখা যাবে।" />
        ) : (
          <div className={tableClass.wrap}>
            <table className={tableClass.table}>
              <thead className={tableClass.thead}>
                <tr>
                  <th scope="col" className={`${tableClass.th} w-12`}>#</th>
                  {columns.map((col) => sortableTh(col.key, col.label))}
                  {sortableTh('status', 'অবস্থা')}
                  {sortableTh('createdAt', 'তারিখ')}
                </tr>
              </thead>
              <tbody className={tableClass.tbody}>
                {rows.map((row, idx) => (
                  <tr key={row._id} onClick={() => setSelectedId(row._id)} className={`${tableClass.tr} cursor-pointer`}>
                    <td className={`${tableClass.td} tabular-nums text-slate-400`}>{bn((page - 1) * 20 + idx + 1)}</td>
                    {columns.map((col, ci) =>
                      ci === 0 ? (
                        <td key={col.key} className={tableClass.tdStrong}>
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); setSelectedId(row._id); }}
                            className="flex items-center gap-2.5 text-left hover:text-green-800"
                          >
                            <Avatar name={String(row[col.key] ?? '?')} size="sm" />
                            <span>{String(row[col.key] ?? '—')}</span>
                          </button>
                        </td>
                      ) : (
                        <td key={col.key} className={tableClass.td}>{String(row[col.key] ?? '—')}</td>
                      )
                    )}
                    <td className={tableClass.td}>
                      <Badge tone={FORM_STATUS[row.status]?.tone ?? 'slate'}>{FORM_STATUS[row.status]?.label ?? row.status}</Badge>
                    </td>
                    <td className={`${tableClass.td} whitespace-nowrap`}>{formatDate(row.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} totalPages={totalPages} onChange={setPage} className="border-t border-slate-100 px-5 py-3" />
      </Card>

      {selectedId && (
        <AdminDetailModal
          form={form}
          id={selectedId}
          onClose={() => setSelectedId(null)}
          onStatusChange={() => { fetchRows(); router.refresh(); }}
        />
      )}
    </div>
  );
}
