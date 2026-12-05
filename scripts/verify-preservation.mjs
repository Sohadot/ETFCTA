#!/usr/bin/env node
/**
 * Archive integrity and restoration verification for admitted sources.
 *
 * Distinguishes:
 * - Manifest validation passed/failed
 * - Restoration verification passed/failed/blocked
 *
 * A zero exit with warnings is NOT archival readiness. Independent-copy
 * restoration is claimed only when two distinct failure-domain copies are
 * restored and digest+length verified under ETFCTA_ARCHIVE_ROOT.
 */
import { createHash } from 'node:crypto';
import { readFile, access, realpath, stat, constants } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { validateSchema } from '../validation/schema-subset.mjs';

const root = process.cwd();
const load = async (rel) => JSON.parse(await readFile(path.join(root, rel), 'utf8'));
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

const registry = await load('data/registry.json');
const manifest = await load('integrity/preservation-copies.json');
const manifestSchema = await load('integrity/preservation-copies.schema.json');
const archiveRoot = process.env.ETFCTA_ARCHIVE_ROOT ? path.resolve(process.env.ETFCTA_ARCHIVE_ROOT) : null;
const strictTests = process.argv.includes('--strict-tests');

const errors = [];
const warnings = [];
let manifestValidation = 'passed';
let restorationOutcome = archiveRoot ? 'passed' : 'blocked';

const schemaErrors = validateSchema(manifest, manifestSchema, 'preservation-copies');
if (schemaErrors.length) {
  manifestValidation = 'failed';
  for (const error of schemaErrors) errors.push(`manifest schema: ${error}`);
  for (const error of errors) console.log(`FAIL ${error}`);
  console.log('manifest_validation=failed');
  console.log('restoration_verification=blocked');
  process.exit(1);
}

const sourceIds = manifest.entries.map((e) => e.source_id);
if (new Set(sourceIds).size !== sourceIds.length) {
  manifestValidation = 'failed';
  errors.push('manifest contains duplicate source_id entries');
}

const bySource = new Map(manifest.entries.map((e) => [e.source_id, e]));
const report = [];

const resolveContainedPath = async (relativePath) => {
  if (!archiveRoot) throw new Error('archive root unset');
  if (!relativePath || path.isAbsolute(relativePath) || relativePath.split(/[\\/]/).includes('..')) {
    throw new Error(`path escapes archive root: ${relativePath}`);
  }
  const abs = path.resolve(archiveRoot, relativePath);
  const rootReal = await realpath(archiveRoot);
  let targetReal;
  try {
    targetReal = await realpath(abs);
  } catch {
    throw new Error(`archive object not readable: ${relativePath}`);
  }
  const rel = path.relative(rootReal, targetReal);
  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error(`symlink or path escapes archive root: ${relativePath}`);
  }
  return targetReal;
};

