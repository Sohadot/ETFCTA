import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { validateRegistry } from '../validation/registry-validator.mjs';
import { computeReviewSubjectDigest } from '../validation/review-subject-digest.mjs';

const root = process.cwd();
const load = async (file) => JSON.parse(await readFile(path.join(root, file), 'utf8'));

export async function loadReviewContext() {
  const schemaFiles = (await readdir(path.join(root, 'schemas'))).filter((f) => f.endsWith('.schema.json'));
  const schemas = Object.fromEntries(await Promise.all(schemaFiles.map(async (f) => [f.split('.')[0], await load(`schemas/${f}`)])));
  return {
    schemas,
    rules: await load('protocol/rules.json'),
    reviewWindows: await load('protocol/review-windows.json'),
    vocab: await load('spec/vocabularies.json'),
    ontology: await load('reference/ontology.json'),
    glossary: await load('reference/glossary.json'),
    releaseGate: await load('protocol/release-gate.json'),
    reviewSchema: await load('governance/REVIEW-OUTCOME-SCHEMA.json'),
    appointmentSchema: await load('governance/REVIEWER-APPOINTMENT-SCHEMA.json'),
    registry: await load('data/registry.json')
  };
}

export const clone = (value) => structuredClone(value);
export const REVIEWER = 'INDEPENDENT-REVIEWER-A';
export const OTHER_REVIEWER = 'INDEPENDENT-REVIEWER-B';
export const TARGET = 'DEC-CTA-SF-001';
export const CHANGE = 'CHG-CTA-ADMISSION-012';

export const appointment = (over = {}) => ({
  appointment_id: 'APR-TEST-001',
  reviewer_identity: REVIEWER,
  effective_from: '2026-01-01',
  effective_to: null,
  revoked_at: null,
  qualification_verification_ref: 'DEC-ETFCTA-TEST-APPOINTMENT',
  conflict_status: 'none_declared',
  identity_verification_status: 'human_verified',
  approval_reference: 'signed-appointment:TEST:2026-01-01',
  ...over
});

export const appointedRegister = (reviews, appointments = [appointment()], status = 'appointed') => ({
  reviewer_appointment_status: status,
  appointments,
  reviews
});

let cachedRules = null;
export async function ensureRules() {
  if (!cachedRules) cachedRules = await load('protocol/rules.json');
  return cachedRules;
}

export function digestFor(registry, kind, id, rules = cachedRules) {
  const record = kind === 'decision'
    ? registry.decisions.find((item) => item.decision_id === id)
    : registry.changes.find((item) => item.event_id === id);
  return computeReviewSubjectDigest(kind, record, registry, { rules });
}

export function baseReview(registry, over = {}, rules = cachedRules) {
  const targetKind = over.target_kind ?? 'decision';
  const targetId = over.target_id ?? TARGET;
  const digest = over.target_content_digest ?? digestFor(registry, targetKind, targetId, rules);
  return {
    review_id: 'IRV-GATE-001',
    review_purpose: 'mandatory',
    record_class: 'production',
    target_kind: targetKind,
    target_id: targetId,
    target_content_digest: digest,
    triggers: ['legal_or_regulatory_sensitivity'],
    reviewer_identity: REVIEWER,
    qualification_basis: 'CFA charterholder with managed-futures disclosure experience',
    conflict_present: false,
    conflict_disclosure: 'none',
    scope_reviewed: 'CTA strategy-family classification and its evidence',
    evidence_reviewed: ['EVD-CTA-SF-001'],
    agreement: 'agree',
    reasoning: 'The primary disclosure supports the trend-following result under ECS-SF-R01.',
    limitations: [],
    date: '2026-07-26',
    recorded_at: '2026-07-26T15:00:00.000Z',
    sequence: 1,
    approval_record: `signed:${REVIEWER}:2026-07-26`,
    outcome: 'approved',
    ...over,
    target_content_digest: over.target_content_digest ?? digest
  };
}

export function runIndependentReview(ctx, registry, register) {
  const { registry: _ignoredProductionRegistry, ...gateCtx } = ctx;
  return validateRegistry({
    ...gateCtx,
    registry,
    reviewRegister: register,
    fixturePassed: true,
    negativeTestsPassed: true
  }).checks.independent_review;
}
