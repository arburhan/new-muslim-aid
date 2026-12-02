'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut } from 'next-auth/react';
import {
  ArrowRightOnRectangleIcon,
  Bars3Icon,
  ChartPieIcon,
  DocumentTextIcon,
  GlobeAltIcon,
  HandRaisedIcon,
  HeartIcon,
  HomeIcon,
  NewspaperIcon,
  PencilSquareIcon,
  PlusCircleIcon,
  ShieldCheckIcon,
  UserCircleIcon,
  XMarkIcon,
} from '@heroicons/react/24/outline';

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
  /** লাল/সবুজ সংখ্যা ব্যাজ (অপেক্ষমাণ কাজ) */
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
  /** sidebar এর নিচে অতিরিক্ত লিংক (যেমন অন্য প্যানেলে যাওয়া) */
  switchLink?: { label: string; href: string; icon: NavIcon };
  locale: string;
  children: ReactNode;
}

function isActive(pathname: string, item: NavItem) {
  const path = item.href.split('?')[0];
  return item.exact ? pathname === path : pathname === path || pathname.startsWith(path + '/');
}

export default function DashboardShell({ variant, sections, user, switchLink, locale, children }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const brand =
    variant === 'admin'
      ? { title: 'অ্যাডমিন প্যানেল', icon: ShieldCheckIcon, tone: 'from-gray-900 to-gray-700' }
      : { title: 'আমার ড্যাশবোর্ড', icon: UserCircleIcon, tone: 'from-green-600 to-emerald-600' };

  const initials = user.name.trim().slice(0, 1).toUpperCase() || '?';
  const activeItem = sections.flatMap((s) => s.items).find((i) => isActive(pathname, i));

  const nav = (
    <div className="flex flex-col h-full">
      {/* ব্র্যান্ড */}
      <div className="flex items-center gap-3 px-4 h-16 shrink-0 border-b border-gray-100">
        <div className={`w-9 h-9 rounded-xl bg-linear-to-br ${brand.tone} flex items-center justify-center shadow-sm ring-1 ring-black/5`}>
          <brand.icon className="w-5 h-5 text-white" />
        </div>
        <div className="min-w-0">
          <p className="font-bold text-gray-900 leading-tight truncate">{brand.title}</p>
          <p className="text-[11px] text-gray-500 leading-tight truncate">নিউমুসলিম এইড ফাউন্ডেশন</p>
        </div>
      </div>

      {/* মেনু — জায়গা কম হলে শুধু এই অংশ scroll হবে */}
      <nav aria-label="ড্যাশবোর্ড মেনু" className="flex-1 min-h-0 overflow-y-auto overscroll-contain scrollbar-thin px-3 py-3 space-y-4">
        {sections.map((section, si) => (
          <div key={si}>
            {section.title && (
              <p className="px-3 mb-1 text-[11px] font-semibold tracking-wide text-gray-400">{section.title}</p>
            )}
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = ICONS[item.icon];
                const active = isActive(pathname, item);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? 'page' : undefined}
                      className={`group relative flex items-center gap-3 pl-3 pr-2 py-2 rounded-lg text-sm transition-colors ${
                        active
                          ? 'bg-green-50 text-green-800 font-semibold'
                          : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                      }`}
                    >
                      {active && <span aria-hidden className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-green-600" />}
                      <Icon className={`w-5 h-5 shrink-0 ${active ? 'text-green-600' : 'text-gray-400 group-hover:text-gray-600'}`} />
                      <span className="flex-1 truncate">{item.label}</span>
                      {item.badge ? (
                        <span
                          className={`min-w-5 h-5 px-1.5 rounded-full text-[11px] font-bold tabular-nums flex items-center justify-center ${
                            active ? 'bg-green-600 text-white' : 'bg-red-50 text-red-600 ring-1 ring-red-100'
                          }`}
                        >
                          {item.badge > 99 ? '99+' : item.badge}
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

      {/* নিচের অংশ: অন্য প্যানেল ও সাইটে যাওয়া (পাশাপাশি), তারপর ইউজার + লগআউট */}
      <div className="shrink-0 border-t border-gray-100 p-3 space-y-3 bg-gray-50/60">
        <div className={`grid gap-2 ${switchLink ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {switchLink && (
            <Link
              href={switchLink.href}
              className="flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg bg-white border border-gray-200 text-xs font-medium text-gray-700 hover:border-green-300 hover:text-green-800 transition-colors"
            >
              {(() => {
                const Icon = ICONS[switchLink.icon];
                return <Icon className="w-4 h-4 shrink-0 text-gray-400" />;
              })()}
              <span className="truncate">{switchLink.label}</span>
            </Link>
          )}
          <Link
            href={`/${locale}`}
            className="flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg bg-white border border-gray-200 text-xs font-medium text-gray-700 hover:border-green-300 hover:text-green-800 transition-colors"
          >
            <GlobeAltIcon className="w-4 h-4 shrink-0 text-gray-400" />
            <span className="truncate">ওয়েবসাইট</span>
          </Link>
        </div>
        <div className="flex items-center gap-3 px-1">
          <div className={`w-9 h-9 rounded-full bg-linear-to-br ${brand.tone} text-white text-sm font-bold flex items-center justify-center shrink-0`}>
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-gray-900 truncate" title={user.email}>{user.name}</p>
            <p className="text-[11px] text-gray-500 truncate">{user.roleLabel}</p>
          </div>
          <button
            type="button"
            title="লগআউট"
            aria-label="লগআউট"
            onClick={() => signOut({ callbackUrl: `/${locale}` })}
            className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
          >
            <ArrowRightOnRectangleIcon className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="bg-gray-50 min-h-[calc(100dvh-65px)]">
      <div className="lg:flex">
        {/* ডেস্কটপ sidebar — হেডারের (৬৪px + ১px বর্ডার) ঠিক নিচ থেকে স্ক্রিনের নিচ পর্যন্ত, ফাঁকা জায়গা ছাড়া */}
        <aside className="hidden lg:block w-64 shrink-0 bg-white border-r border-gray-200">
          <div className="sticky top-[65px] h-[calc(100dvh-65px)]">
            {nav}
          </div>
        </aside>

        {/* মোবাইল টপ বার */}
        <div className="lg:hidden flex items-center gap-3 px-4 py-2.5 bg-white border-b border-gray-200">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="p-2 -ml-2 rounded-lg hover:bg-gray-100"
            aria-label="মেনু খুলুন"
          >
            <Bars3Icon className="w-6 h-6 text-gray-700" />
          </button>
          <p className="font-semibold text-gray-900 truncate">{activeItem?.label ?? brand.title}</p>
        </div>

        {/* মোবাইল drawer */}
        {open && (
          <div className="lg:hidden fixed inset-0 z-60">
            <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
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
                className="absolute top-4 right-3 z-10 p-1.5 rounded-lg hover:bg-gray-100"
                aria-label="মেনু বন্ধ করুন"
              >
                <XMarkIcon className="w-5 h-5 text-gray-500" />
              </button>
              {nav}
            </div>
          </div>
        )}

        {/* মূল কনটেন্ট */}
        <div className="flex-1 min-w-0 px-4 py-6 lg:px-8 lg:py-6">
          <div className="max-w-screen-xl mx-auto">{children}</div>
        </div>
      </div>
    </div>
  );
}

/** প্রতিটি পেজের উপরের শিরোনাম অংশ — সব পেজে একই রকম */
export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-6">
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-gray-900">{title}</h1>
        {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
