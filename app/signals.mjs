// Turns catalog fields into shopper-facing evidence language: what a price is
// compared with, how strong that comparison is, and how to sort and filter on it.
// No deal is upgraded to a "low" unless the recorded comparison is historical.

import { discountPercent } from './pricing.mjs';

export const SIGNAL_KINDS = [
  {
    id: 'history',
    label: 'Price history',
    short: 'History',
    weight: 58,
    cap: 96,
    historical: true,
    blurb: 'A low against the store’s own recorded prices.',
  },
  {
    id: 'other-store',
    label: 'Another store',
    short: 'Other store',
    weight: 44,
    cap: 86,
    historical: false,
    blurb: 'An exact-variant price at another named US store.',
  },
  {
    id: 'retailer-usual',
    label: 'Store’s usual price',
    short: 'Store usual',
    weight: 28,
    cap: 66,
    historical: false,
    blurb: 'The store’s own everyday price, not a recorded low.',
  },
  {
    id: 'msrp',
    label: 'Manufacturer list',
    short: 'MSRP',
    weight: 12,
    cap: 42,
    historical: false,
    blurb: 'List price only — the weakest comparison here.',
  },
];

export const KIND_META = Object.fromEntries(SIGNAL_KINDS.map((kind) => [kind.id, kind]));

const UNKNOWN_KIND = {
  id: 'unknown',
  label: 'Unclassified comparison',
  short: 'Comparison',
  weight: 8,
  cap: 40,
  historical: false,
  blurb: 'A comparison without a recorded type.',
};

export const AVAILABILITY = {
  'in-stock': { label: 'In stock', tone: 'good' },
  limited: { label: 'Limited stock', tone: 'warn' },
  unknown: { label: 'Stock not stated', tone: 'unknown' },
};

const usdWhole = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});
const usdExact = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const checkedFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  timeZone: 'UTC',
  timeZoneName: 'short',
});
const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});
const monthDayFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

export function money(cents) {
  if (!Number.isSafeInteger(cents)) return '—';
  return cents % 100 === 0 ? usdWhole.format(cents / 100) : usdExact.format(cents / 100);
}

export function formatChecked(iso) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? 'time not recorded' : checkedFormat.format(date);
}

export function formatDate(iso) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? 'date not recorded' : dateFormat.format(date);
}

export function formatDay(iso) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '—' : monthDayFormat.format(date);
}

export function referenceLong(deal) {
  const kind = KIND_META[deal.referenceKind];
  switch (kind?.id) {
    case 'history': return 'Recorded price history for this variant';
    case 'other-store': return 'Current price at another store';
    case 'retailer-usual': return 'Store’s usual price';
    case 'msrp': return 'Manufacturer’s list price';
    default: return 'Recorded comparison';
  }
}

export function referenceShort(deal) {
  switch (deal.referenceKind) {
    case 'history': return 'vs. history';
    case 'other-store': return 'vs. other store';
    case 'retailer-usual': return 'vs. store usual';
    case 'msrp': return 'vs. MSRP';
    default: return 'vs. comparison';
  }
}

export function asOfText(deal) {
  return deal.referenceAsOf ? `as of ${deal.referenceAsOf}` : 'no window stated';
}

function signalPhrase(deal, off) {
  if (off === null) return 'Check the comparison';
  switch (deal.referenceKind) {
    case 'history':
      if (off >= 25) return 'Verified low';
      if (off >= 10) return 'At a recorded low';
      return 'Near its recorded low';
    case 'other-store':
      return off >= 25 ? 'Well under market' : 'Undercuts another store';
    case 'retailer-usual':
      return off >= 30 ? 'Deep store markdown' : 'Routine store markdown';
    case 'msrp':
      return 'List-price cut only';
    default:
      return 'Recorded markdown';
  }
}

function evidenceRead(deal) {
  const window = deal.referenceAsOf ? ` (${deal.referenceAsOf})` : '';
  switch (deal.referenceKind) {
    case 'history':
      return `Measured against a recorded price history for this exact variant${window}. This is historical evidence, not a list-price comparison.`;
    case 'other-store':
      return `Measured against a current exact-variant price at another named store${window}. It is a market comparison, not a historical low.`;
    case 'retailer-usual':
      return `Measured against this store’s own usual price${window}. A genuine markdown, but the store sets both numbers — it is not a historical low.`;
    case 'msrp':
      return `Measured against the manufacturer’s list price${window}. List prices are often inflated, so treat this as the weakest evidence in the tracker.`;
    default:
      return 'The comparison type was not recorded, so it cannot support a historical-low claim.';
  }
}

