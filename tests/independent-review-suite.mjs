import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { validateRegistry } from '../validation/registry-validator.mjs';

// Independent-review gate suite. Proves that a review-triggering state cannot
// publish without a valid, independent, approving review — and that a correct
// review record clears the gate. Synthetic appointment and reviewer identities
// exercise the gate only; they are not production appointments.

const root = process.cwd();
const load = async (file) => JSON.parse(await readFile(path.join(root, file), 'utf8'));
const schemaFiles = (await readdir(path.join(root, 'schemas'))).filter((f) => f.endsWith('.schema.json'));
const schemas = Object.fromEntries(await Promise.all(schemaFiles.map(async (f) => [f.split('.')[0], await load(`schemas/${f}`)])));
const reviewSchema = await load('governance/REVIEW-OUTCOME-SCHEMA.json');
const ctx = { schemas, rules: await load('protocol/rules.json'), reviewWindows: await load('protocol/review-windows.json'), vocab: await load('spec/vocabularies.json'), ontology: await load('reference/ontology.json'), glossary: await load('reference/glossary.json'), releaseGate: await load('protocol/release-gate.json'), reviewSchema };
const registry = await load('data/registry.json');
const clone = (v) => structuredClone(v);

const TARGET = 'DEC-CTA-SF-001';
const REVIEWER = 'INDEPENDENT-REVIEWER-A';
const withTrigger = () => { const r = clone(registry); r.decisions.find((d) => d.decision_id === TARGET).review_triggers = ['legal_or_regulatory_sensitivity']; return r; };
const validReview = () => ({ review_id: 'IRV-GATE-001', target_kind: 'decision', target_id: TARGET, triggers: ['legal_or_regulatory_sensitivity'], reviewer_identity: REVIEWER, qualification_basis: 'CFA charterholder with managed-futures disclosure experience', conflict_present: false, conflict_disclosure: 'none', scope_reviewed: 'CTA strategy-family classification and its evidence', evidence_reviewed: ['EVD-CTA-SF-001'], agreement: 'agree', reasoning: 'The primary disclosure supports the trend-following result under ECS-SF-R01.', limitations: [], date: '2026-07-26', approval_record: 'signed:INDEPENDENT-REVIEWER-A:2026-07-26', outcome: 'approved' });
const appointedRegister = (reviews) => ({ reviewer_appointment_status: 'appointed', appointed_reviewers: [REVIEWER], reviews });

const run = (r, register) => validateRegistry({ registry: r, ...ctx, reviewRegister: register, fixturePassed: true, negativeTestsPassed: true }).checks.independent_review;

let failed = false;
const neg = (name, r, register) => { const ok = run(r, register).passed === false; console.log(`${ok ? 'PASS' : 'FAIL'} rejects ${name}`); failed ||= !ok; };
const pos = (name, r, register) => { const ok = run(r, register).passed === true; console.log(`${ok ? 'PASS' : 'FAIL'} accepts ${name}`); failed ||= !ok; };

pos('a registry with no review-triggering state', clone(registry), { reviewer_appointment_status: 'not_appointed', appointed_reviewers: [], reviews: [] });
pos('a triggered state with a valid independent approving review', withTrigger(), appointedRegister([validReview()]));

neg('a triggered state with no second review', withTrigger(), appointedRegister([]));
neg('a reviewer who is the classifier of the decision', withTrigger(), appointedRegister([{ ...validReview(), reviewer_identity: 'ACT-ETFCTA-OPERATOR-001' }]));
neg('an undisclosed conflict of interest', withTrigger(), appointedRegister([{ ...validReview(), conflict_present: true, conflict_disclosure: '' }]));
neg('a reviewer modifying a decision without a reviewed evidence trail', withTrigger(), appointedRegister([{ ...validReview(), evidence_reviewed: [] }]));
neg('a review with no scope or rationale', withTrigger(), appointedRegister([{ ...validReview(), scope_reviewed: '', reasoning: '' }]));
neg('an approved outcome despite an unresolved conflict', withTrigger(), appointedRegister([{ ...validReview(), conflict_present: true, conflict_disclosure: 'holds shares in the issuer', outcome: 'approved' }]));
neg('a recused reviewer that still authorized the decision', withTrigger(), appointedRegister([{ ...validReview(), conflict_present: true, conflict_disclosure: 'advises the issuer', outcome: 'recused' }]));

if (failed) process.exit(1);
console.log('PASS independent-review suite (triggered states require a valid independent review)');
