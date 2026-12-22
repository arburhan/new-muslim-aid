import { NextIntlClientProvider } from 'next-intl';
import { getMessages } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { ReactNode } from 'react';
import { SessionProvider } from 'next-auth/react';
import { auth } from '@/auth';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import FloatingButtons from '@/components/FloatingButtons';
import { FeedbackProvider } from '@/components/ui/Feedback';

const locales = ['bn'];

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const isValidLocale = locales.includes(locale);

  if (!isValidLocale) {
    notFound();
  }

  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://newmuslimaid.com'),
    title: locale === 'bn'
      ? 'নিউমুসলিম এইড ফাউন্ডেশন | Newmuslim Aid Foundation — বাংলাদেশে নওমুসলিমদের সহায়তা'
      : 'Newmuslim Aid Foundation - Bangladesh',
    description: locale === 'bn'
      ? 'ইসলামে নতুন আগতদের জন্য সম্পূর্ণ গাইড এবং সহায়তা'
      : 'Complete guide and support for new Muslims in Bangladesh',
    keywords: locale === 'bn'
      ? 'ইসলাম, মুসলিম, ধর্মান্তর, বাংলাদেশ, সহায়তা, গাইড'
      : 'Islam, Muslim, conversion, Bangladesh, support, guide',
    openGraph: {
      title: locale === 'bn'
        ? 'নিউমুসলিম এইড ফাউন্ডেশন | Newmuslim Aid Foundation — বাংলাদেশে নওমুসলিমদের সহায়তা'
        : 'Newmuslim Aid Foundation - Bangladesh',
      description: locale === 'bn'
        ? 'ইসলামে নতুন আগতদের জন্য সম্পূর্ণ গাইড এবং সহায়তা'
        : 'Complete guide and support for new Muslims in Bangladesh',
      siteName: 'Newmuslim Aid Foundation',
      type: 'website',
      locale: locale === 'bn' ? 'bn_BD' : 'en_US',
    },
  };
}

export default async function LocaleLayout({
  children,
  params
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  // Validate that the incoming `locale` parameter is valid
  if (!locales.includes(locale)) {
    notFound();
  }

  // Providing all messages to the client side is the easiest way to get started
  const messages = await getMessages();

  // Gracefully handle JWT errors (e.g., stale cookie from a different AUTH_SECRET).
  // On error, fall back to null (unauthenticated) so the page doesn't crash.
  let session = null;
  try {
    session = await auth();
  } catch (error) {
    // JWTSessionError: "no matching decryption secret" — old cookie, just ignore it.
    console.warn('[auth] Session error (ignoring):', error);
  }

  // suppressHydrationWarning: ব্রাউজার এক্সটেনশন (যেমন porda) <html> এ class যোগ করে — শুধু এই ট্যাগের attribute এর জন্য
  return (
    <html lang={locale} dir="ltr" className={locale === 'bn' ? 'font-bengali' : 'font-english'} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#1B4332" />
        <link rel="icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" href="/icon-192.png" />
        <link rel="manifest" href="/manifest.json" />
      </head>
      <body className="min-h-screen bg-gray-50">
        <NextIntlClientProvider messages={messages}>
          <SessionProvider session={session}>
            <FeedbackProvider>
              <div className="min-h-screen flex flex-col">
                {/* Main Header */}
                <Header />

                {/* Main Content */}
                <main className="flex-1">
                  {children}
                </main>

                {/* Footer */}
                <Footer />

                {/* Floating WhatsApp & Messenger */}
                <FloatingButtons />
              </div>
            </FeedbackProvider>
          </SessionProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
} 