import connectDB from '@/lib/mongodb';
import User from '@/models/User';
import BlogPost from '@/models/BlogPost';
import Donation from '@/models/Donation';
import NikahApplication from '@/models/NikahApplication';
import NafApplication from '@/models/NafApplication';

/** অ্যাডমিন sidebar ব্যাজ ও ওভারভিউ এর সংখ্যা */
export async function getAdminCounts() {
  await connectDB();
  const [nikahNew, nafNew, volunteersPending, blogsPending, adminsPending] = await Promise.all([
    NikahApplication.countDocuments({ status: 'new' }),
    NafApplication.countDocuments({ status: 'new' }),
    User.countDocuments({ volunteerStatus: 'pending' }),
    BlogPost.countDocuments({ status: 'pending' }),
    User.countDocuments({ adminStatus: 'pending' }),
  ]);
  return { nikahNew, nafNew, volunteersPending, blogsPending, adminsPending };
}

/** ওভারভিউ পেজের বিস্তারিত পরিসংখ্যান */
export async function getAdminOverview() {
  await connectDB();
  const [
    counts,
    nikahTotal,
    nafTotal,
    users,
    volunteersApproved,
    blogsPublished,
    donationAgg,
    recentNikah,
    recentNaf,
    recentVolunteers,
    recentBlogs,
  ] = await Promise.all([
    getAdminCounts(),
    NikahApplication.countDocuments({}),
    NafApplication.countDocuments({}),
    User.countDocuments({}),
    User.countDocuments({ volunteerStatus: 'approved' }),
    BlogPost.countDocuments({ status: 'approved' }),
    Donation.aggregate<{ _id: string; total: number; n: number }>([
      { $group: { _id: '$type', total: { $sum: '$amount' }, n: { $sum: 1 } } },
    ]),
    NikahApplication.find({}).sort({ createdAt: -1 }).limit(5)
      .select('candidateName status createdAt').lean<{ _id: unknown; candidateName: string; status: string; createdAt: Date }[]>(),
    NafApplication.find({}).sort({ createdAt: -1 }).limit(5)
      .select('newNameBn status createdAt').lean<{ _id: unknown; newNameBn: string; status: string; createdAt: Date }[]>(),
    User.find({ volunteerStatus: 'pending' }).sort({ volunteerAppliedAt: -1 }).limit(5)
      .select('name volunteerAppliedAt').lean<{ _id: unknown; name: string; volunteerAppliedAt?: Date }[]>(),
    BlogPost.find({ status: 'pending' }).sort({ submittedAt: -1 }).limit(5)
      .select('title authorName submittedAt').lean<{ _id: unknown; title: string; authorName: string; submittedAt?: Date }[]>(),
  ]);

  const donation = donationAgg.find((d) => d._id === 'donation');
  const zakat = donationAgg.find((d) => d._id === 'zakat');

  return {
    counts,
    nikahTotal,
    nafTotal,
    users,
    volunteersApproved,
    blogsPublished,
    donationTotal: donation?.total ?? 0,
    donationCount: donation?.n ?? 0,
    zakatTotal: zakat?.total ?? 0,
    zakatCount: zakat?.n ?? 0,
    recentNikah,
    recentNaf,
    recentVolunteers,
    recentBlogs,
  };
}
