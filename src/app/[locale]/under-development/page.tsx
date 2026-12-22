import { redirect } from "next/navigation";

// পুরনো "শীঘ্রই আসছে" পেজ — এখন আর কোথাও লিংক করা নেই; পুরনো লিংক থেকে এলে হোম পেজে পাঠানো হয়।
// আসল তথ্য যোগ করার সময় এই ফাইলে আবার পূর্ণ পেজ লিখুন এবং Header/Footer-এ লিংক দিন।
export default async function UnderDevelopmentPage({
    params,
}: {
    params: Promise<{ locale: string }>;
}) {
    const { locale } = await params;
    redirect(`/${locale}`);
}
