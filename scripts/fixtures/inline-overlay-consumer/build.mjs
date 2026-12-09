// Usage: node scripts/fixtures/inline-overlay-consumer/build.mjs <isolated-directory> <npm-version-or-tarball> [v21|v22]
//
// Builds a consumer app of @sdcorejs/angular whose inline editors open overlays (sd-table with an inline
// query bar, standalone sd-select / sd-autocomplete / sd-date / sd-date-range / sd-datetime / sd-time in
// `viewed: 'inline'`, and a query bar with the popover editor). verify.mjs drives it with a real mouse.
//
// why: from Angular Material 21, mat-select and mat-autocomplete open their panel as a popover inserted
// next to the trigger, so the panel lives inside the hidden `.sd-inline-editor` of the control. The
// Showcase runs Angular 19, whose overlays sit in the body overlay container, so only a consumer of
// a newer line can show whether the panel takes the mouse.
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const [directory, dependency, line = 'v22'] = process.argv.slice(2);
if (!directory || !dependency || !['v21', 'v22'].includes(line))
  throw new Error('Expected directory, package (npm version or tarball) and optionally v21 or v22');
const cwd = resolve(directory);
const here = dirname(fileURLToPath(import.meta.url));
const lock = JSON.parse(readFileSync(resolve(here, `../../../versions/${line}/package-lock.json`))).packages;
const writeJson = (name, value) => writeFileSync(resolve(cwd, name), JSON.stringify(value, null, 2));
mkdirSync(cwd, { recursive: true });
const dependencies = {};
const devDependencies = {};
for (const name of [
  '@angular/cli',
  '@angular/build',
  '@angular/compiler-cli',
  '@angular/compiler',
  '@angular/core',
  '@angular/common',
  '@angular/forms',
  '@angular/platform-browser',
  '@angular/router',
  '@angular/animations',
  '@angular/material',
  '@angular/cdk',
  '@angular/material-date-fns-adapter',
  'typescript',
  'rxjs',
  'tslib',
]) {
  const target = ['@angular/cli', '@angular/build', '@angular/compiler-cli', 'typescript'].includes(name) ? devDependencies : dependencies;
  const version = lock['node_modules/' + name]?.version;
  if (!version) throw new Error(`${name} is not in versions/${line}/package-lock.json`);
  target[name] = version;
}
dependencies['@sdcorejs/angular'] = dependency;
writeJson('package.json', { name: 'sd-inline-overlay-consumer', version: '0.0.0', private: true, dependencies, devDependencies });
const npmCli = process.env.npm_execpath;
if (!npmCli) throw new Error('Set npm_execpath to npm-cli.js or invoke via npm exec');
// why: the v22 line installs without --legacy-peer-deps (see AGENTS.md, install policy); v21 still needs it.
const installFlags = line === 'v22' ? [] : ['--legacy-peer-deps'];
execFileSync(process.execPath, [npmCli, 'install', '--no-audit', '--no-fund', ...installFlags], { cwd, stdio: 'inherit' });
writeJson('angular.json', {
  version: 1,
  projects: {
    fixture: {
      projectType: 'application',
      root: '',
      sourceRoot: '.',
      architect: {
        build: {
          builder: '@angular/build:application',
          options: {
            browser: 'main.ts',
            tsConfig: 'tsconfig.json',
            index: 'index.html',
            styles: ['node_modules/@sdcorejs/angular/assets/scss/sd-core.scss', 'fixture.scss'],
            outputPath: 'dist',
            optimization: true,
            outputHashing: 'all',
          },
        },
      },
    },
  },
  cli: { analytics: false },
});
writeJson('tsconfig.json', {
  compilerOptions: {
    target: 'ES2022',
    module: 'ES2022',
    moduleResolution: 'bundler',
    strict: true,
    skipLibCheck: true,
    experimentalDecorators: true,
  },
  files: ['main.ts'],
  angularCompilerOptions: { strictTemplates: true },
});
copyFileSync(resolve(here, 'main.ts'), resolve(cwd, 'main.ts'));
copyFileSync(resolve(here, 'fixture.scss'), resolve(cwd, 'fixture.scss'));
writeFileSync(
  resolve(cwd, 'index.html'),
  '<!doctype html><html lang="vi"><head><title>Inline overlays</title><link rel="icon" href="data:,"><base href="/"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body><fixture-app></fixture-app></body></html>'
);
execFileSync(process.execPath, ['node_modules/@angular/cli/bin/ng.js', 'build', 'fixture'], { cwd, stdio: 'inherit' });
