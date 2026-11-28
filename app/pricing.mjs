/** Return a whole, positive savings percentage only when both prices are valid cents. */
export function discountPercent(priceCents, referenceCents) {
  if (!Number.isSafeInteger(priceCents) || !Number.isSafeInteger(referenceCents) ||
      priceCents <= 0 || referenceCents <= priceCents) return null;
  return Math.min(99, Math.round(((referenceCents - priceCents) / referenceCents) * 100));
}
