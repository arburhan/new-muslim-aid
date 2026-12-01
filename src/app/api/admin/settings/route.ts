import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/admin';
import { SETTING_DEFAULTS, getSetting, setSetting, type SettingKey } from '@/lib/settings';

const KEYS = Object.keys(SETTING_DEFAULTS) as SettingKey[];

/** admin — সব setting দেখা */
export async function GET() {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'অনুমতি নেই' }, { status: 403 });
  }
  try {
    const entries = await Promise.all(KEYS.map(async (k) => [k, await getSetting(k)] as const));
    return NextResponse.json({ settings: Object.fromEntries(entries) });
  } catch (err) {
    console.error('❌ Settings get error:', err);
    return NextResponse.json({ error: 'সার্ভারে ত্রুটি হয়েছে' }, { status: 500 });
  }
}

/** admin — setting পরিবর্তন, body: { key, value:boolean } */
export async function PATCH(request: NextRequest) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'অনুমতি নেই' }, { status: 403 });
  }
  try {
    const { key, value } = await request.json();
    if (!KEYS.includes(key) || typeof value !== 'boolean') {
      return NextResponse.json({ error: 'অবৈধ setting' }, { status: 400 });
    }
    await setSetting(key, value);
    return NextResponse.json({ success: true, key, value });
  } catch (err) {
    console.error('❌ Settings update error:', err);
    return NextResponse.json({ error: 'সার্ভারে ত্রুটি হয়েছে' }, { status: 500 });
  }
}
