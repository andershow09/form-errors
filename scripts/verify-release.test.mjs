import test from 'node:test';
import assert from 'node:assert/strict';
import {
  compareVersions,
  fetchRegistryMetadata,
  parseStableReleaseTag,
  validatePackageManifests,
  validateRegistryMetadata,
} from './verify-release.mjs';

test('accepts only stable v2 and v3 tags', () => {
  assert.equal(parseStableReleaseTag('v2.3.4'), '2.3.4');
  assert.equal(parseStableReleaseTag('v3.0.0'), '3.0.0');
  for (const tag of ['v1.0.0', 'v2.0.0-beta.1', 'v3.1', '2.0.0', 'v2.01.0']) {
    assert.throws(() => parseStableReleaseTag(tag));
  }
});

test('compares stable semantic versions numerically', () => {
  assert.equal(compareVersions('3.10.0', '3.9.99'), 1);
  assert.equal(compareVersions('2.0.0', '3.0.0'), -1);
  assert.equal(compareVersions('2.0.0', '2.0.0'), 0);
});

test('requires package identity and release version in every manifest', () => {
  const manifests = ['root', 'project', 'dist'].map(() => ({ name: 'form-errors', version: '2.1.0' }));
  const lock = { ...manifests[0], packages: { '': { name: 'form-errors', version: '2.1.0' } } };
  assert.equal(validatePackageManifests({ root: manifests[0], lock, project: manifests[1], dist: manifests[2] }, 'v2.1.0'), '2.1.0');
  assert.throws(() => validatePackageManifests({ root: manifests[0], lock, project: { ...manifests[1], version: '2.0.0' }, dist: manifests[2] }, 'v2.1.0'), /projeto/);
  assert.throws(() => validatePackageManifests({ root: { ...manifests[0], name: 'other' }, lock, project: manifests[1], dist: manifests[2] }, 'v2.1.0'), /nome/);
});

test('rejects existing versions and prevents latest from moving back to v2', () => {
  const metadata = {
    name: 'form-errors',
    versions: { '2.0.0': {}, '3.0.0': {} },
    'dist-tags': { latest: '3.0.0', legacy: '1.1.1' },
  };
  assert.throws(() => validateRegistryMetadata(metadata, '2.0.0'), /já existe/);
  assert.throws(() => validateRegistryMetadata(metadata, '2.9.9'), /não avança latest/);
  assert.doesNotThrow(() => validateRegistryMetadata(metadata, '3.0.1'));
});

test('requires a known latest version of the expected package', () => {
  for (const metadata of [null, {}, { name: 'form-errors', versions: {}, 'dist-tags': {} },
    { name: 'form-errors', versions: {}, 'dist-tags': { latest: '2.0.0' } }]) {
    assert.throws(() => validateRegistryMetadata(metadata, '3.0.0'), /incompletos/);
  }
});

test('stops on an unavailable registry or missing package', async () => {
  await assert.rejects(fetchRegistryMetadata(async () => ({ status: 404 })), /não existe/);
  await assert.rejects(fetchRegistryMetadata(async () => ({ status: 503, ok: false })), /HTTP 503/);
  await assert.rejects(fetchRegistryMetadata(async () => { throw new Error('offline'); }), /offline/);
});
