import test from 'node:test';
import assert from 'node:assert/strict';
import { priceRecords, historyRead, historySummary } from '../app/history.mjs';
import { deals } from '../app/deals.mjs';

const byId = new Map(deals.map((deal) => [deal.id, deal]));

test('every dated record names a listed deal and is pervariety dated and sourced', () => {
  const ids = Object.keys(priceRecords);
  assert.ok(ids.length > 0);
  for (const id of ids) {
    const deal = byId.get(id);
    assert.ok(deal, `unknown deal ${id}`);
    assert.ok(priceRecords[id].length > 0);
    for (const record of priceRecords[id]) {
      assert.match(record.date, /^\d{4}-\d{2}-\d{2}$/);
      assert.ok(Number.isSafeInteger(record.priceCents) && record.priceCents > 0);
      assert.match(record.sourceUrl, /^https:\/\//);
      assert.ok(record.merchant.length > 0 && record.variantNote.length > 0);
      assert.ok(Number.isNaN(Date.parse(record.date)) === false);
    }
  }
});

test('a deal with no dated record reports no history rather than a guess', () => {
  const plain = deals.find((deal) => !(deal.id in priceRecords));
  assert.equal(historyRead(plain), null);
});

test('reads the lowest dated record and how the offer sits against it', () => {
  const read = historyRead(byId.get('bose-qc-ultra-hp2-desert-gold'));
  assert.equal(read.count, 2);
  assert.equal(read.lowestCents, 36900);
  assert.equal(read.lowestDate, '2026-11-09');
  assert.equal(read.position, 'below');
  assert.equal(read.gapCents, 2000);
  assert.match(read.headline, /below/i);
});

test('an offer that only matches the cheapest record says so, not "below"', () => {
  const deal = { ...byId.get('soundcore-space-one-jet-black'), priceCents: 7900 };
  const read = historyRead(deal);
  assert.equal(read.position, 'equal');
  assert.equal(read.gapCents, 0);
});

test('summarizes how many dated observations and offers the record holds', () => {
  const summary = historySummary(deals);
  assert.equal(summary.records, 4);
  assert.equal(summary.offers, 3);
  assert.equal(summary.belowLowest, 3);
});

test('an offer above a dated record is shown as cheaper elsewhere, with the record link', () => {
  const deal = { ...byId.get('wm-blackstone-28-griddle'), priceCents: 19000 };
  const read = historyRead(deal);
  assert.equal(read.position, 'above');
  assert.equal(read.gapCents, -1200);
  assert.match(read.headline, /cheaper/i);
  assert.match(read.lowest.sourceUrl, /^https:\/\//);
});
