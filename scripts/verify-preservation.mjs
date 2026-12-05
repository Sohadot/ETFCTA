#!/usr/bin/env node
/**
 * Archive integrity and restoration verification for admitted sources.
 *
 * Outcomes (distinct):
 * - manifest_validation: passed|failed
 * - file_verification: passed|failed|blocked|not_run
 * - independent_copy_restoration: passed|failed|blocked|not_run
 * - archival_readiness: ready|not_ready
 *
 * Exit 0 with warnings is NEVER archival readiness.
 * An existing but empty archive root does not yield restoration success.
 * Distinct paths / failure_domain labels alone do not prove storage independence.
 */
import { createHash } from 'node:crypto';
import { readFile, realpath, stat, readdir } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { validateSchema } from '../validation/schema-subset.mjs';

const root = process.cwd();
const load = async (rel) => JSON.parse(await readFile(path.join(root, rel), 'utf8'));
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

const registry = await load('data/registry.json');
const manifest = await load('integrity/preservation-copies.json');
const manifestSchema = await load('integrity/preservation-copies.schema.json');
const archiveRootEnv = process.env.ETFCTA_ARCHIVE_ROOT;
const archiveRoot = archiveRootEnv ? path.resolve(archiveRootEnv) : null;

const errors = [];
const warnings = [];
let manifestValidation = 'passed';
let fileVerification = 'not_run';
let independentCopyRestoration = 'not_run';
let archivalReadiness = 'not_ready';

const schemaErrors = validateSchema(manifest, manifestSchema, 'preservation-copies');
if (schemaErrors.length) {
  manifestValidation = 'failed';
  for (const error of schemaErrors) errors.push(`manifest schema: ${error}`);
  for (const error of errors) console.log(`FAIL ${error}`);
  console.log('manifest_validation=failed');
  console.log('file_verification=blocked');
  console.log('independent_copy_restoration=blocked');
  console.log('archival_readiness=not_ready');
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

const objectIdentity = async (absPath) => {
  const info = await stat(absPath);
  return {
    realPath: absPath,
    dev: info.dev,
    ino: info.ino,
    nlink: info.nlink,
    size: info.size
  };
};

let archiveRootEmpty = false;
if (archiveRoot) {
  try {
    const entries = await readdir(archiveRoot);
    archiveRootEmpty = entries.length === 0;
    if (archiveRootEmpty) {
      independentCopyRestoration = 'blocked';
      fileVerification = 'blocked';
      errors.push('ETFCTA_ARCHIVE_ROOT exists but is empty; restoration cannot succeed');
    }
  } catch {
    independentCopyRestoration = 'failed';
    fileVerification = 'failed';
    errors.push('ETFCTA_ARCHIVE_ROOT is not a readable directory');
  }
} else {
  independentCopyRestoration = 'blocked';
  fileVerification = 'blocked';
  warnings.push('ETFCTA_ARCHIVE_ROOT unset; file verification and restoration blocked');
}

let anyFileVerified = false;
let anyFileFailed = false;
let sourcesWithTwoIndependent = 0;
let sourcesNeedingRecovery = 0;

for (const source of registry.sources) {
  const entry = bySource.get(source.source_id);
  const row = {
    source_id: source.source_id,
    registry_preservation: source.preservation?.status ?? null,
    recovery_status: entry?.recovery_status ?? null,
    restoration_verification: entry?.restoration_verification ?? null,
    files_verified: 0,
    independent_copies_verified: 0,
    claim: 'independent_copy_restoration_not_demonstrated'
  };

  if (!entry) {
    warnings.push(`${source.source_id}: canonical source absent from preservation-copies inventory`);
    report.push(row);
    continue;
  }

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
      errors.push(`${source.source_id}/${copy.copy_id}: failure_domain is required`);
      continue;
    }
    if (domains.has(copy.failure_domain)) {
      errors.push(`${source.source_id}: failure_domain ${copy.failure_domain} reused; declared domains are not distinct`);
    }
    domains.add(copy.failure_domain);
  }

  if (['recoverable', 'partial'].includes(entry.recovery_status) || entry.restoration_verification === 'passed') {
    sourcesNeedingRecovery += 1;
  }

  if (entry.recovery_status === 'recoverable' && domains.size < 2) {
    errors.push(`${source.source_id}: recovery_status=recoverable requires two distinct failure domains`);
  }
  if (entry.restoration_verification === 'passed' && domains.size < 2) {
    errors.push(`${source.source_id}: restoration_verification=passed claimed without two distinct failure domains`);
  }
  if (entry.restoration_verification === 'passed' && !(entry.copies ?? []).every((c) => c.storage_independence_evidence)) {
    errors.push(`${source.source_id}: production restoration claim requires storage_independence_evidence on each copy`);
  }

  const verifiedIdentities = [];
  if (archiveRoot && !archiveRootEmpty) {
    for (const copy of entry.copies ?? []) {
      try {
        const abs = await resolveContainedPath(copy.relative_path);
        const identity = await objectIdentity(abs);
        const bytes = await readFile(abs);
        const digest = sha256(bytes);
        if (entry.byte_length != null && identity.size !== entry.byte_length) {
          anyFileFailed = true;
          errors.push(`${source.source_id}/${copy.copy_id}: byte-length mismatch actual=${identity.size} expected=${entry.byte_length}`);
          continue;
        }
        if (entry.sha256 && digest !== entry.sha256) {
          anyFileFailed = true;
          errors.push(`${source.source_id}/${copy.copy_id}: digest mismatch actual=${digest}`);
          continue;
        }
        anyFileVerified = true;
        row.files_verified += 1;

        const duplicateObject = verifiedIdentities.find((item) =>
          (item.realPath === identity.realPath)
          || (item.dev === identity.dev && item.ino === identity.ino)
        );
        if (duplicateObject) {
          anyFileFailed = true;
          errors.push(`${source.source_id}/${copy.copy_id}: duplicate underlying file object (hard-link or alias of ${duplicateObject.copy_id})`);
          continue;
        }

        // Storage independence for production restoration: require distinct
        // device IDs observed from the filesystem, not merely path/domain labels.
        const evidence = copy.storage_independence_evidence;
        if (copy.independent === true && evidence?.method === 'filesystem_device_id') {
          verifiedIdentities.push({ ...identity, copy_id: copy.copy_id, independent: true, deviceKey: `${identity.dev}` });
        } else if (copy.independent === true) {
          warnings.push(`${source.source_id}/${copy.copy_id}: independent flag ignored for restoration without verifiable storage_independence_evidence`);
          verifiedIdentities.push({ ...identity, copy_id: copy.copy_id, independent: false, deviceKey: null });
        } else {
          verifiedIdentities.push({ ...identity, copy_id: copy.copy_id, independent: false, deviceKey: null });
        }
      } catch (error) {
        anyFileFailed = true;
        errors.push(`${source.source_id}/${copy.copy_id}: ${error.message}`);
      }
    }

    const independentVerified = verifiedIdentities.filter((item) => item.independent);
    const deviceKeys = new Set(independentVerified.map((item) => item.deviceKey).filter(Boolean));
    if (independentVerified.length >= 2 && deviceKeys.size >= 2) {
      row.independent_copies_verified = independentVerified.length;
      sourcesWithTwoIndependent += 1;
      row.claim = 'two_independent_copies_restored_and_verified';
    } else if (independentVerified.length >= 2 && deviceKeys.size < 2) {
      errors.push(`${source.source_id}: copies share filesystem device identity; path/domain labels are not proof of independent storage`);
      row.claim = 'declared_independent_copies_not_storage_independent';
    } else if (domains.size >= 2) {
      row.claim = 'two_domains_declared_not_restored_with_verifiable_independence';
    }
  }

  if (entry.restoration_verification === 'passed' && row.independent_copies_verified < 2) {
    errors.push(`${source.source_id}: passed restoration claimed but verifiable independent-copy restoration did not succeed`);
  }
  if (entry.recovery_status === 'digest_mismatch_unresolved') {
    warnings.push(`${source.source_id}: historical digest reconciliation unresolved; original reviewed bytes not verified recoverable`);
  }
  if ((entry.copies?.length ?? 0) === 0 && ['recoverable', 'partial'].includes(entry.recovery_status)) {
    warnings.push(`${source.source_id}: recovery_status=${entry.recovery_status} but no copies are listed; remains blocked`);
  }

  report.push(row);
}

