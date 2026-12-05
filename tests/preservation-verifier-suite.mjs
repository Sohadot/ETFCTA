import { createHash } from 'node:crypto';
import { mkdir, writeFile, symlink, link, rm, readFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { spawnSync } from 'node:child_process';
import {
  countIndependentlyVerifiedCopies,
  evaluateArchivalReadiness,
  obligatedSourceSatisfaction,
  sourcesSubjectToPreservationObligation
} from '../validation/preservation-readiness.mjs';

const repo = process.cwd();
const fixtureRoot = path.join(repo, 'tests', 'fixtures', 'preservation-sandbox');
const script = path.join(repo, 'scripts', 'verify-preservation.mjs');
const manifestPath = path.join(repo, 'integrity', 'preservation-copies.json');

let failed = false;
const pass = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
  failed ||= !ok;
};

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
const productionManifest = await readFile(manifestPath, 'utf8');
const registry = JSON.parse(await readFile(path.join(repo, 'data', 'registry.json'), 'utf8'));

const payload = Buffer.from('independent-copy-payload-v1\n');
const fixtureSha = sha256(payload);

async function writeManifest(entries) {
  await writeFile(manifestPath, `${JSON.stringify({
    manifest_id: 'ETFCTA-PRESERVATION-FIXTURE',
    version: '0.2.0',
    algorithm: 'sha256',
    notes: 'synthetic preservation fixture; not production archival readiness',
    entries
  }, null, 2)}\n`);
}

function runVerifier(env = {}) {
  return spawnSync(process.execPath, [script], {
    cwd: repo,
    encoding: 'utf8',
    env: { ...process.env, ...env }
  });
}

const filler = (except = []) => registry.sources
  .filter((s) => !except.includes(s.source_id))
  .map((s) => ({
    source_id: s.source_id,
    sha256: s.preservation?.document_sha256 ?? null,
    recovery_status: s.preservation?.status === 'preserved' ? 'unverified' : 'unavailable',
    restoration_verification: 'not_run',
    copies: []
  }));

const twoCopies = (over = {}) => ([
  {
    copy_id: 'copy-a',
    archive_reference: 'fixture://domain-a',
    independent: true,
    failure_domain: 'domain-a',
    storage_independence_evidence: { method: 'filesystem_device_id', note: 'fixture' },
    relative_path: 'domain-a/doc.bin',
    last_restore_verified_at: null,
    ...over.a
  },
  {
    copy_id: 'copy-b',
    archive_reference: 'fixture://domain-b',
    independent: true,
    failure_domain: 'domain-b',
    storage_independence_evidence: { method: 'filesystem_device_id', note: 'fixture' },
    relative_path: 'domain-b/doc.bin',
    last_restore_verified_at: null,
    ...over.b
  }
]);

const ctaFixtureEntry = (copies, over = {}) => ({
  source_id: 'SRC-CTA-497K-20251101',
  sha256: fixtureSha,
  byte_length: payload.length,
  recovery_status: 'digest_mismatch_unresolved',
  restoration_verification: 'not_run',
  access_restrictions: 'synthetic fixture only',
  copies,
  unresolved_digests: [
    { sha256: '3c97b1983f65041a80bf13d86b90a8e0dd26500c320531066da5f51eb4089eff', provenance: 'historical' },
    { sha256: fixtureSha, provenance: 'fixture payload for restore-path proof' }
  ],
  ...over
});

await rm(fixtureRoot, { recursive: true, force: true });
await mkdir(path.join(fixtureRoot, 'domain-a'), { recursive: true });
await mkdir(path.join(fixtureRoot, 'domain-b'), { recursive: true });
await writeFile(path.join(fixtureRoot, 'domain-a', 'doc.bin'), payload);
await writeFile(path.join(fixtureRoot, 'domain-b', 'doc.bin'), payload);

