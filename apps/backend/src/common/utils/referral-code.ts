/**
 * Short customer-facing referral code, e.g. LTM-7K3QAF. Not cryptographically
 * significant — uniqueness is enforced by the DB unique constraint on
 * Customer.referralCode; callers should retry generation on a collision.
 */
export function generateReferralCode(): string {
  const randomPart = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `LTM-${randomPart}`;
}
