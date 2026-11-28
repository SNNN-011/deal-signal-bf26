// Display-only HTML builders. All catalog text is escaped here; external links
// are restricted to http(s), and every listing carries an evidence entry point.

import {
  assessDeal,
  money,
  formatChecked,
  formatDate,
  referenceShort,
  asOfText,
} from './signals.mjs';
import { historyRead, usd, dateLabel } from './history.mjs';

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ESCAPES[character]);
}

function safeUrl(value) {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
}

function urlParts(value) {
  const href = safeUrl(value);
  if (!href) return null;
  const url = new URL(href);
  const host = url.hostname.replace(/^www\./, '');
  const path = `${url.pathname}${url.search}`.replace(/\/$/, '') || '/';
  return { href, host, path: path.length > 76 ? `${path.slice(0, 73)}…` : path };
}

function barsMarkup(read) {
  return Array.from({ length: 5 }, (_, index) => `<i class="${index < read.bars ? 'on' : ''}"></i>`).join('');
}

function gradeBadge(read, large = false) {
  return `<span class="grade grade--${read.grade}${large ? ' grade--large' : ''}">
    <span class="grade-dot" aria-hidden="true"></span>${esc(read.gradeLabel)}
  </span>`;
}

function stockMarkup(read) {
  return `<span class="stock stock--${read.availability.tone}">
    <i aria-hidden="true"></i>${esc(read.availability.label)}
  </span>`;
}

function sourceDoc(url, kicker, missingLabel) {
  const parts = urlParts(url);
  if (!parts) return `<p class="doc-missing">${esc(missingLabel)}</p>`;
  return `<a class="doc-link" href="${esc(parts.href)}" target="_blank" rel="noopener noreferrer">
    <span class="doc-kicker">${esc(kicker)}</span>
    <span class="doc-host">${esc(parts.host)}<span aria-hidden="true"> ↗</span></span>
    <span class="doc-path">${esc(parts.path)}</span>
  </a>`;
}

function storeLink(deal, className) {
  const href = safeUrl(deal.url);
  if (!href) return '';
  return `<a class="${className}" href="${esc(href)}" data-buy target="_blank" rel="noopener noreferrer">Buy at ${esc(deal.store)}<span aria-hidden="true"> ↗</span></a>`;
}

export function renderDealRow(deal, allDeals) {
  const read = assessDeal(deal);
  const history = historyRead(deal);
  const href = safeUrl(deal.priceEvidenceUrl);
  const siblingCount = allDeals.filter((other) => {
    if (other.id === deal.id) return false;
    return `${other.name} ${other.variant}`.trim().toLowerCase() === `${deal.name} ${deal.variant}`.trim().toLowerCase();
  }).length;
  const off = read.off === null ? '' : `<span class="off">−${read.off}%</span>`;

  return `<li class="deal deal--${read.grade}" data-deal-id="${esc(deal.id)}">
    <div class="deal-grade">
      ${gradeBadge(read)}
      <span class="meter" aria-hidden="true">${barsMarkup(read)}</span>
      <span class="score">${read.score}<span class="score-unit">/99</span></span>
    </div>
    <div class="deal-body">
      <h3 class="deal-name">
        <button class="deal-open" type="button" data-open-deal="${esc(deal.id)}" aria-haspopup="dialog">${esc(deal.name)}</button>
      </h3>
      <p class="deal-variant">${esc(deal.variant)}<span class="sep">·</span>${esc(deal.category)}${
        siblingCount > 0 ? `<span class="more-stores">${siblingCount + 1} stores</span>` : ''
      }</p>
      <p class="deal-meta">
        <span class="store">${esc(deal.store)}</span>
        <span class="sep" aria-hidden="true">·</span>
        ${stockMarkup(read)}
        <span class="sep" aria-hidden="true">·</span>
        <span class="checked">checked <time datetime="${esc(deal.checkedAt)}">${esc(formatChecked(deal.checkedAt))}</time></span>
      </p>
      ${history ? `<p class="deal-history deal-history--${history.position}">
        <span class="history-dot" aria-hidden="true"></span>${esc(history.headline)}
        <span class="history-count">${history.count} dated ${history.count === 1 ? 'record' : 'records'}</span>
      </p>` : ''}
    </div>
    <div class="deal-price">
      <p class="price-line"><span class="price-now">${money(deal.priceCents)}</span>${off}</p>
      <p class="price-was">ref. ${money(deal.referenceCents)}</p>
      <p class="deal-verdict verdict--${read.kind.id}" title="${esc(read.referenceFull)} — ${esc(read.asOf)}">
        <span>${esc(read.signal)}</span><span class="verdict-ref">· ${esc(read.reference)}</span>
      </p>
    </div>
    <div class="deal-actions">
      ${storeLink(deal, 'buy')}
      <span class="action-row">
        <button class="evidence-button" type="button" data-evidence="${esc(deal.id)}" aria-haspopup="dialog">Evidence</button>
        ${href ? `<a class="source-link" href="${esc(href)}" target="_blank" rel="noopener noreferrer">Price source<span aria-hidden="true"> ↗</span></a>` : '<span class="source-link source-link--missing">No source</span>'}
      </span>
    </div>
  </li>`;
}

