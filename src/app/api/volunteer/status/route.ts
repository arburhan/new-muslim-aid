import { NextResponse } from 'next/server';
import { getCurrentUser, canWriteBlog } from '@/lib/current-user';
import { isVolunteerRegistrationOpen } from '@/lib/settings';

/** বর্তমান ইউজারের স্বেচ্ছাসেবক অবস্থা + রেজিস্ট্রেশন খোলা কি না */
export async function GET() {
  try {
    const [user, registrationOpen] = await Promise.all([
      getCurrentUser(),
      isVolunteerRegistrationOpen(),
    ]);
    return NextResponse.json({
      registrationOpen,
      loggedIn: Boolean(user),
      volunteerStatus: user?.volunteerStatus ?? 'none',
      isAdmin: user?.role === 'admin',
      canWriteBlog: canWriteBlog(user),
    });
  } catch (err) {
    console.error('❌ Volunteer status error:', err);
    return NextResponse.json({ error: 'সার্ভারে ত্রুটি হয়েছে' }, { status: 500 });
  }
}