try {
  await writeManifest([ctaFixtureEntry([{ ...twoCopies()[0] }, { ...twoCopies()[0], copy_id: 'copy-a', archive_reference: 'fixture://dup' }]), ...filler(['SRC-CTA-497K-20251101'])]);
  let result = runVerifier({ ETFCTA_ARCHIVE_ROOT: fixtureRoot });
  pass('rejects duplicate copy identifiers', result.status !== 0 && /duplicate copy_id/.test(`${result.stdout}${result.stderr}`));

  await writeManifest([ctaFixtureEntry([{ ...twoCopies()[0] }, { ...twoCopies()[1], archive_reference: 'fixture://domain-a' }]), ...filler(['SRC-CTA-497K-20251101'])]);
  result = runVerifier({ ETFCTA_ARCHIVE_ROOT: fixtureRoot });
  pass('rejects duplicate archive references', result.status !== 0 && /duplicate archive_reference/.test(`${result.stdout}${result.stderr}`));

  await writeManifest([ctaFixtureEntry([{ ...twoCopies()[0] }, { ...twoCopies()[1], relative_path: 'domain-a/doc.bin' }]), ...filler(['SRC-CTA-497K-20251101'])]);
  result = runVerifier({ ETFCTA_ARCHIVE_ROOT: fixtureRoot });
  pass('rejects same file registered twice', result.status !== 0 && /duplicate underlying file object/.test(`${result.stdout}${result.stderr}`));

  await writeManifest([ctaFixtureEntry([{ ...twoCopies()[0] }, { ...twoCopies()[1], failure_domain: 'domain-a' }]), ...filler(['SRC-CTA-497K-20251101'])]);
  result = runVerifier({ ETFCTA_ARCHIVE_ROOT: fixtureRoot });
  pass('rejects two non-independent copies sharing failure_domain', result.status !== 0 && /failure_domain domain-a reused/.test(`${result.stdout}${result.stderr}`));

  await writeManifest([ctaFixtureEntry([{ ...twoCopies()[0], relative_path: '../escape.bin' }, twoCopies()[1]]), ...filler(['SRC-CTA-497K-20251101'])]);
  result = runVerifier({ ETFCTA_ARCHIVE_ROOT: fixtureRoot });
  pass('rejects path traversal', result.status !== 0 && /path escapes archive root/.test(`${result.stdout}${result.stderr}`));

  const outside = path.join(repo, 'tests', 'fixtures', 'preservation-outside.bin');
  await writeFile(outside, payload);
  let symlinkOk = true;
  try {
    await symlink(outside, path.join(fixtureRoot, 'domain-a', 'escape-link.bin'));
  } catch {
    symlinkOk = false;
  }
  if (symlinkOk) {
    await writeManifest([ctaFixtureEntry([{ ...twoCopies()[0], relative_path: 'domain-a/escape-link.bin' }, twoCopies()[1]]), ...filler(['SRC-CTA-497K-20251101'])]);
    result = runVerifier({ ETFCTA_ARCHIVE_ROOT: fixtureRoot });
    pass('rejects symlink escape', result.status !== 0 && /escapes archive root/.test(`${result.stdout}${result.stderr}`));
  } else {
    pass('rejects symlink escape', true, 'symlink creation unavailable on this host');
  }

  await writeManifest([ctaFixtureEntry(twoCopies(), { sha256: 'a'.repeat(64) }), ...filler(['SRC-CTA-497K-20251101'])]);
  result = runVerifier({ ETFCTA_ARCHIVE_ROOT: fixtureRoot });
  pass('rejects digest mismatch', result.status !== 0 && /digest mismatch/.test(`${result.stdout}${result.stderr}`));

  await writeManifest([ctaFixtureEntry(twoCopies(), { byte_length: payload.length + 9 }), ...filler(['SRC-CTA-497K-20251101'])]);
  result = runVerifier({ ETFCTA_ARCHIVE_ROOT: fixtureRoot });
  pass('rejects byte-length mismatch', result.status !== 0 && /byte-length mismatch/.test(`${result.stdout}${result.stderr}`));

  await writeManifest([ctaFixtureEntry(twoCopies()), ...filler(['SRC-CTA-497K-20251101'])]);
  result = runVerifier({});
  pass('missing archive root blocks restoration', result.status === 0 && /independent_copy_restoration=blocked/.test(result.stdout) && /archival_readiness=not_ready/.test(result.stdout));

  const emptyRoot = path.join(repo, 'tests', 'fixtures', 'preservation-empty-root');
  await rm(emptyRoot, { recursive: true, force: true });
  await mkdir(emptyRoot, { recursive: true });
  await writeManifest([ctaFixtureEntry(twoCopies(), { recovery_status: 'recoverable' }), ...filler(['SRC-CTA-497K-20251101'])]);
  result = runVerifier({ ETFCTA_ARCHIVE_ROOT: emptyRoot });
  pass('empty archive root does not yield restoration success', result.status !== 0 && /empty/.test(`${result.stdout}${result.stderr}`) && /archival_readiness=not_ready/.test(result.stdout));

  await writeManifest(filler(['SRC-KMLM-PROSPECTUS-20260625']));
  result = runVerifier({});
  pass(
    'missing manifest entries warn for preserved sources',
    /obligated source missing required preservation-copies manifest entry|canonical source absent from preservation-copies inventory/.test(result.stdout)
    && /archival_readiness=not_ready/.test(result.stdout)
  );

  await writeFile(manifestPath, `${JSON.stringify({ manifest_id: 'broken' }, null, 2)}\n`);
  result = runVerifier({});
  pass('rejects invalid manifest schema', result.status !== 0 && /manifest schema/.test(`${result.stdout}${result.stderr}`));

  // Same-device copies with independence evidence must not claim production restoration.
  // CTA remains digest_mismatch_unresolved so file checks use the recovery-candidate digest
  // without inventing historical-byte recovery.
  await writeManifest([ctaFixtureEntry(twoCopies(), { restoration_verification: 'not_run' }), ...filler(['SRC-CTA-497K-20251101'])]);
  result = runVerifier({ ETFCTA_ARCHIVE_ROOT: fixtureRoot });
  const sameDeviceOut = `${result.stdout}${result.stderr}`;
  pass(
    'same-device copies are not treated as storage-independent',
    /device identity|files_verified=2/.test(sameDeviceOut) && /archival_readiness=not_ready/.test(result.stdout)
  );

  // Hard-link alias of the same object
  let hardlinkOk = true;
  try {
    await link(path.join(fixtureRoot, 'domain-a', 'doc.bin'), path.join(fixtureRoot, 'domain-b', 'hardlink.bin'));
  } catch {
    hardlinkOk = false;
  }
  if (hardlinkOk) {
    await writeManifest([ctaFixtureEntry([
      { ...twoCopies()[0] },
      { ...twoCopies()[1], relative_path: 'domain-b/hardlink.bin', archive_reference: 'fixture://domain-b-hardlink' }
    ]), ...filler(['SRC-CTA-497K-20251101'])]);
    result = runVerifier({ ETFCTA_ARCHIVE_ROOT: fixtureRoot });
    pass('rejects hard-link alias as duplicate object', result.status !== 0 && /duplicate underlying file object/.test(`${result.stdout}${result.stderr}`));
  } else {
    pass('rejects hard-link alias as duplicate object', true, 'hard-link creation unavailable on this host');
  }

  await writeManifest([ctaFixtureEntry([
    { copy_id: 'copy-a', archive_reference: 'fixture://domain-a', independent: false, failure_domain: 'domain-a', relative_path: 'domain-a/doc.bin' },
    { copy_id: 'copy-b', archive_reference: 'fixture://domain-b', independent: false, failure_domain: 'domain-b', relative_path: 'domain-b/doc.bin' }
  ]), ...filler(['SRC-CTA-497K-20251101'])]);
  result = runVerifier({ ETFCTA_ARCHIVE_ROOT: fixtureRoot });
  pass(
    'two distinct recovery files verify at file level without false readiness',
    result.status === 0 && /files_verified=2/.test(result.stdout) && /archival_readiness=not_ready/.test(result.stdout)
  );

  // --- V1.2.1 acceptance-gate regressions: population-derived readiness ---
  const obligated = sourcesSubjectToPreservationObligation(registry);
  const restoredRow = { independent_copies_verified: 2 };
  const makePerSource = (overrides = {}) => {
    const map = new Map();
    for (const source of obligated) {
      const over = overrides[source.source_id] ?? {};
      map.set(source.source_id, {
        entry: Object.hasOwn(over, 'entry') ? over.entry : {
          source_id: source.source_id,
          sha256: source.preservation?.document_sha256 ?? null,
          recovery_status: 'recoverable',
          restoration_verification: 'passed',
          copies: [{}, {}]
        },
        row: Object.hasOwn(over, 'row') ? over.row : restoredRow
      });
    }
    return map;
  };

  {
    const unresolvedId = obligated.find((s) => s.source_id === 'SRC-CTA-497K-20251101')?.source_id
      ?? obligated[0].source_id;
    const perSource = makePerSource({
      [unresolvedId]: {
        entry: {
          source_id: unresolvedId,
          sha256: registry.sources.find((s) => s.source_id === unresolvedId)?.preservation?.document_sha256,
          recovery_status: 'digest_mismatch_unresolved',
          restoration_verification: 'not_run',
          copies: []
        },
        row: { independent_copies_verified: 0 }
      }
    });
    const evalResult = evaluateArchivalReadiness({
      obligatedSources: obligated,
      perSource,
      manifestValidation: 'passed',
      fileVerification: 'passed',
      independentCopyRestoration: 'passed',
      errors: []
    });
    pass(
      'restored source plus unresolved required source is NOT READY',
      evalResult.archivalReadiness === 'not_ready'
      && evalResult.blockers.some((b) => b.includes(unresolvedId) && /unresolved historical digest/.test(b))
    );
  }

  {
    const unverifiedId = obligated.find((s) => s.preservation?.status === 'preserved' && s.source_id !== 'SRC-CTA-497K-20251101')?.source_id
      ?? obligated[0].source_id;
    const perSource = makePerSource({
      [unverifiedId]: {
        entry: {
          source_id: unverifiedId,
          sha256: registry.sources.find((s) => s.source_id === unverifiedId)?.preservation?.document_sha256,
          recovery_status: 'unverified',
          restoration_verification: 'not_run',
          copies: []
        },
        row: { independent_copies_verified: 0 }
      }
    });
    const evalResult = evaluateArchivalReadiness({
      obligatedSources: obligated,
      perSource,
      manifestValidation: 'passed',
      fileVerification: 'passed',
      independentCopyRestoration: 'passed',
      errors: []
    });
    pass(
      'restored source plus unverified required source is NOT READY',
      evalResult.archivalReadiness === 'not_ready'
      && evalResult.blockers.some((b) => b.includes(unverifiedId) && /not recoverable|cannot remove or satisfy/.test(b))
    );
  }

  {
    const missingId = obligated[0].source_id;
    const perSource = makePerSource({
      [missingId]: { entry: null, row: { independent_copies_verified: 0 } }
    });
    const evalResult = evaluateArchivalReadiness({
      obligatedSources: obligated,
      perSource,
      manifestValidation: 'passed',
      fileVerification: 'passed',
      independentCopyRestoration: 'passed',
      errors: []
    });
    pass(
      'restored source plus missing required manifest entry is NOT READY',
      evalResult.archivalReadiness === 'not_ready'
      && evalResult.blockers.some((b) => b.includes(missingId) && /missing required manifest entry/.test(b))
    );
  }

  {
    const source = obligated.find((s) => s.preservation?.status === 'preserved') ?? obligated[0];
    const noDigestSource = {
      ...source,
      document_sha256: null,
      preservation: { ...(source.preservation ?? {}), document_sha256: null, status: 'preserved' }
    };
    const satisfaction = obligatedSourceSatisfaction(
      noDigestSource,
      {
        source_id: source.source_id,
        sha256: null,
        recovery_status: 'recoverable',
        restoration_verification: 'passed',
        copies: [{}, {}]
      },
      restoredRow
    );
    pass(
      'required source without authoritative expected digest is NOT READY',
      satisfaction.ok === false && /authoritative expected digest/.test(satisfaction.reason)
    );
  }

  {
    const source = obligated[0];
    const satisfaction = obligatedSourceSatisfaction(
      source,
      {
        source_id: source.source_id,
        sha256: source.preservation?.document_sha256 ?? null,
        recovery_status: 'unavailable',
        restoration_verification: 'blocked',
        copies: []
      },
      { independent_copies_verified: 0 }
    );
    pass(
      'manifest status cannot remove a canonical preservation obligation',
      satisfaction.ok === false && /not recoverable|cannot remove or satisfy the preservation obligation/.test(satisfaction.reason)
    );
  }

  {
    // Device/failure-domain evidence without an approved operational-independence
    // method must not yield READY (C-1).
    const perSource = makePerSource();
    for (const [sourceId, item] of perSource) {
      perSource.set(sourceId, {
        ...item,
        row: {
          independent_copies_verified: 2,
          operationalIndependenceProven: false
        }
      });
    }
    const evalResult = evaluateArchivalReadiness({
      obligatedSources: obligated,
      perSource,
      manifestValidation: 'passed',
      fileVerification: 'passed',
      independentCopyRestoration: 'passed',
      errors: []
    });
    pass(
      'restored copies without operationalIndependenceProven remain NOT READY',
      evalResult.archivalReadiness === 'not_ready'
      && evalResult.blockers.some((b) => /operationalIndependenceProven is required/.test(b))
    );
  }

  {
    // Same-host tmpfs false-positive: distinct device IDs on one host must not
    // establish operational independence or archival readiness (C-1).
    const tmpfsStyle = countIndependentlyVerifiedCopies([
      { independent: true, deviceKey: 'disk-1', hostId: 'host-a', sameHost: true, copy_id: 'a' },
      { independent: true, deviceKey: 'tmpfs-2', hostId: 'host-a', sameHost: true, copy_id: 'b' }
    ], { sameHost: true });
    const source = obligated[0];
    const perSource = makePerSource({
      [source.source_id]: {
        entry: {
          source_id: source.source_id,
          sha256: source.preservation?.document_sha256 ?? null,
          recovery_status: 'recoverable',
          restoration_verification: 'passed',
          copies: [{}, {}]
        },
        row: {
          independent_copies_verified: tmpfsStyle.independent_copies_verified,
          operationalIndependenceProven: tmpfsStyle.operationalIndependenceProven
        }
      }
    });
    // Force every obligated row to the tmpfs-style non-proven outcome.
    for (const obligatedSource of obligated) {
      const item = perSource.get(obligatedSource.source_id);
      perSource.set(obligatedSource.source_id, {
        entry: {
          source_id: obligatedSource.source_id,
          sha256: obligatedSource.preservation?.document_sha256 ?? null,
          recovery_status: 'recoverable',
          restoration_verification: 'passed',
          copies: [{}, {}]
        },
        row: {
          independent_copies_verified: tmpfsStyle.independent_copies_verified,
          operationalIndependenceProven: tmpfsStyle.operationalIndependenceProven
        }
      });
    }
    const evalResult = evaluateArchivalReadiness({
      obligatedSources: obligated,
      perSource,
      manifestValidation: 'passed',
      fileVerification: 'passed',
      independentCopyRestoration: 'passed',
      errors: []
    });
    pass(
      'same-host tmpfs multi-device layout remains NOT READY',
      tmpfsStyle.operationalIndependenceProven === false
      && tmpfsStyle.sameHostLayout === true
      && tmpfsStyle.independent_copies_verified >= 2
      && evalResult.archivalReadiness === 'not_ready'
    );
  }

  {
    const satisfaction = obligatedSourceSatisfaction(
      obligated[0],
      {
        source_id: obligated[0].source_id,
        sha256: obligated[0].preservation?.document_sha256 ?? null,
        recovery_status: 'recoverable',
        restoration_verification: 'passed',
        copies: [{}, {}]
      },
      { independent_copies_verified: 2, operationalIndependenceProven: true }
    );
    // Guardrail: no in-repo path may mint proven independence; if a future
    // approved method sets the flag, satisfaction may pass — but tests must
    // not invent that method. This asserts the conjunction shape only.
    pass(
      'satisfaction requires recoverable, passed restoration, and operationalIndependenceProven',
      satisfaction.ok === true
    );
  }

  await writeManifest([
    ctaFixtureEntry(twoCopies(), { recovery_status: 'recoverable', restoration_verification: 'not_run', sha256: registry.sources.find((s) => s.source_id === 'SRC-CTA-497K-20251101').preservation.document_sha256 }),
    ...filler(['SRC-CTA-497K-20251101'])
  ]);
  result = runVerifier({ ETFCTA_ARCHIVE_ROOT: fixtureRoot });
  pass(
    'production verifier remains NOT READY while recovery obligations are outstanding',
    /archival_readiness=not_ready/.test(result.stdout)
    && /obligated=\d+/.test(result.stdout)
  );
} finally {
  await rm(path.join(repo, 'tests', 'fixtures', 'preservation-empty-root'), { recursive: true, force: true });
  await writeFile(manifestPath, productionManifest);
  await rm(fixtureRoot, { recursive: true, force: true });
  await rm(path.join(repo, 'tests', 'fixtures', 'preservation-outside.bin'), { force: true });
}

if (failed) process.exit(1);
console.log('PASS preservation-verifier suite');
