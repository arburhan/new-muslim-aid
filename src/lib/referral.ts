import crypto from 'crypto';

/** নাম থেকে unique-ধরনের referral code — যেমন "abdullah-3fa9c1" */
export function generateReferralCode(name: string): string {
  const baseCode = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9ঀ-৿]/g, '')
    .slice(0, 8);
  const randomSuffix = crypto.randomBytes(3).toString('hex');
  return `${baseCode}-${randomSuffix}`;
}
