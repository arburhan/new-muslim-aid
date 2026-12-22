'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { signOut } from 'next-auth/react';
import {
  ArrowRightOnRectangleIcon,
  ArrowTopRightOnSquareIcon,
  Bars3Icon,
  ChartPieIcon,
  ChevronRightIcon,
  DocumentTextIcon,
  HandRaisedIcon,
  HeartIcon,
  HomeIcon,
  NewspaperIcon,
  PencilSquareIcon,
  PlusCircleIcon,
  ShieldCheckIcon,
  UserCircleIcon,
  GlobeAltIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';
import logo from '../../../public/logo.png';
import { Avatar, bn, cx } from '@/components/dashboard/ui';

/* server layout থেকে শুধু serializable ডেটা আসে — আইকন এখানে নাম দিয়ে বাছাই হয় */
const ICONS = {
  overview: ChartPieIcon,
  nikah: HeartIcon,
  birth: DocumentTextIcon,
  volunteer: HandRaisedIcon,
  blog: NewspaperIcon,
  write: PencilSquareIcon,
  new: PlusCircleIcon,
  home: HomeIcon,
  admin: ShieldCheckIcon,
  user: UserCircleIcon,
  site: GlobeAltIcon,
};
export type NavIcon = keyof typeof ICONS;

export interface NavItem {
  label: string;
  href: string;
  icon: NavIcon;
  /** সংখ্যা ব্যাজ (অপেক্ষমাণ কাজ) */
  badge?: number;
  /** true হলে শুধু হুবহু path এ active (overview/home লিংকের জন্য) */
  exact?: boolean;
}

export interface NavSection {
  title?: string;
  items: NavItem[];
}

interface Props {
  variant: 'admin' | 'user';
  sections: NavSection[];
  user: { name: string; email: string; roleLabel: string };
  /** অন্য প্যানেলে যাওয়ার লিংক (অ্যাডমিন ↔ নিজের ড্যাশবোর্ড) */
  switchLink?: { label: string; href: string; icon: NavIcon };
  locale: string;
  children: ReactNode;
}

function isActive(pathname: string, item: NavItem) {
  const path = item.href.split('?')[0];
  return item.exact ? pathname === path : pathname === path || pathname.startsWith(path + '/');
}

/**
 * ড্যাশবোর্ডের কাঠামো: বামে স্থির sidebar, উপরে পাতলা টপবার (কোথায় আছি + দ্রুত লিংক), মাঝে পেজ।
 * এখানে পাবলিক সাইটের হেডার/ফুটার দেখানো হয় না — ওয়েবসাইটে ফেরার লিংক টপবার ও sidebar এ আছে।
 */
export default function DashboardShell({ variant, sections, user, switchLink, locale, children }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const panel = variant === 'admin' ? 'অ্যাডমিন প্যানেল' : 'আমার ড্যাশবোর্ড';
  const activeItem = sections.flatMap((s) => s.items).find((i) => isActive(pathname, i));
  const SwitchIcon = switchLink ? ICONS[switchLink.icon] : null;

  const nav = (
    <div className="flex h-full flex-col">
      {/* ব্র্যান্ড */}
      <Link href={`/${locale}`} className="flex h-14 shrink-0 items-center gap-2.5 border-b border-slate-200 px-4" title="ওয়েবসাইটে যান">
        <Image src={logo} alt="" width={30} height={30} className="rounded-md" />
        <span className="min-w-0 leading-tight">
          <span className="block truncate text-[14px] font-semibold text-slate-900">নিউমুসলিম এইড ফাউন্ডেশন</span>
          <span className="block truncate text-[11.5px] text-slate-500">{panel}</span>
        </span>
      </Link>

      {/* মেনু — জায়গা কম হলে শুধু এই অংশ scroll হবে */}
      <nav aria-label="ড্যাশবোর্ড মেনু" className="scrollbar-thin min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain px-3 py-4">
        {sections.map((section, si) => (
          <div key={si}>
            {section.title && <p className="mb-1.5 px-2.5 text-[11.5px] font-medium text-slate-400">{section.title}</p>}
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = ICONS[item.icon];
                const active = isActive(pathname, item);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      className={cx(
                        'group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-600/30',
                        active ? 'bg-green-50 font-medium text-green-900' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      )}
                    >
                      <Icon className={cx('h-5 w-5 shrink-0', active ? 'text-green-700' : 'text-slate-400 group-hover:text-slate-600')} aria-hidden="true" />
                      <span className="flex-1 truncate">{item.label}</span>
                      {item.badge ? (
                        <span
                          className={cx(
                            'min-w-5 rounded-full px-1.5 text-center text-[11px] font-semibold tabular-nums leading-5',
                            active ? 'bg-green-700 text-white' : 'bg-amber-100 text-amber-800'
                          )}
                          title="অপেক্ষমাণ"
                        >
                          {item.badge > 99 ? '৯৯+' : bn(item.badge)}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* নিচে: অন্য প্যানেল, তারপর ইউজার + লগআউট */}
      <div className="shrink-0 space-y-2 border-t border-slate-200 p-3">
        {switchLink && SwitchIcon && (
          <Link
            href={switchLink.href}
            className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <SwitchIcon className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
            <span className="flex-1 truncate">{switchLink.label}</span>
            <ChevronRightIcon className="h-4 w-4 text-slate-300" aria-hidden="true" />
          </Link>
        )}
        <div className="flex items-center gap-2.5 rounded-lg bg-slate-50 px-2.5 py-2">
          <Avatar name={user.name} />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate text-[13.5px] font-medium text-slate-900" title={user.email}>{user.name}</p>
            <p className="truncate text-[11.5px] text-slate-500">{user.roleLabel}</p>
          </div>
          <button
            type="button"
            title="লগআউট"
            aria-label="লগআউট"
            onClick={() => signOut({ callbackUrl: `/${locale}` })}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
          >
            <ArrowRightOnRectangleIcon className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-slate-50 lg:flex">
      {/* ডেস্কটপ sidebar — পুরো উচ্চতা, scroll করলেও স্থির */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block">
        <div className="sticky top-0 h-dvh">{nav}</div>
      </aside>

      {/* মোবাইল drawer */}
      {open && (
        <div className="fixed inset-0 z-60 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setOpen(false)} />
          {/* কোনো লিংকে ক্লিক করলে drawer বন্ধ */}
          <div
            className="absolute inset-y-0 left-0 w-72 max-w-[85%] bg-white shadow-2xl"
            onClick={(e) => {
              if ((e.target as HTMLElement).closest('a')) setOpen(false);
            }}
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="absolute right-2 top-3 z-10 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              aria-label="মেনু বন্ধ করুন"
            >
              <XMarkIcon className="h-5 w-5" />
            </button>
            {nav}
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* টপবার: কোথায় আছি + ওয়েবসাইটে যাওয়ার লিংক */}
        <header className="sticky top-0 z-40 flex h-14 shrink-0 items-center gap-3 border-b border-slate-200 bg-white/85 px-4 backdrop-blur lg:px-8">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="-ml-1.5 rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
            aria-label="মেনু খুলুন"
          >
            <Bars3Icon className="h-6 w-6" />
          </button>
          <nav aria-label="অবস্থান" className="flex min-w-0 items-center gap-1.5 text-sm">
            <span className="hidden text-slate-500 sm:inline">{panel}</span>
            {activeItem && <ChevronRightIcon className="hidden h-3.5 w-3.5 shrink-0 text-slate-300 sm:block" aria-hidden="true" />}
            <span className="truncate font-medium text-slate-900">{activeItem?.label ?? panel}</span>
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <Link
              href={`/${locale}`}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              <ArrowTopRightOnSquareIcon className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">ওয়েবসাইট দেখুন</span>
            </Link>
            <span className="mx-1 hidden h-5 w-px bg-slate-200 sm:block" aria-hidden="true" />
            <span className="hidden items-center gap-2 sm:flex" title={user.email}>
              <Avatar name={user.name} size="sm" />
              <span className="max-w-32 truncate text-[13px] font-medium text-slate-700">{user.name}</span>
            </span>
          </div>
        </header>

        {/* মূল কনটেন্ট */}
        <div className="flex-1 px-4 py-6 lg:px-8 lg:py-8">
          <div className="mx-auto max-w-6xl">{children}</div>
        </div>
      </div>
    </div>
  );
}

/** প্রতিটি পেজের উপরের শিরোনাম অংশ — সব পেজে একই রকম */
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-[22px] font-semibold leading-tight tracking-tight text-slate-900">{title}</h1>
        {subtitle && <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
