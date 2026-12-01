'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useSession, signOut } from 'next-auth/react';
import {
  Bars3Icon,
  XMarkIcon,
  PhoneIcon,
  UserPlusIcon,
  ChevronDownIcon,
  UserCircleIcon,
  ArrowRightOnRectangleIcon,
} from '@heroicons/react/24/outline';

import Image from 'next/image';
import { usePathname } from 'next/navigation';

import logo from '../../public/logo.png';


export default function Header() {
  return <HeaderInner />;
}

function HeaderInner() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isAboutDropdownOpen, setIsAboutDropdownOpen] = useState(false);
  const [isAboutMobileOpen, setIsAboutMobileOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const aboutDropdownRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const locale = useLocale();
  const t = useTranslations('navigation');
  const { data: session } = useSession();
  // ড্যাশবোর্ডে লাল হটলাইন বার দেখানো হবে না
  const isDashboard = /^\/[^/]+\/dashboard(\/|$)/.test(usePathname() ?? '');

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
      if (aboutDropdownRef.current && !aboutDropdownRef.current.contains(event.target as Node)) {
        setIsAboutDropdownOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setIsProfileOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const mainNavigation = [
    { name: t('bibaho'), href: `/${locale}/under-development` },
    { name: t('deenShikkha'), href: `/${locale}/deeni-shikkha` },
    { name: t('donation'), href: `/${locale}/donation` },
    { name: t('zakat'), href: `/${locale}/zakat-fund` },
  ];

  const resourcesNavigation = [
    { name: t('entrepreneurs'), href: `/${locale}/under-development` },
    { name: t('newMuslimGuide'), href: `/${locale}/guidelines` },
    { name: t('volunteer'), href: `/${locale}/volunteer` },
    { name: t('blog'), href: `/${locale}/blog` },
    { name: t('projects'), href: `/${locale}/under-development` },
    { name: t('events'), href: `/${locale}/under-development` },
    { name: t('contact'), href: `/${locale}/contact` },
  ];

  const aboutDropdownItems = [
    { name: locale === 'bn' ? 'এক নজরে' : 'At a Glance', href: `/${locale}/about` },
    { name: locale === 'bn' ? 'উপদেষ্টামন্ডলী' : 'Advisors', href: `/${locale}/about/advisors` },
    { name: locale === 'bn' ? 'মিশন ও ভিশন' : 'Mission & Vision', href: `/${locale}/about/mission` },
    { name: locale === 'bn' ? 'কর্মকর্তাবৃন্দ' : 'Officers', href: `/${locale}/about/officers` },
    { name: locale === 'bn' ? 'সাংগঠনিক কাঠামো' : 'Organizational Structure', href: `/${locale}/about/structure` },

    { name: locale === 'bn' ? 'মেন্টরস' : 'Mentors', href: `/${locale}/about/mentors` },
    { name: locale === 'bn' ? 'পরিচালনা পর্ষদ' : 'Board of Directors', href: `/${locale}/about/board` },
  ];

  const allNavigation = [
    ...mainNavigation,
    ...resourcesNavigation,
  ];

  return (
    <header className="bg-white shadow-sm sticky top-0 z-50 border-b border-gray-200">
      {/* Top Emergency Bar - Fixed */}
      {!isDashboard && (
      <div className="bg-linear-to-r from-red-600 to-red-500 text-white py-2.5">
        <div className="container-custom">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center space-x-3">
              <div className="flex items-center space-x-2">
                <div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center">
                  <PhoneIcon className="w-3.5 h-3.5 text-white" />
                </div>
                <div>
                  <span className="font-semibold text-white">
                    {locale === 'bn' ? 'হটলাইন:' : 'Hot Line:'}
                  </span>
                  <span className="ml-2 font-bold text-white">01861886162</span>
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="hidden sm:flex items-center space-x-3">
                <div className="flex items-center space-x-1">
                  <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                  <span className="text-xs font-medium bg-white/20 px-2 py-1 rounded-full text-white">
                    {locale === 'bn' ? '২৪/৭ সেবা' : '24/7 Available'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      )}

      {/* Main Header - Improved */}
      <div className="bg-white">
        <div className="container-custom">
          <div className="flex items-center justify-between h-16">
            {/* Logo - Fixed Colors */}
            <Link href={`/${locale}`} className="flex items-center gap-2.5 group shrink-0">
              <Image src={logo} alt="new muslim aid logo" width={36} height={36} className="rounded-lg shrink-0" />
              <div className="leading-none">
                <h1 className="text-[15px] xl:text-base font-bold leading-tight text-gray-900 whitespace-nowrap transition-colors duration-300 group-hover:text-green-700">
                  {locale === 'bn' ? 'নিউমুসলিম এইড ফাউন্ডেশন' : 'New Muslim Aid Foundation'}
                </h1>
                <p className="mt-0.5 text-[11px] xl:text-[12px] leading-tight text-gray-800 whitespace-nowrap">
                  {locale === 'bn' ? 'সত্যের পথে সহযোগী হই, জান্নাতের পথে এগিয়ে যাই' : 'Let us unite on the path of truth and move forward towards Jannah'}
                </p>
              </div>
            </Link>

            {/* Desktop Navigation - Improved */}
            <nav className="hidden lg:flex items-center space-x-1">
              {/* Main Links */}
              {mainNavigation.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  className="px-1.5 py-2 text-[14px] text-gray-700 hover:text-green-700 font-medium transition-all duration-200 rounded-lg hover:bg-green-50"
                >
                  {item.name}
                </Link>
              ))}

              {/* About Dropdown */}
              <div className="relative" ref={aboutDropdownRef}>
                <button
                  onClick={() => setIsAboutDropdownOpen(!isAboutDropdownOpen)}
                  className="flex items-center px-3 py-2 text-gray-700  text-[14px] hover:text-green-700 font-medium transition-all duration-200 rounded-lg hover:bg-green-50"
                >
                  <span>{t('about')}</span>
                  <ChevronDownIcon className={`w-4 h-4 ml-1 text-gray-700 transition-transform duration-200 ${isAboutDropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {isAboutDropdownOpen && (
                  <div className="absolute top-full left-0 mt-2 w-105 bg-white rounded-xl shadow-xl border border-gray-100 py-3 px-2 z-50">
                    <div className="grid grid-cols-2 gap-1">
                      {aboutDropdownItems.map((item) => (
                        <Link
                          key={item.name}
                          href={item.href}
                          className="block px-3 py-2 text-gray-700 text-[14px] hover:text-green-700 hover:bg-green-50 rounded-lg transition-colors duration-200 text-sm"
                          onClick={() => setIsAboutDropdownOpen(false)}
                        >
                          {item.name}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Resources Dropdown */}
              <div className="relative" ref={dropdownRef}>
                <button
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  className="flex items-center px-3 py-2 text-gray-700 text-[14px] hover:text-green-700 font-medium transition-all duration-200 rounded-lg hover:bg-green-50"
                >
                  <span>{locale === 'bn' ? 'আরও দেখুন' : 'More'}</span>
                  <ChevronDownIcon className={`w-4 h-4 ml-1 text-gray-700 transition-transform duration-200 ${isDropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {isDropdownOpen && (
                  <div className="absolute top-full left-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-gray-100 py-2 z-50">
                    {resourcesNavigation.map((item) => (
                      <Link
                        key={item.name}
                        href={item.href}
                        className="block px-4 py-2 text-gray-700 text-[14px] hover:text-green-700 hover:bg-green-50 transition-colors duration-200"
                        onClick={() => setIsDropdownOpen(false)}
                      >
                        {item.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </nav>

            {/* CTA Button & Mobile Menu - Fixed Colors */}
            <div className="flex items-center gap-2">
              {/* Auth Buttons */}
              {session ? (
                <div className="hidden md:block relative" ref={profileRef}>
                  <button
                    onClick={() => setIsProfileOpen(!isProfileOpen)}
                    className="flex items-center gap-2 text-green-700 bg-green-50 hover:bg-green-100 border border-green-200 px-3 py-2 rounded-lg font-semibold text-sm transition-all"
                  >
                    <UserCircleIcon className="w-4 h-4" />
                    <span className="max-w-20 truncate">{session.user?.name?.split(' ')[0]}</span>
                    <ChevronDownIcon className={`w-3.5 h-3.5 transition-transform duration-200 ${isProfileOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isProfileOpen && (
                    <div className="absolute top-full right-0 mt-2 w-44 bg-white rounded-xl shadow-xl border border-gray-100 py-2 z-50">
                      <Link
                        href={`/${locale}/dashboard/user`}
                        className="flex items-center gap-2 px-4 py-2.5 text-sm text-gray-700 hover:text-green-700 hover:bg-green-50 transition-colors"
                        onClick={() => setIsProfileOpen(false)}
                      >
                        <UserCircleIcon className="w-4 h-4" />
                        ড্যাশবোর্ড
                      </Link>
                      <button
                        onClick={() => { setIsProfileOpen(false); signOut({ callbackUrl: `/${locale}` }); }}
                        className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-red-500 hover:text-red-700 hover:bg-red-50 transition-colors"
                      >
                        <ArrowRightOnRectangleIcon className="w-4 h-4" />
                        লগআউট
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  href={`/${locale}/auth/login`}
                  className="hidden md:flex items-center gap-2 text-green-700 bg-green-50 hover:bg-green-100 border border-green-200 px-3 py-2 rounded-lg font-semibold text-sm transition-all"
                >
                  <UserCircleIcon className="w-4 h-4 text-[14px]" />
                  দাতার লগইন
                </Link>
              )}
              {/* Donate CTA */}
              <a
                href="https://docs.google.com/forms/u/0/d/1SuoAiAINk5s2KauBBPRRyye7sezcKmxh3Jm14ahiDjA/edit?fromCopy=true&ct=2"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden md:flex items-center whitespace-nowrap text-white px-2.5 py-1.5 rounded-lg font-medium text-[13px] transition-all duration-300 shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
                style={{ background: `linear-gradient(135deg, var(--color-islamic-primary), var(--color-islamic-secondary))` }}
              >
                <UserPlusIcon className="w-3.5 h-3.5 mr-1.5 text-white" />
                <span className="text-white">{locale === 'bn' ? 'ইসলাম গ্রহণ কেন জরুরি?' : 'Why accepting Islam is essential?'}</span>
              </a>

              {/* Mobile menu button */}
              <button
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="lg:hidden p-2 rounded-lg hover:bg-gray-100 transition-colors"
              >
                {isMenuOpen ? (
                  <XMarkIcon className="w-6 h-6 text-gray-700" />
                ) : (
                  <Bars3Icon className="w-6 h-6 text-gray-700" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Menu - Improved */}
      {isMenuOpen && (
        <div className="lg:hidden bg-white border-t border-gray-200 shadow-lg max-h-[80vh] overflow-y-auto">
          <div className="container-custom py-4">
            <nav className="space-y-1">
              {allNavigation.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  className="block px-3 py-2 text-gray-700 hover:text-green-700 hover:bg-green-50 rounded-lg font-medium transition-colors"
                  onClick={() => setIsMenuOpen(false)}
                >
                  {item.name}
                </Link>
              ))}

              {/* About Section - Expandable */}
              <div>
                <button
                  onClick={() => setIsAboutMobileOpen(!isAboutMobileOpen)}
                  className="flex items-center justify-between w-full px-3 py-2 text-gray-700 hover:text-green-700 hover:bg-green-50 rounded-lg font-medium transition-colors"
                >
                  <span>{t('about')}</span>
                  <ChevronDownIcon className={`w-4 h-4 transition-transform duration-200 ${isAboutMobileOpen ? 'rotate-180' : ''}`} />
                </button>
                {isAboutMobileOpen && (
                  <div className="ml-4 mt-1 space-y-1 border-l-2 border-green-200 pl-3">
                    {aboutDropdownItems.map((item) => (
                      <Link
                        key={item.name}
                        href={item.href}
                        className="block px-3 py-1.5 text-sm text-gray-600 hover:text-green-700 hover:bg-green-50 rounded-lg transition-colors"
                        onClick={() => { setIsMenuOpen(false); setIsAboutMobileOpen(false); }}
                      >
                        {item.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
              <div className="pt-3 mt-3 border-t border-gray-100 space-y-2">
                {session ? (
                  <>
                    <Link
                      href={`/${locale}/dashboard/user`}
                      className="flex items-center gap-2 px-3 py-2 text-green-700 bg-green-50 hover:bg-green-100 rounded-lg font-semibold text-sm w-full"
                      onClick={() => setIsMenuOpen(false)}
                    >
                      <UserCircleIcon className="w-4 h-4" />
                      ড্যাশবোর্ড
                    </Link>
                    <button
                      onClick={() => { setIsMenuOpen(false); signOut({ callbackUrl: `/${locale}` }); }}
                      className="flex items-center gap-2 px-3 py-2 text-red-500 hover:bg-red-50 rounded-lg text-sm font-medium w-full"
                    >
                      <ArrowRightOnRectangleIcon className="w-4 h-4" />
                      লগআউট
                    </button>
                  </>
                ) : (
                  <Link
                    href={`/${locale}/auth/login`}
                    className="flex items-center gap-2 px-3 py-2 text-green-700 bg-green-50 hover:bg-green-100 border border-green-200 rounded-lg font-semibold text-sm w-full"
                    onClick={() => setIsMenuOpen(false)}
                  >
                    <UserCircleIcon className="w-4 h-4" />
                    দাতার লগইন
                  </Link>
                )}
                <a
                  href="https://docs.google.com/forms/u/0/d/1SuoAiAINk5s2KauBBPRRyye7sezcKmxh3Jm14ahiDjA/edit?fromCopy=true&ct=2"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center text-white px-3 py-2 rounded-lg font-semibold w-full justify-center"
                  style={{ background: `linear-gradient(135deg, var(--color-islamic-primary), var(--color-islamic-secondary))` }}
                  onClick={() => setIsMenuOpen(false)}
                >
                  <UserPlusIcon className="w-4 h-4 mr-2 text-white" />
                  <span className="text-white">{locale === 'bn' ? 'ইসলাম গ্রহণ কেন জরুরি?' : 'Why accepting Islam is essential?'}</span>
                </a>
              </div>
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}