export function assessDeal(deal) {
  const off = discountPercent(deal.priceCents, deal.referenceCents);
  const kind = KIND_META[deal.referenceKind] ?? UNKNOWN_KIND;
  const availability = AVAILABILITY[deal.availability] ?? AVAILABILITY.unknown;
  const depth = Math.min(32, Math.round((off ?? 0) * 0.8));
  const stockBonus = deal.availability === 'in-stock' ? 8 : deal.availability === 'limited' ? 4 : 0;
  const score = Math.max(0, Math.min(kind.cap, kind.weight + depth + stockBonus));
  const grade = score >= 68 ? 'strong' : score >= 44 ? 'fair' : 'thin';
  const gradeLabel = grade === 'strong' ? 'Strong signal' : grade === 'fair' ? 'Fair signal' : 'Thin signal';

  return {
    off,
    kind,
    availability,
    score,
    grade,
    gradeLabel,
    signal: signalPhrase(deal, off),
    read: evidenceRead(deal),
    reference: referenceShort(deal),
    referenceFull: referenceLong(deal),
    asOf: asOfText(deal),
    bars: Math.max(1, Math.min(5, Math.round(score / 19))),
    savingCents:
      Number.isSafeInteger(deal.referenceCents) && Number.isSafeInteger(deal.priceCents)
        ? deal.referenceCents - deal.priceCents
        : null,
  };
}

export function filterDeals(deals, filters = {}) {
  const query = String(filters.query ?? '').trim().toLowerCase();
  const tokens = query.split(/\s+/).filter(Boolean);
  const category = filters.category ?? '';
  const store = filters.store ?? '';
  const minDiscount = Number(filters.minDiscount) || 0;

  return deals.filter((deal) => {
    if (category && deal.category !== category) return false;
    if (store && deal.store !== store) return false;
    if (minDiscount > 0) {
      const off = discountPercent(deal.priceCents, deal.referenceCents);
      if (off === null || off < minDiscount) return false;
    }
    if (tokens.length === 0) return true;
    const haystack = [
      deal.name,
      deal.variant,
      deal.store,
      deal.category,
      deal.conditions,
      deal.evidenceNote,
      KIND_META[deal.referenceKind]?.label,
    ]
      .join(' ')
      .toLowerCase();
    return tokens.every((token) => haystack.includes(token));
  });
}

const KIND_ORDER = { history: 4, 'other-store': 3, 'retailer-usual': 2, msrp: 1 };

function checkedValue(deal) {
  const time = new Date(deal.checkedAt).getTime();
  return Number.isNaN(time) ? 0 : time;
}

export function sortDeals(deals, order = 'signal') {
  const ranked = deals.map((deal) => ({ deal, read: assessDeal(deal), checked: checkedValue(deal) }));
  const bySignal = (a, b) =>
    (KIND_ORDER[b.deal.referenceKind] ?? 0) - (KIND_ORDER[a.deal.referenceKind] ?? 0) ||
    b.read.score - a.read.score ||
    (b.read.off ?? -1) - (a.read.off ?? -1) ||
    b.checked - a.checked;

  ranked.sort((a, b) => {
    switch (order) {
      case 'discount':
        return (b.read.off ?? -1) - (a.read.off ?? -1) || bySignal(a, b);
      case 'price-low':
        return a.deal.priceCents - b.deal.priceCents || bySignal(a, b);
      case 'checked':
        return b.checked - a.checked || bySignal(a, b);
      case 'name':
        return a.deal.name.localeCompare(b.deal.name, 'en-US') || bySignal(a, b);
      default:
        return bySignal(a, b);
    }
  });
  return ranked.map((entry) => entry.deal);
}

export function summarize(deals) {
  const stores = new Set(deals.map((deal) => deal.store));
  const offers = deals.map((deal) => assessDeal(deal));
  const discounts = offers.map((offer) => offer.off).filter((off) => off !== null).sort((a, b) => a - b);
  const middle = Math.floor(discounts.length / 2);
  const median =
    discounts.length === 0
      ? null
      : discounts.length % 2
        ? discounts[middle]
        : Math.round((discounts[middle - 1] + discounts[middle]) / 2);
  const lastCheck = deals.reduce((latest, deal) => {
    const time = checkedValue(deal);
    return time > latest ? time : latest;
  }, 0);
  const mix = SIGNAL_KINDS.map((kind) => ({
    ...kind,
    count: deals.filter((deal) => deal.referenceKind === kind.id).length,
  }));

  return {
    count: deals.length,
    stores: stores.size,
    median,
    lows: deals.filter((deal) => deal.referenceKind === 'history').length,
    lastCheck: lastCheck ? new Date(lastCheck).toISOString() : null,
    mix,
    strong: offers.filter((offer) => offer.grade === 'strong').length,
  };
}

export function siblingOffers(deal, allDeals) {
  const key = `${deal.name} ${deal.variant}`.trim().toLowerCase();
  return allDeals.filter(
    (other) =>
      other.id !== deal.id &&
      `${other.name} ${other.variant}`.trim().toLowerCase() === key,
  );
}
