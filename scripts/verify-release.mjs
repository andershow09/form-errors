import { readFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const PACKAGE_NAME = 'form-errors';

export function parseStableReleaseTag(tag) {
  const match = /^v([23])\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.exec(tag ?? '');
  if (!match) throw new Error(`Tag inválida para release estável: ${tag}`);
  return `${match[1]}.${match[2]}.${match[3]}`;
}

export function compareVersions(left, right) {
  const parse = (version) => {
    const match = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.exec(version);
    if (!match) throw new Error(`Versão inválida: ${version}`);
    return match.slice(1).map(Number);
  };
  const a = parse(left);
  const b = parse(right);
  for (let index = 0; index < 3; index += 1) {
    if (a[index] !== b[index]) return a[index] < b[index] ? -1 : 1;
  }
  return 0;
}

export function validatePackageManifests({ root, lock, project, dist }, tag) {
  const version = parseStableReleaseTag(tag);
  const entries = [
    ['raiz', root],
    ['lock raiz', lock],
    ['projeto', project],
    ['dist', dist],
  ];
  for (const [label, manifest] of entries) {
    if (manifest.name !== PACKAGE_NAME) throw new Error(`${label}: nome deve ser ${PACKAGE_NAME}`);
    if (manifest.version !== version) throw new Error(`${label}: versão ${manifest.version} difere da tag ${version}`);
  }
  if (lock.packages?.['']?.name !== PACKAGE_NAME || lock.packages?.['']?.version !== version) {
    throw new Error('lock raiz: packages[""] não corresponde à tag e ao pacote');
  }
  return version;
}

export function validateRegistryMetadata(metadata, candidateVersion) {
  const latest = metadata?.['dist-tags']?.latest;
  if (metadata?.name !== PACKAGE_NAME || !latest || !metadata.versions?.[latest]) {
    throw new Error('Metadados incompletos para form-errors no registro npm');
  }
  if (Object.hasOwn(metadata.versions, candidateVersion)) {
    throw new Error(`form-errors@${candidateVersion} já existe no registro`);
  }
  if (compareVersions(candidateVersion, latest) <= 0) {
    throw new Error(`Versão ${candidateVersion} não avança latest (${latest})`);
  }
}

export async function fetchRegistryMetadata(fetchImpl = fetch) {
  const response = await fetchImpl(`https://registry.npmjs.org/${PACKAGE_NAME}`, {
    headers: { accept: 'application/vnd.npm.install-v1+json' },
    signal: AbortSignal.timeout(30_000),
  });
  if (response.status === 404) throw new Error('form-errors não existe no registro npm');
  if (!response.ok) throw new Error(`Consulta ao registro npm falhou: HTTP ${response.status}`);
  return response.json();
}

async function git(args, repo) {
  const { stdout } = await execFileAsync('git', args, { cwd: repo, encoding: 'utf8' });
  return stdout.trim();
}

export async function verifyRelease({ tag, repo = process.cwd(), fetchImpl = fetch }) {
  const version = parseStableReleaseTag(tag);
  const readJson = async (path) => JSON.parse(await readFile(join(repo, path), 'utf8'));
  const [root, lock, project, dist, head, taggedHead, masterHead] = await Promise.all([
    readJson('package.json'),
    readJson('package-lock.json'),
    readJson('projects/ionic-form-errors/package.json'),
    readJson('dist/form-errors/package.json'),
    git(['rev-parse', 'HEAD'], repo),
    git(['rev-parse', `refs/tags/${tag}^{commit}`], repo),
    git(['rev-parse', 'refs/remotes/origin/master'], repo),
  ]);
  if (head !== taggedHead) throw new Error('HEAD não corresponde ao commit da tag do release');
  try {
    await execFileAsync('git', ['merge-base', '--is-ancestor', head, masterHead], { cwd: repo });
  } catch {
    throw new Error('Commit do release não está no histórico atual de master');
  }
  validatePackageManifests({ root, lock, project, dist }, tag);
  const metadata = await fetchRegistryMetadata(fetchImpl);
  validateRegistryMetadata(metadata, version);
  return version;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const tag = process.env.RELEASE_TAG;
    const version = await verifyRelease({ tag });
    console.log(`Release ${PACKAGE_NAME}@${version} validado.`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
