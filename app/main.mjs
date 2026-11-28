// Deal Signal UI wiring: one filter state, one render path, and an evidence
// dialog for every listing. The catalog is a sibling module; no data lives here.

import { deals } from './deals.mjs';
import { historySummary } from './history.mjs';
import {
  filterDeals,
  sortDeals,
  summarize,
  formatChecked,
} from './signals.mjs';
import {
  renderDealRow,
  renderEmpty,
  renderEvidence,
  renderOptions,
  renderSignalKey,
  renderSignalMix,
} from './views.mjs';

const byId = (id) => document.getElementById(id);

const ui = {
  search: byId('deal-search'),
  category: byId('category-filter'),
  store: byId('store-filter'),
  discount: byId('discount-filter'),
  sort: byId('sort-order'),
  reset: byId('reset-filters'),
  count: byId('result-count'),
  ledger: byId('ledger'),
  empty: byId('empty-state'),
  dialog: byId('evidence-dialog'),
  evidence: byId('evidence-content'),
};

const state = {
  query: '',
  category: '',
  store: '',
  minDiscount: 0,
  sort: 'signal',
};

const summary = summarize(deals);
let evidenceTrigger = null;

const SORT_NOTES = {
  signal: 'Strongest proof first · prices USD before tax',
  discount: 'Biggest markdown first · prices USD before tax',
  'price-low': 'Lowest price first · prices USD before tax',
  checked: 'Recently checked first · prices USD before tax',
  name: 'Product A–Z · prices USD before tax',
};

const uniqueSorted = (values) =>
  [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b, 'en-US'));

function plural(count, singular, pluralForm = `${singular}s`) {
  return count === 1 ? singular : pluralForm;
}

function paintChrome() {
  byId('signal-key').innerHTML = renderSignalKey();
  byId('signal-mix').innerHTML = renderSignalMix(summary.mix, summary.count);
  byId('mix-total').textContent = `${summary.count} total`;
  byId('stat-offers').textContent = summary.count;
  byId('stat-stores').textContent = summary.stores;
  byId('stat-median').textContent = summary.median === null ? '—' : `${summary.median}%`;
  byId('stat-lows').textContent = historySummary(deals).records;

  const lastCheck = byId('last-check');
  if (summary.lastCheck) {
    lastCheck.textContent = formatChecked(summary.lastCheck);
    lastCheck.dateTime = summary.lastCheck;
  } else {
    lastCheck.textContent = 'not recorded';
  }

  ui.category.innerHTML = renderOptions(uniqueSorted(deals.map((deal) => deal.category)), 'All categories');
  ui.store.innerHTML = renderOptions(uniqueSorted(deals.map((deal) => deal.store)), 'All stores');
}

function readControls() {
  state.query = ui.search.value;
  state.category = ui.category.value;
  state.store = ui.store.value;
  state.minDiscount = Number(ui.discount.value) || 0;
  state.sort = ui.sort.value || 'signal';
}

function activeFilters() {
  return {
    query: state.query,
    category: state.category,
    store: state.store,
    minDiscount: state.minDiscount,
  };
}

function resultSummary(shown) {
  const stores = new Set(shown.map((deal) => deal.store)).size;
  const total = summary.count;
  if (shown.length === total) {
    return `${total} ${plural(total, 'deal')} · ${summary.stores} ${plural(summary.stores, 'store')}`;
  }
  return `${shown.length} of ${total} deals · ${stores} ${plural(stores, 'store')} shown`;
}

function render() {
  window.__shotReady = false;
  const shown = sortDeals(filterDeals(deals, activeFilters()), state.sort);
  ui.ledger.innerHTML = shown.map((deal) => renderDealRow(deal, deals)).join('');
  ui.ledger.hidden = shown.length === 0;
  ui.empty.hidden = shown.length !== 0;
  ui.empty.innerHTML = shown.length === 0 ? renderEmpty(activeFilters(), summary.count) : '';
  ui.count.textContent = resultSummary(shown);
  byId('order-note').textContent = SORT_NOTES[state.sort] ?? SORT_NOTES.signal;
  window.__shotReady = true;
}

function resetFilters({ returnFocus = false } = {}) {
  ui.search.value = '';
  ui.category.value = '';
  ui.store.value = '';
  ui.discount.value = '0';
  ui.sort.value = 'signal';
  readControls();
  render();
  if (returnFocus) ui.search.focus();
}

function openEvidence(id, trigger) {
  const deal = deals.find((entry) => entry.id === id);
  if (!deal) return;
  evidenceTrigger = trigger ?? document.activeElement;
  ui.evidence.innerHTML = renderEvidence(deal, deals);
  ui.dialog.showModal();
  ui.dialog.querySelector('[data-close-dialog]')?.focus();
  window.__shotReady = true;
}

function closeEvidence() {
  if (ui.dialog.open) ui.dialog.close();
}

ui.search.addEventListener('input', () => {
  readControls();
  render();
});

for (const control of [ui.category, ui.store, ui.discount, ui.sort]) {
  control.addEventListener('change', () => {
    readControls();
    render();
  });
}

ui.reset.addEventListener('click', () => resetFilters());

document.addEventListener('click', (event) => {
  const reset = event.target.closest('[data-reset-filters]');
  if (reset) {
    resetFilters({ returnFocus: true });
    return;
  }

  const evidenceControl = event.target.closest('[data-evidence], [data-open-deal]');
  if (evidenceControl) {
    const id = evidenceControl.dataset.evidence || evidenceControl.dataset.openDeal;
    openEvidence(id, evidenceControl);
    return;
  }

  const row = event.target.closest('[data-deal-id]');
  if (row && !event.target.closest('a, button, input, select, summary')) {
    openEvidence(row.dataset.dealId, row.querySelector('[data-evidence]'));
  }
});

document.addEventListener('keydown', (event) => {
  const target = event.target;
  const typing = target instanceof HTMLElement && target.closest('input, textarea, select');
  if (event.key === '/' && !typing && !event.metaKey && !event.ctrlKey && !event.altKey) {
    event.preventDefault();
    ui.search.focus();
  }
});

ui.dialog.addEventListener('click', (event) => {
  if (event.target === ui.dialog) closeEvidence();
});

ui.dialog.querySelector('[data-close-dialog]').addEventListener('click', closeEvidence);

ui.dialog.addEventListener('close', () => {
  if (evidenceTrigger instanceof HTMLElement && evidenceTrigger.isConnected) {
    evidenceTrigger.focus();
  }
  evidenceTrigger = null;
  window.__shotReady = true;
});

paintChrome();
readControls();
render();
