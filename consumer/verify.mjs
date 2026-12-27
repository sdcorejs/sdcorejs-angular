import { strict as assert } from 'node:assert';
import { readFileSync, lstatSync, realpathSync, readdirSync } from 'node:fs';
import { join, resolve, relative } from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const dir = process.argv[2];
assert(['before', 'after'].includes(dir));
const hash = (data, algorithm = 'sha256', format = 'hex') => createHash(algorithm).update(data).digest(format);
const json = path => JSON.parse(readFileSync(join(dir, path), 'utf8'));
const packages = json('package-lock.json').packages;
const pkg = 'node_modules/@sdcorejs/angular';
const archive = readdirSync(dir).filter(x => x.endsWith('.tgz'));
assert.equal(archive.length, 1);
const bytes = readFileSync(join(dir, archive[0]));
const info = packages[pkg];
assert.equal(info.resolved, 'file:' + archive[0]);
assert.equal(info.integrity, 'sha512-' + hash(bytes, 'sha512', 'base64'));
assert.equal(json(pkg + '/package.json').version, info.version);
assert(!lstatSync(join(dir, pkg)).isSymbolicLink());
const require = createRequire(resolve(dir, 'package.json'));
const entry = realpathSync(require.resolve('@sdcorejs/angular/components/table'));
const file = relative(realpathSync(join(dir, pkg)), entry).replaceAll('\\', '/');
assert(!file.startsWith('..'));
const raw = execFileSync('tar', ['-xOf', join(dir, archive[0]), 'package/' + file], { maxBuffer: 32 * 1024 * 1024 });
assert(readFileSync(entry).equals(raw));
const stats = json('dist/browser-stats.json');
const key = pkg + '/' + file;
assert(stats.inputs[key]);
const emitted = Object.values(stats.outputs).reduce((n, out) => n + (out.inputs?.[key]?.bytesInOutput ?? 0), 0);
assert(emitted > 0);
const versions = Object.fromEntries(['@angular/core', '@angular/cli', '@angular/build', '@angular/material', '@angular/cdk',
  '@sdcorejs/utils', '@sdcorejs/angular/node_modules/@sdcorejs/utils','typescript', 'playwright', '@playwright/test']
  .map(name => [name, packages['node_modules/' + name]?.version ?? null]));
console.log(JSON.stringify({
  dir, file: archive[0], package: '@sdcorejs/angular', version: info.version,
  size: bytes.length, sha256: hash(bytes), integrity: info.integrity, resolved: info.resolved,
  symlink: false, sameTableBytes: true, tableEntry: file, tableSha256: hash(raw),
  tableBytesEmitted: emitted, mainTsSha256: hash(readFileSync(join(dir, 'main.ts'))), versions
}, null, 2));
