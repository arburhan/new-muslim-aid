/** client ও server দুই জায়গায় ব্যবহারযোগ্য (node module import নেই) */

/** ব্লগ ইনপুট সীমা */
export const BLOG_LIMITS = {
  titleMin: 5,
  titleMax: 150,
  excerptMax: 300,
  contentMin: 100,
  contentMax: 50000,
};

export const BLOG_STATUS_LABELS: Record<string, string> = {
  draft: 'খসড়া',
  pending: 'রিভিউর অপেক্ষায়',
  approved: 'প্রকাশিত',
  rejected: 'সংশোধন প্রয়োজন',
};