for (const source of registry.sources) {
  const entry = bySource.get(source.source_id);
  const row = {
    source_id: source.source_id,
    registry_preservation: source.preservation?.status ?? null,
    recovery_status: entry?.recovery_status ?? null,
    restoration_verification: entry?.restoration_verification ?? null,
    independent_copies_verified: 0,
    claim: 'independent_copy_restoration_not_demonstrated'
  };

  if (!entry) {
    warnings.push(`${source.source_id}: canonical source absent from preservation-copies inventory`);
  } else {
    const registrySha = source.preservation?.document_sha256 ?? source.document_sha256 ?? null;
    if (entry.sha256 && registrySha && entry.sha256 !== registrySha && entry.recovery_status !== 'digest_mismatch_unresolved') {
      errors.push(`${source.source_id}: manifest digest differs from registry without digest_mismatch_unresolved status`);
    }

    const copyIds = (entry.copies ?? []).map((c) => c.copy_id);
    if (new Set(copyIds).size !== copyIds.length) {
      manifestValidation = 'failed';
      errors.push(`${source.source_id}: duplicate copy_id values`);
    }
    const archiveRefs = (entry.copies ?? []).map((c) => c.archive_reference);
    if (new Set(archiveRefs).size !== archiveRefs.length) {
      manifestValidation = 'failed';
      errors.push(`${source.source_id}: duplicate archive_reference values`);
    }

    const domains = new Set();
    for (const copy of entry.copies ?? []) {
      if (!copy.failure_domain) {
        errors.push(`${source.source_id}/${copy.copy_id}: failure_domain is required to assert storage independence`);
        continue;
      }
      if (domains.has(copy.failure_domain)) {
        errors.push(`${source.source_id}: failure_domain ${copy.failure_domain} reused; copies are not independent`);
      }
      domains.add(copy.failure_domain);
      if (copy.independent !== true) {
        warnings.push(`${source.source_id}/${copy.copy_id}: independent!=true; ignored for restoration threshold`);
      }
    }

    if (entry.recovery_status === 'recoverable' && domains.size < 2) {
      errors.push(`${source.source_id}: recovery_status=recoverable requires two distinct failure domains`);
    }
    if (entry.restoration_verification === 'passed' && domains.size < 2) {
      errors.push(`${source.source_id}: restoration_verification=passed claimed without two independent failure domains`);
    }

    const verifiedRealPaths = new Set();
    if (archiveRoot) {
      for (const copy of entry.copies ?? []) {
        if (copy.independent !== true) continue;
        try {
          const abs = await resolveContainedPath(copy.relative_path);
          if (verifiedRealPaths.has(abs)) {
            errors.push(`${source.source_id}/${copy.copy_id}: duplicate recovery object (same real path as another copy)`);
            restorationOutcome = 'failed';
            continue;
          }
          const bytes = await readFile(abs);
          const info = await stat(abs);
          const digest = sha256(bytes);
          if (entry.byte_length != null && info.size !== entry.byte_length) {
            errors.push(`${source.source_id}/${copy.copy_id}: byte-length mismatch actual=${info.size} expected=${entry.byte_length}`);
            restorationOutcome = 'failed';
            continue;
          }
          if (digest !== entry.sha256) {
            errors.push(`${source.source_id}/${copy.copy_id}: digest mismatch actual=${digest}`);
            restorationOutcome = 'failed';
            continue;
          }
          verifiedRealPaths.add(abs);
          row.independent_copies_verified += 1;
        } catch (error) {
          errors.push(`${source.source_id}/${copy.copy_id}: ${error.message}`);
          restorationOutcome = 'failed';
        }
      }
    }

    if (entry.restoration_verification === 'passed') {
      if (!archiveRoot) {
        warnings.push(`${source.source_id}: restoration_verification=passed cannot be confirmed without ETFCTA_ARCHIVE_ROOT`);
        restorationOutcome = 'blocked';
      } else if (row.independent_copies_verified < 2) {
        errors.push(`${source.source_id}: passed restoration claimed but fewer than two independent copies verified`);
        restorationOutcome = 'failed';
      }
    }

    if (entry.recovery_status === 'digest_mismatch_unresolved') {
      warnings.push(`${source.source_id}: historical digest reconciliation unresolved; original reviewed bytes not verified recoverable`);
    }
    if (row.independent_copies_verified >= 2) row.claim = 'two_independent_copies_restored_and_verified';
    else if (domains.size >= 2) row.claim = 'two_independent_domains_declared_not_restored_in_this_run';
  }

  report.push(row);
}

console.log(`Preservation verification report (registry_sources=${registry.sources.length}; manifest_entries=${manifest.entries.length})`);
console.log(`manifest_validation=${manifestValidation}`);
console.log(`restoration_verification=${restorationOutcome}`);
for (const row of report) {
  console.log(`- ${row.source_id}: registry=${row.registry_preservation} recovery=${row.recovery_status ?? 'n/a'} independent_verified=${row.independent_copies_verified} claim=${row.claim}`);
}
for (const warning of warnings) console.log(`WARN ${warning}`);
for (const error of errors) console.log(`FAIL ${error}`);
if (!archiveRoot) console.log('NOTE ETFCTA_ARCHIVE_ROOT unset; restoration verification blocked (not passed).');
console.log('NOTE Exit 0 with warnings is not proof of archival readiness.');

if (errors.length) process.exit(1);
if (strictTests && warnings.length) process.exit(2);
console.log(`PASS preservation verification (manifest_validation=${manifestValidation}; restoration_verification=${restorationOutcome}; warnings=${warnings.length})`);
