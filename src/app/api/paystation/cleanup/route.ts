import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import PendingDonation from '@/models/PendingDonation';
import { rateLimit, clientIp } from '@/lib/rate-limit';

export async function POST(request: NextRequest) {
    try {
        if (!rateLimit(`ps-cleanup:${clientIp(request.headers)}`, 20, 60 * 1000)) {
            return NextResponse.json({ success: false }, { status: 429 });
        }

        const body = await request.json();
        const { invoice_number } = body;

        // শুধু আমাদের তৈরি invoice format (NMA-...) গ্রহণযোগ্য
        if (typeof invoice_number === 'string' && /^NMA-[\w-]{1,60}$/.test(invoice_number)) {
            await connectDB();
            await PendingDonation.deleteOne({ invoiceNumber: invoice_number });
        }

        return NextResponse.json({ success: true });
    } catch {
        return NextResponse.json({ success: false }, { status: 500 });
    }
}
