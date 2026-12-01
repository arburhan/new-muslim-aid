import crypto from 'crypto';

/**
 * Unsubscribe token — userId + HMAC signature।
 * আগে referralCode কে token হিসেবে ব্যবহার হতো, কিন্তু referralCode সাদকায়ে জারিয়া
 * লিঙ্কে সবার কাছে প্রকাশ্য — তাই যে কেউ অন্যকে আনসাবস্ক্রাইব করতে পারত।
 * এখন AUTH_SECRET দিয়ে sign করা token লাগে, যা শুধু ইমেইলের লিঙ্কে থাকে।
 */
function secret(): string {
  const s = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET;
  if (!s) throw new Error('AUTH_SECRET সেট করা নেই');
  return s;
}

function sign(userId: string): string {
  return crypto
    .createHmac('sha256', secret())
    .update(`unsubscribe:${userId}`)
    .digest('base64url')
    .slice(0, 32);
}

export function makeUnsubscribeToken(userId: string): string {
  return `${userId}.${sign(userId)}`;
}

/** token বৈধ হলে userId রিটার্ন করে, নাহলে null */
export function verifyUnsubscribeToken(token: string): string | null {
  const [userId, sig] = token.split('.');
  if (!userId || !sig || !/^[a-f0-9]{24}$/i.test(userId)) return null;
  const expected = Buffer.from(sign(userId));
  const given = Buffer.from(sig);
  if (expected.length !== given.length) return null;
  return crypto.timingSafeEqual(expected, given) ? userId : null;
}
