import { getAdminEmails } from '@/lib/admin';
import { sendAdminNotification } from '@/lib/email';

/** লেখা রিভিউর জন্য জমা হলে admin দের মেইল (background এ, ব্যর্থ হলেও সমস্যা নেই) */
export async function notifyAdminsBlogSubmitted(title: string, authorName: string) {
  try {
    const to = await getAdminEmails();
    if (to.length === 0) return;
    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, '');
    await sendAdminNotification({
      to,
      subject: `ব্লগ রিভিউর অনুরোধ: ${title}`,
      message: `${authorName} একটি লেখা রিভিউর জন্য জমা দিয়েছেন: "${title}"`,
      url: `${siteUrl}/bn/dashboard/admin/blogs`,
    });
  } catch (err) {
    console.error('⚠️ Blog admin notify error:', err);
  }
}
