import { readFile } from 'node:fs/promises';
import process from 'node:process';

// Human/JSON parity gate.
//
// Guarantees that the published fund dossiers, evidence trails, and change
// timelines cannot drift from the canonical registry: every governed decision
// and evidence identifier the registry holds for a fund must appear in that
// fund's human pages, and those pages may not display an identifier the
// registry does not hold for the fund. This closes the KNOWN_LIMITATIONS item
// that human/JSON parity was not yet automated.

const registry = JSON.parse(await readFile('data/registry.json', 'utf8'));
const read = async (path) => { try { return await readFile(path, 'utf8'); } catch { return null; } };
const errors = [];
const fail = (message) => errors.push(message);
const foundIds = (html, re) => new Set(html.match(re) ?? []);

for (const fund of registry.funds) {
  const ticker = fund.ticker.toLowerCase();
  const decisions = registry.decisions.filter((d) => d.fund_id === fund.record_id);
  const changes = registry.changes.filter((c) => c.fund_id === fund.record_id);
  const decisionIds = new Set(decisions.map((d) => d.decision_id));
  const evidenceIds = new Set(decisions.flatMap((d) => d.evidence_ids));
  const decRe = new RegExp(`DEC-${fund.ticker}-[A-Z0-9-]+`, 'g');
  const evdRe = new RegExp(`EVD-${fund.ticker}-[A-Z0-9-]+`, 'g');

  const dossier = `funds/${ticker}/index.html`;
  const trail = `funds/${ticker}/trail.html`;
  const changesPage = `funds/${ticker}/changes/index.html`;
  const publicExport = `data/funds/${ticker}.json`;

  // Every decision identifier must be present on the dossier, trail, and change
  // timeline; none of those pages may show a decision the registry does not own.
  for (const page of [dossier, trail, changesPage]) {
    const html = await read(page);
    if (html === null) { fail(`${page}: page is missing`); continue; }
    const shown = foundIds(html, decRe);
    for (const id of decisionIds) if (!shown.has(id)) fail(`${page}: registry decision ${id} is not published`);
    for (const id of shown) if (!decisionIds.has(id)) fail(`${page}: publishes ${id} which is not a registry decision for ${fund.ticker}`);
  }

  // The evidence trail must publish every admitted evidence record behind the
  // decisions, including corroborating records, and nothing beyond them.
  const trailHtml = await read(trail);
  if (trailHtml !== null) {
    const shown = foundIds(trailHtml, evdRe);
    for (const id of evidenceIds) if (!shown.has(id)) fail(`${trail}: admitted evidence ${id} is not published`);
    for (const id of shown) if (!evidenceIds.has(id)) fail(`${trail}: publishes ${id} which supports no ${fund.ticker} decision`);
  }

  // The change timeline must name every admitted change's resulting decision.
  const changesHtml = await read(changesPage);
  if (changesHtml !== null) for (const change of changes) if (!changesHtml.includes(change.new_decision_id)) fail(`${changesPage}: admitted change ${change.event_id} decision ${change.new_decision_id} is not published`);

  // The public JSON projection must carry the same decision and change counts.
  const raw = await read(publicExport);
  if (raw === null) { fail(`${publicExport}: public export is missing`); continue; }
  const projection = JSON.parse(raw);
  if (projection.decisions.length !== decisions.length) fail(`${publicExport}: decision count ${projection.decisions.length} != registry ${decisions.length}`);
  if (projection.changes.length !== changes.length) fail(`${publicExport}: change count ${projection.changes.length} != registry ${changes.length}`);
}

if (errors.length) { errors.forEach((error) => console.error(`FAIL parity ${error}`)); process.exit(1); }
console.log(`PASS human/JSON dossier parity (${registry.funds.length} funds, ${registry.decisions.length} decisions, ${registry.evidence.length} evidence records)`);