if (archiveRoot && !archiveRootEmpty) {
  fileVerification = anyFileFailed ? 'failed' : (anyFileVerified ? 'passed' : 'blocked');
  if (sourcesNeedingRecovery === 0) {
    independentCopyRestoration = 'blocked';
  } else if (sourcesWithTwoIndependent >= sourcesNeedingRecovery && sourcesNeedingRecovery > 0) {
    independentCopyRestoration = anyFileFailed ? 'failed' : 'passed';
  } else if (sourcesWithTwoIndependent > 0) {
    independentCopyRestoration = 'failed';
  } else {
    independentCopyRestoration = 'blocked';
  }
}

archivalReadiness = (
  manifestValidation === 'passed'
  && fileVerification === 'passed'
  && independentCopyRestoration === 'passed'
  && errors.length === 0
) ? 'ready' : 'not_ready';

console.log(`Preservation verification report (registry_sources=${registry.sources.length}; manifest_entries=${manifest.entries.length})`);
console.log(`manifest_validation=${manifestValidation}`);
console.log(`file_verification=${fileVerification}`);
console.log(`independent_copy_restoration=${independentCopyRestoration}`);
console.log(`archival_readiness=${archivalReadiness}`);
for (const row of report) {
  console.log(`- ${row.source_id}: registry=${row.registry_preservation} recovery=${row.recovery_status ?? 'n/a'} files_verified=${row.files_verified} independent_verified=${row.independent_copies_verified} claim=${row.claim}`);
}
for (const warning of warnings) console.log(`WARN ${warning}`);
for (const error of errors) console.log(`FAIL ${error}`);
console.log('NOTE Exit 0 with warnings is not proof of archival readiness.');

if (errors.length) process.exit(1);
if (archivalReadiness !== 'ready') {
  console.log(`PASS preservation verification checks without readiness claim (archival_readiness=${archivalReadiness})`);
} else {
  console.log('PASS preservation verification (archival_readiness=ready)');
}