export function renderSignalMix(mix, total) {
  const segments = mix
    .filter((kind) => kind.count > 0)
    .map(
      (kind) =>
        `<span class="mix-segment mix-segment--${esc(kind.id)}" style="width:${((kind.count / Math.max(1, total)) * 100).toFixed(2)}%"></span>`,
    )
    .join('');
  const legend = mix
    .map(
      (kind) => `<li>
        <span class="mix-swatch mix-swatch--${esc(kind.id)}" aria-hidden="true"></span>
        <span class="mix-label">${esc(kind.label)}</span>
        <span class="mix-count">${kind.count}</span>
      </li>`,
    )
    .join('');
  return `<div class="mix-bar" role="img" aria-label="Comparisons: ${mix
    .map((kind) => `${kind.count} ${kind.label.toLowerCase()}`)
    .join(', ')}">${segments}</div>
    <ul class="mix-legend">${legend}</ul>`;
}

export function renderSignalKey() {
  return `<ul class="signal-key">
    <li class="key key--history"><span class="key-top"><span class="mix-swatch mix-swatch--history" aria-hidden="true"></span><strong>Price history</strong><em>Historical</em></span><p>Recorded prices for the exact variant.</p></li>
    <li class="key key--other-store"><span class="key-top"><span class="mix-swatch mix-swatch--other-store" aria-hidden="true"></span><strong>Another store</strong><em>Market</em></span><p>Exact variant at another store.</p></li>
    <li class="key key--retailer-usual"><span class="key-top"><span class="mix-swatch mix-swatch--retailer-usual" aria-hidden="true"></span><strong>Store usual</strong><em>Markdown</em></span><p>Everyday price, not a record low.</p></li>
    <li class="key key--msrp"><span class="key-top"><span class="mix-swatch mix-swatch--msrp" aria-hidden="true"></span><strong>List price</strong><em>Weakest</em></span><p>List price only; weakest proof.</p></li>
  </ul>`;
}

function conditionsMarkup(deal) {
  if (deal.conditions) return `<p class="conditions">${esc(deal.conditions)}</p>`;
  return `<p class="conditions conditions--empty">No code, membership, or regional condition was recorded at check time.</p>`;
}

function siblingMarkup(deal, siblings) {
  if (siblings.length === 0) return '';
  return `<section class="evidence-section">
    <h3>Also tracked</h3>
    <ul class="sibling-list">
      ${siblings
        .map((other) => {
          const otherRead = assessDeal(other);
          const href = safeUrl(other.url);
          return `<li>
            <span class="sibling-store">${esc(other.store)}</span>
            <span class="sibling-price">${money(other.priceCents)}</span>
            <span class="sibling-off">${otherRead.off === null ? '—' : `−${otherRead.off}%`}</span>
            ${href ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">Open<span aria-hidden="true"> ↗</span></a>` : ''}
          </li>`;
        })
        .join('')}
    </ul>
    <p class="micro-note">Same name and variant, separately checked at each store.</p>
  </section>`;
}

function historyMarkup(history) {
  if (!history) return '';
  const rows = [...history.records].reverse().map((record) => {
    const href = safeUrl(record.sourceUrl);
    return `<li>
      <span class="history-date">${esc(dateLabel(record.date))}</span>
      <span class="history-price">${esc(usd(record.priceCents))}</span>
      <span class="history-merchant">${esc(record.merchant)}</span>
      <span class="history-variant">${esc(record.variantNote)}</span>
      ${href ? `<a class="history-source" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(record.sourceName)}<span aria-hidden="true"> ↗</span></a>` : `<span class="history-source">${esc(record.sourceName)}</span>`}
    </li>`;
  }).join('');

  return `<section class="evidence-section history-section">
    <h3>Dated price record <span class="history-tally">${history.count} independent ${history.count === 1 ? 'observation' : 'observations'}</span></h3>
    <p class="history-verdict history-verdict--${history.position}">${esc(history.headline)}</p>
    <ul class="history-list">${rows}</ul>
    <p class="micro-note">Published prices at a named merchant on a named day, for the variant each names${history.sameStore ? ' — this store’s own earlier price included' : ''}. A handful of dated observations, not a continuous price index.</p>
  </section>`;
}

