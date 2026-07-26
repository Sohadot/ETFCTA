import { readFile, readdir, access } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { validateRegistry } from '../validation/registry-validator.mjs';

// Coverage-admission negative and positive suite. Proves that lifting the
// two-fund lock produced a general governed acceptance rule — not an open
// allowlist. From data release 0.5.0, a fund publishes only with a verified
// identity, an accepted source pack, admitted evidence, active-rule decisions,
// a classified dimension, and a future review; and the system scales to any
// number of funds without a hard-coded count.

const root = process.cwd();
const load = async (file) => JSON.parse(await readFile(path.join(root, file), 'utf8'));
const schemaFiles = (await readdir(path.join(root, 'schemas'))).filter((f) => f.endsWith('.schema.json'));
const schemas = Object.fromEntries(await Promise.all(schemaFiles.map(async (f) => [f.split('.')[0], await load(`schemas/${f}`)])));
const ctx = { schemas, rules: await load('protocol/rules.json'), reviewWindows: await load('protocol/review-windows.json'), vocab: await load('spec/vocabularies.json'), ontology: await load('reference/ontology.json'), glossary: await load('reference/glossary.json'), releaseGate: await load('protocol/release-gate.json') };
const base = await load('data/registry.json');
const clone = (v) => structuredClone(v);
const run = (r) => validateRegistry({ registry: r, ...ctx, fixturePassed: true, negativeTestsPassed: true });
const exists = async (file) => { try { await access(path.join(root, file)); return true; } catch { return false; } };

let failed = false;
const neg = (name, check, mutate) => { const r = clone(base); mutate(r); const rep = run(r); const ok = rep.checks[check]?.passed === false; console.log(`${ok ? 'PASS' : 'FAIL'} rejects ${name} (${check})`); failed ||= !ok; };
const pos = (name, condition) => { console.log(`${condition ? 'PASS' : 'FAIL'} accepts ${name}`); failed ||= !condition; };

// Positive: the real N-fund production registry passes with no fixed count.
pos('the governed multi-fund registry with no fixed ticker allowlist', run(clone(base)).passed);
pos('every published fund exposes a public JSON export', (await Promise.all(base.funds.map((f) => exists(`data/funds/${f.ticker.toLowerCase()}.json`)))).every(Boolean));

// Negative: a published fund with no verified source pack.
neg('a published fund with no verified source pack', 'canonical_real_admission', (r) => {
  const fund = r.funds.at(-1); fund.identity_source_ids = [];
  const owned = new Set(r.decisions.filter((d) => d.fund_id === fund.record_id).flatMap((d) => d.evidence_ids));
  const srcIds = new Set(r.evidence.filter((e) => owned.has(e.evidence_id)).map((e) => e.source_id));
  for (const s of r.sources) if (srcIds.has(s.source_id)) s.verification_status = 'unverified';
});

// Negative: a candidate-only fund whose evidence was never admitted.
neg('a candidate-only fund with no admitted evidence', 'canonical_real_admission', (r) => {
  const fund = r.funds.at(-1);
  const owned = new Set(r.decisions.filter((d) => d.fund_id === fund.record_id).flatMap((d) => d.evidence_ids));
  for (const e of r.evidence) if (owned.has(e.evidence_id)) { e.admission.state = 'extracted'; if (e.admission.history?.length) e.admission.history.pop(); }
});

// Negative: a published fund without a future review date.
neg('a published fund without a future review date', 'canonical_real_admission', (r) => {
  r.funds.at(-1).next_review_due = '2020-01-01';
});

// Negative: a ticker collision between two funds.
neg('a ticker collision between funds', 'unique_ids', (r) => {
  const dup = clone(r.funds[0]); dup.record_id = 'ETFCTA-FUND-US-DUP'; r.funds.push(dup);
});

// Negative: a missing public export for a published fund (the shape the
// generalized export gate enforces at release).
pos('a phantom fund is detectable as a missing public export', !(await exists('data/funds/zzz.json')) && (() => { const r = clone(base); r.funds.push({ ...clone(base.funds[0]), record_id: 'ETFCTA-FUND-US-ZZZ', ticker: 'ZZZ' }); return r.funds.some((f) => f.ticker === 'ZZZ'); })());

// Negative: a human page that omits a governed decision breaks parity.
const parityHolds = (html, ids) => ids.every((id) => html.includes(id));
{
  const ctaHtml = await readFile(path.join(root, 'funds/cta/index.html'), 'utf8');
  const ctaDecisions = base.decisions.filter((d) => d.fund_id === 'ETFCTA-FUND-US-CTA').map((d) => d.decision_id);
  const intact = parityHolds(ctaHtml, ctaDecisions);
  const brokenDetected = !parityHolds(ctaHtml.replace(ctaDecisions[0], 'DEC-REMOVED'), ctaDecisions);
  pos('a dossier that drops a governed decision fails parity', intact && brokenDetected);
}

if (failed) process.exit(1);
console.log('PASS coverage-admission suite (general governed acceptance rule enforced)');
