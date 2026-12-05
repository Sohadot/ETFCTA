#!/usr/bin/env node
/**
 * Archive integrity and restoration verification for admitted sources.
 *
 * Policy alignment (DATA-PRESERVATION-AND-ARCHIVAL-CONTINUITY):
 * - Continuity requires at least two independently recoverable copies.
 * - A checksum alone is not proof that a document remains recoverable.
 * - This tool never claims independent-copy restoration unless both copies
 *   have been restored from distinct archive references and digest-matched.
 *
 * Usage:
 *   node scripts/verify-preservation.mjs
 *   ETFCTA_ARCHIVE_ROOT=/path/to/restricted/archive node scripts/verify-preservation.mjs
 *
 * Restricted evidence bytes must remain outside the public repository.
 */
import { createHash } from 'node:crypto';
import { readFile, access, constants } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const load = async (rel) => JSON.parse(await readFile(path.join(root, rel), 'utf8'));
const digestFile = async (abs) => createHash('sha256').update(await readFile(abs)).digest('hex');

const registry = await load('data/registry.json');
const manifest = await load('integrity/preservation-copies.json');
const archiveRoot = process.env.ETFCTA_ARCHIVE_ROOT ? path.resolve(process.env.ETFCTA_ARCHIVE_ROOT) : null;

const errors = [];
const warnings = [];
const report = [];

const bySource = new Map(manifest.entries.map((e) => [e.source_id, e]));

for (const source of registry.sources) {
  const preserved = source.preservation?.status === 'preserved';
  const entry = bySource.get(source.source_id);
  const row = {
    source_id: source.source_id,
    registry_preservation: source.preservation?.status ?? null,
    registry_sha256: source.preservation?.document_sha256 ?? source.document_sha256 ?? null,
    manifest_present: Boolean(entry),
    recovery_status: entry?.recovery_status ?? null,
    restoration_verification: entry?.restoration_verification ?? null,
    independent_copies_declared: entry?.copies?.filter((c) => c.independent).length ?? 0,
    copies_digest_verified: 0,
    claim: null
  };

  if (preserved) {
    if (!/^[a-f0-9]{64}$/.test(source.preservation?.document_sha256 ?? '')) {
      errors.push(`${source.source_id}: preserved source lacks a valid SHA-256 in the registry`);
    }
    if (!entry) {
      warnings.push(`${source.source_id}: preserved in registry but absent from integrity/preservation-copies.json`);
    } else if (entry.sha256 !== source.preservation.document_sha256) {
      errors.push(`${source.source_id}: manifest historical digest differs from registry preservation digest`);
    }
  }

  if (entry) {
    const independent = (entry.copies ?? []).filter((c) => c.independent);
    if (independent.length < 2 && entry.recovery_status === 'recoverable') {
      errors.push(`${source.source_id}: recovery_status=recoverable requires at least two independent copies`);
    }
    if (entry.restoration_verification === 'passed') {
      if (independent.length < 2) {
        errors.push(`${source.source_id}: restoration_verification=passed is claimed without two independent copies`);
      }
    }

    if (archiveRoot) {
      for (const copy of entry.copies ?? []) {
        if (!copy.relative_path) {
          warnings.push(`${source.source_id}/${copy.copy_id}: no relative_path; cannot restore-verify`);
          continue;
        }
        const abs = path.join(archiveRoot, copy.relative_path);
        try {
          await access(abs, constants.R_OK);
          const actual = await digestFile(abs);
          if (actual !== entry.sha256) {
            errors.push(`${source.source_id}/${copy.copy_id}: restored digest ${actual} != historical ${entry.sha256}`);
          } else {
            row.copies_digest_verified += 1;
          }
        } catch {
          errors.push(`${source.source_id}/${copy.copy_id}: archive object not readable at ETFCTA_ARCHIVE_ROOT/${copy.relative_path}`);
        }
      }
    }

    if (entry.restoration_verification === 'passed' && row.copies_digest_verified < 2) {
      // Only enforceable when archive root is available; otherwise treat as blocked claim.
      if (archiveRoot) {
        errors.push(`${source.source_id}: passed restoration claimed but fewer than two copies digest-verified in this run`);
      } else {
        warnings.push(`${source.source_id}: restoration_verification=passed cannot be confirmed without ETFCTA_ARCHIVE_ROOT`);
      }
    }

    if (entry.recovery_status === 'digest_mismatch_unresolved') {
      warnings.push(`${source.source_id}: historical digest reconciliation unresolved; original reviewed bytes not verified recoverable`);
    }
  }

  if (row.copies_digest_verified >= 2) row.claim = 'two_independent_copies_restored_and_verified';
  else if (row.independent_copies_declared >= 2) row.claim = 'two_copies_declared_not_restored_in_this_run';
  else row.claim = 'independent_copy_restoration_not_demonstrated';

  report.push(row);
}

console.log(`Preservation verification report (${report.length} registry sources; manifest entries=${manifest.entries.length})`);
for (const row of report.filter((r) => r.registry_preservation === 'preserved' || r.manifest_present)) {
  console.log(`- ${row.source_id}: registry=${row.registry_preservation} recovery=${row.recovery_status ?? 'n/a'} verified_copies=${row.copies_digest_verified} claim=${row.claim}`);
}
for (const warning of warnings) console.log(`WARN ${warning}`);
for (const error of errors) console.log(`FAIL ${error}`);

if (!archiveRoot) {
  console.log('NOTE ETFCTA_ARCHIVE_ROOT unset; restore tests against restricted copies were not executed.');
}

if (errors.length) {
  process.exit(1);
}
console.log(`PASS preservation verification (${warnings.length} warning(s); no false restoration claims)`);
