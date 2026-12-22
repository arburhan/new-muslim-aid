import { redirect } from "next/navigation";

// সাংগঠনিক কাঠামোর তথ্য এখনো প্রকাশিত হয়নি — খালি "শীঘ্রই আসছে" পেজ না দেখিয়ে পরিচালনা পর্ষদে পাঠানো হয়।
// আসল তথ্য যোগ করার সময় এই ফাইলে আবার পূর্ণ পেজ লিখুন এবং Header/Footer-এ লিংক দিন।
export default async function StructurePage({
    params,
}: {
    params: Promise<{ locale: string }>;
}) {
    const { locale } = await params;
    redirect(`/${locale}/about/board`);
}