export function renderEvidence(deal, allDeals) {
  const read = assessDeal(deal);
  const history = historyRead(deal);
  const siblings = allDeals.filter((other) => {
    if (other.id === deal.id) return false;
    return `${other.name} ${other.variant}`.trim().toLowerCase() === `${deal.name} ${deal.variant}`.trim().toLowerCase();
  });

  return `<header class="evidence-head">
      <div class="evidence-heading">
        <p class="evidence-kicker">Evidence file <span>·</span> ${esc(deal.id)}</p>
        <h2 id="evidence-title">${esc(deal.name)}</h2>
        <p class="evidence-variant">${esc(deal.variant)}<span class="sep">·</span>${esc(deal.category)}</p>
      </div>
      ${gradeBadge(read, true)}
    </header>

    <div class="evidence-verdict">
      <div>
        <p class="verdict-head">${esc(read.signal)}</p>
        <p class="verdict-read">${esc(read.read)}</p>
      </div>
      <div class="evidence-score" aria-label="Evidence score ${read.score} out of 99">
        <span class="score-big">${read.score}</span>
        <span class="score-caption">evidence<br>score /99</span>
        <span class="meter meter--large" aria-hidden="true">${barsMarkup(read)}</span>
      </div>
    </div>

    <div class="compare">
      <section class="compare-col compare-col--offer" aria-labelledby="offer-label">
        <p class="compare-label" id="offer-label">The offer <span>what you pay now</span></p>
        <p class="compare-price">${money(deal.priceCents)}</p>
        <p class="compare-sub">ref. ${money(deal.referenceCents)}<span class="off">${
          read.off === null ? '—' : `−${read.off}%`
        }</span></p>
        <dl class="compare-facts">
          <div><dt>Store</dt><dd>${esc(deal.store)}</dd></div>
          <div><dt>Availability</dt><dd>${stockMarkup(read)}</dd></div>
          <div><dt>Checked</dt><dd><time datetime="${esc(deal.checkedAt)}">${esc(formatChecked(deal.checkedAt))}</time></dd></div>
        </dl>
        ${sourceDoc(deal.priceEvidenceUrl, 'Read the sale price at', 'No price-source link was recorded.')}
      </section>

      <section class="compare-col compare-col--reference" aria-labelledby="reference-label">
        <p class="compare-label" id="reference-label">The comparison <span>${esc(read.kind.label)}</span></p>
        <p class="compare-price">${money(deal.referenceCents)}</p>
        <p class="compare-sub">${esc(read.referenceFull)}<span class="as-of">${esc(read.asOf)}</span></p>
        <dl class="compare-facts">
          <div><dt>Evidence type</dt><dd>${read.kind.historical ? 'Historical' : 'Not historical'}</dd></div>
          <div><dt>Date / window</dt><dd>${esc(deal.referenceAsOf || 'Not stated')}</dd></div>
        </dl>
        ${sourceDoc(deal.referenceUrl, 'Open the comparison at', 'No comparison link was recorded.')}
      </section>
    </div>

    <section class="evidence-section">
      <h3>Conditions at checkout</h3>
      ${conditionsMarkup(deal)}
    </section>

    <section class="evidence-section">
      <h3>Independent note</h3>
      <p class="evidence-note">${esc(deal.evidenceNote)}</p>
      ${deal.secondaryUrl && deal.secondaryNote ? `<p class="evidence-note">${esc(deal.secondaryNote)}</p>${sourceDoc(deal.secondaryUrl, 'Read the supporting listing at', '')}` : ''}
    </section>

    ${historyMarkup(history)}

    ${siblingMarkup(deal, siblings)}

    <footer class="evidence-footer">
      ${storeLink(deal, 'buy buy--large')}
      <p>Listing ${esc(deal.id)} · checked ${esc(formatDate(deal.checkedAt))}. Prices are in USD before tax and can change after the check time.</p>
    </footer>`;
}

export function renderEmpty(filters, total) {
  const bits = [];
  if (filters.query) bits.push(`“${filters.query.trim()}”`);
  if (filters.category) bits.push(`in ${filters.category}`);
  if (filters.store) bits.push(`at ${filters.store}`);
  if (filters.minDiscount) bits.push(`${filters.minDiscount}% off or more`);
  const described = bits.length ? bits.join(' ') : 'these filters';
  return `<div class="empty-inner">
      <p class="empty-kicker">No signal found</p>
      <h3>No deals match ${esc(described)}.</h3>
      <p>Try a lower discount threshold or clear one filter at a time. All ${total} checked ${total === 1 ? 'offer is' : 'offers are'} still here.</p>
      <button class="reset-strong" type="button" data-reset-filters>Clear all filters</button>
    </div>`;
}

export function renderOptions(values, allLabel) {
  return `<option value="">${esc(allLabel)}</option>${values
    .map((value) => `<option value="${esc(value)}">${esc(value)}</option>`)
    .join('')}`;
}

export function shortReference(deal) {
  return `${referenceShort(deal)} ${asOfText(deal)}`;
}
