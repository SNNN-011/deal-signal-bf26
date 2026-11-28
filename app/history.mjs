// Dated, independent price observations for a handful of the listed offers.
// Each record is a published price at a named merchant on a named day, kept
// apart from the store's own usual price: it never becomes the comparison
// price, and it is only ever shown with the date and source that produced it.
// A deal absent here has no independent record, and says so by showing nothing.

export const priceRecords = {
  'bose-qc-ultra-hp2-desert-gold': [
    {
      date: '2026-10-30',
      priceCents: 36900,
      merchant: 'Amazon',
      sameStore: false,
      variantNote: 'Desert Gold, 2nd Gen',
      sourceName: '9to5Toys',
      sourceUrl: 'https://9to5toys.com/2026/10/30/bose-audio-equipment-deals',
    },
    {
      date: '2026-11-09',
      priceCents: 36900,
      merchant: 'Amazon',
      sameStore: false,
      variantNote: 'Desert Gold, 2nd Gen',
      sourceName: '9to5Toys',
      sourceUrl: 'https://9to5toys.com/2026/11/09/new-bose-burgundy-quietcomfort-ultra-headphones-deal/',
    },
  ],
  'soundcore-space-one-jet-black': [
    {
      date: '2024-08-13',
      priceCents: 7900,
      merchant: 'Amazon',
      sameStore: false,
      variantNote: 'Jet Black, A3035',
      sourceName: '9to5Toys',
      sourceUrl: 'https://9to5toys.com/2024/08/13/anker-soundcore-space-one-wireless-anc-headphones',
    },
  ],
  'wm-blackstone-28-griddle': [
    {
      date: '2026-09-04',
      priceCents: 17800,
      merchant: 'Walmart',
      sameStore: true,
      variantNote: 'Model 2370, 28-inch, hard cover',
      sourceName: 'Slickdeals (archived)',
      sourceUrl: 'https://web.archive.org/web/20260906124630/https://slickdeals.net/f/19972020-select-walmart-locations-blackstone-28-2-burner-outdoor-flat-top-griddle-w-hard-cover-178-free-shipping',
    },
  ],
};

export function usd(cents) {
  const dollars = Math.trunc(cents / 100);
  const rest = String(Math.abs(cents % 100)).padStart(2, '0');
  return `$${dollars.toLocaleString('en-US')}${rest === '00' ? '' : `.${rest}`}`;
}

export function dateLabel(iso) {
  const [year, month, day] = iso.split('-');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[Number(month) - 1]} ${Number(day)}, ${year}`;
}

export function historySummary(deals) {
  const reads = deals.map((deal) => historyRead(deal)).filter(Boolean);
  return {
    records: reads.reduce((total, read) => total + read.count, 0),
    offers: reads.length,
    belowLowest: reads.filter((read) => read.position === 'below').length,
  };
}

export function historyRead(deal) {
  const records = priceRecords[deal?.id];
  if (!records?.length) return null;
  const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date));
  const lowest = sorted.reduce((best, record) =>
    record.priceCents < best.priceCents ||
    (record.priceCents === best.priceCents && record.date > best.date) ? record : best);
  const position = deal.priceCents < lowest.priceCents ? 'below'
    : deal.priceCents === lowest.priceCents ? 'equal' : 'above';
  const headline = position === 'below'
    ? `${usd(lowest.priceCents - deal.priceCents)} below the cheapest dated record`
    : position === 'equal'
      ? 'Matches the cheapest dated record'
      : `Seen cheaper: ${usd(lowest.priceCents)} at ${lowest.merchant} on ${dateLabel(lowest.date)}`;

  return {
    count: sorted.length,
    records: sorted,
    lowest,
    lowestCents: lowest.priceCents,
    lowestDate: lowest.date,
    lowestLabel: dateLabel(lowest.date),
    position,
    gapCents: lowest.priceCents - deal.priceCents,
    headline,
    sameStore: sorted.some((record) => record.sameStore),
  };
}
