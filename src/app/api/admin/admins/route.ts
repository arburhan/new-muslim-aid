import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import { requireAdminUser } from '@/lib/admin';
import { clientIp } from '@/lib/rate-limit';
import {
  closeAdminRegLink,
  getAdminRegLink,
  logAdminAction,
  openAdminRegLink,
} from '@/lib/admin-registration';

type Tab = 'pending' | 'admins' | 'rejected' | 'removed';
const TABS: Tab[] = ['pending', 'admins', 'rejected', 'removed'];

const FILTERS: Record<Tab, Record<string, unknown>> = {
  pending: { adminStatus: 'pending' },
  admins: { role: 'admin' },
  rejected: { adminStatus: 'rejected' },
  removed: { adminStatus: 'removed', role: { $ne: 'admin' } },
};

function linkUrl(token: string) {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, '');
  return `${siteUrl}/bn/admin-register?token=${token}`;
}

/** admin — অ্যাডমিন তালিকা/আবেদন (?tab=pending|admins|rejected|removed) + লিঙ্কের অবস্থা */
export async function GET(request: NextRequest) {
  const me = await requireAdminUser();
  if (!me) return NextResponse.json({ error: 'অনুমতি নেই' }, { status: 403 });

  const tabParam = new URL(request.url).searchParams.get('tab') as Tab;
  const tab: Tab = TABS.includes(tabParam) ? tabParam : 'pending';

  try {
    await connectDB();
    const [rows, link, ...counts] = await Promise.all([
      User.find(FILTERS[tab])
        .sort(tab === 'admins' ? { name: 1 } : { adminAppliedAt: -1 })
        .limit(200)
        .select('name email role adminStatus adminApplication adminAppliedAt adminReviewedAt createdAt')
        .lean(),
      getAdminRegLink(),
      ...TABS.map((t) => User.countDocuments(FILTERS[t])),
    ]);

    return NextResponse.json({
      rows,
      meId: String(me._id),
      counts: Object.fromEntries(TABS.map((t, i) => [t, counts[i]])),
      link: link
        ? { open: true, url: linkUrl(link.token), openedAt: link.openedAt, openedBy: link.openedBy }
        : { open: false },
    });
  } catch (err) {
    console.error('❌ Admins list error:', err);
    return NextResponse.json({ error: 'সার্ভারে ত্রুটি হয়েছে' }, { status: 500 });
  }
}

/** admin — রেজিস্ট্রেশন লিঙ্ক চালু/বন্ধ, body: { action: 'open_link' | 'close_link' } */
export async function POST(request: NextRequest) {
  const me = await requireAdminUser();
  if (!me) return NextResponse.json({ error: 'অনুমতি নেই' }, { status: 403 });

  try {
    const { action } = (await request.json()) as { action?: string };
    const ip = clientIp(request.headers);

    if (action === 'open_link') {
      const link = await openAdminRegLink(me);
      await logAdminAction({ action: 'link_opened', actor: me, ip });
      return NextResponse.json({
        success: true,
        link: { open: true, url: linkUrl(link.token), openedAt: link.openedAt, openedBy: link.openedBy },
      });
    }

    if (action === 'close_link') {
      if (await getAdminRegLink()) {
        await closeAdminRegLink();
        await logAdminAction({ action: 'link_closed', actor: me, ip });
      }
      return NextResponse.json({ success: true, link: { open: false } });
    }

    return NextResponse.json({ error: 'অবৈধ অনুরোধ' }, { status: 400 });
  } catch (err) {
    console.error('❌ Admin link error:', err);
    return NextResponse.json({ error: 'সার্ভারে ত্রুটি হয়েছে' }, { status: 500 });
  }
}
