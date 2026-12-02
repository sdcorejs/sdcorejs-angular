import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { copyFile, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [major, archive, ...extra] = process.argv.slice(2);
assert.ok(['19', '20', '21', '22'].includes(major) && archive && !extra.length, 'Usage: node replay.mjs <19|20|21|22> <tarball.tgz>');
assert.equal(process.versions.node, '24.22.1', 'Use the repository-pinned Node version');

const tarball = resolve(archive);
const sha256 = createHash('sha256')
  .update(await readFile(tarball))
  .digest('hex');
const { packages } = JSON.parse(await readFile(new URL(`../../../versions/v${major}/package-lock.json`, import.meta.url), 'utf8'));
const fromShowcase = createRequire(new URL('../../../showcase/package.json', import.meta.url));
const { chromium, devices, expect } = fromShowcase('@playwright/test');
const playwright = fromShowcase('@playwright/test/package.json').version;
const consumer = await mkdtemp(join(tmpdir(), 'sd-autoid-consumer-'));

async function buildFixture() {
  const writeJson = (name, value) => writeFile(join(consumer, name), JSON.stringify(value, null, 2));
  const pinned = names => Object.fromEntries(names.map(name => [name, packages[`node_modules/${name}`].version]));
  await Promise.all([
    writeJson('package.json', {
      name: 'sd-autoid-consumer',
      private: true,
      dependencies: {
        '@sdcorejs/angular': pathToFileURL(tarball).href,
        ...pinned([
          '@angular/animations',
          '@angular/cdk',
          '@angular/common',
          '@angular/compiler',
          '@angular/core',
          '@angular/forms',
          '@angular/material',
          '@angular/material-date-fns-adapter',
          '@angular/platform-browser',
          '@angular/router',
          'rxjs',
          'zone.js',
        ]),
      },
      devDependencies: pinned(['@angular/build', '@angular/cli', '@angular/compiler-cli', 'typescript']),
    }),
    writeJson('angular.json', {
      version: 1,
      cli: { analytics: false },
      projects: {
        fixture: {
          projectType: 'application',
          root: '',
          sourceRoot: '.',
          architect: {
            build: {
              builder: '@angular/build:application',
              options: { browser: 'fixture.ts', tsConfig: 'tsconfig.json', index: 'index.html', outputPath: 'dist', optimization: true },
            },
          },
        },
      },
    }),
    writeJson('tsconfig.json', {
      compilerOptions: {
        target: 'ES2022',
        module: 'ES2022',
        moduleResolution: 'bundler',
        strict: true,
        skipLibCheck: true,
        experimentalDecorators: true,
      },
      angularCompilerOptions: { strictTemplates: true },
      files: ['fixture.ts'],
    }),
    writeFile(
      join(consumer, 'index.html'),
      `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>AutoID Inspector fixture</title>
<base href="/"><link rel="icon" href="data:,"><meta name="viewport" content="width=device-width,initial-scale=1">
</head><body><fixture-app></fixture-app></body></html>`
    ),
    copyFile(new URL('./fixture.ts', import.meta.url), join(consumer, 'fixture.ts')),
  ]);
  const childOptions = { cwd: consumer, stdio: 'inherit' };
  const install = ['install', '--no-audit', '--no-fund', '--prefer-offline'];
  if (major !== '22') install.push('--legacy-peer-deps');
  if (process.platform === 'win32') {
    execFileSync('cmd.exe', ['/d', '/c', 'npm', ...install], childOptions);
  } else {
    execFileSync('npm', install, childOptions);
  }
  const manifest = JSON.parse(await readFile(join(consumer, 'node_modules/@sdcorejs/angular/package.json'), 'utf8'));
  assert.equal(manifest.version.split('.')[0], major, 'Tarball must match the requested Angular line');
  execFileSync(process.execPath, ['node_modules/@angular/cli/bin/ng.js', 'build', 'fixture'], childOptions);
  return manifest.version;
}

function assertExport(data) {
  assert.equal(data.meta.pageTitle, 'AutoID Inspector fixture');
  assert.deepEqual(
    data.elements.map(element => element.autoid),
    ['sample-email', 'sample-save', 'sample-delete', 'sample-late']
  );
}

async function verifyViewport(browser, origin, viewport, options) {
  const context = await browser.newContext({ ...options, serviceWorkers: 'block', acceptDownloads: true });
  const requests = [];
  const startup = [];
  const pageErrors = [];
  const allowed = new Map([
    [`${origin}/`, 'document'],
    [`${origin}/main.js`, 'script'],
  ]);
  try {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin });
    await context.route('**/*', async route => {
      const request = route.request();
      const url = request.url();
      const type = request.resourceType();
      if (request.method() === 'GET' && allowed.get(url) === type) {
        allowed.delete(url);
        startup.push(type);
        await route.continue();
      } else {
        requests.push(`${request.method()} ${url} (${type})`);
        await route.abort();
      }
    });

    const page = await context.newPage();
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.goto(origin);
    const fab = page.locator('[data-autoid="sd-autoid-inspector-fab"]');
    const panel = page.getByRole('dialog', { name: 'AutoId Inspector' });
    await fab.click();
    await expect(panel).toHaveAttribute('data-element-count', '3');
    await expect(page.locator('[data-autoid="sample-save"]')).toHaveAttribute('data-sd-autoid-highlight', /.+/);

    await page.locator('main').evaluate(root => {
      const button = root.appendChild(document.createElement('button'));
      button.dataset.autoid = 'sample-late';
      button.textContent = 'Added after open';
    });
    await expect(panel).toHaveAttribute('data-element-count', '3');
    await panel.locator('.sd-autoid-inspector__actions button').first().click();
    await expect(panel).toHaveAttribute('data-element-count', '4');
    await expect(page.locator('[data-autoid="sample-late"]')).toHaveAttribute('data-sd-autoid-highlight', /.+/);

    await panel.getByRole('button', { name: /^Elements/ }).click();
    await panel.getByRole('row').filter({ hasText: 'sample-save' }).getByRole('button').click();
    const copiedSelector = '//*[@data-autoid="sample-save"]';
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(copiedSelector);

    const compatibility = await page.evaluate(() => window.runLegacyApis());
    assert.deepEqual(requests, []);
    assert.deepEqual(compatibility, {
      generatorHost: undefined,
      robotDialog: false,
      robotContext: false,
      playwright: false,
      robot: false,
      ip: [null, null, null, null],
    });

    await panel.getByRole('button', { name: 'Export', exact: true }).click();
    const controls = panel.locator('.sd-autoid-inspector__export-grid button');
    await expect(controls.locator('span')).toHaveText(['Copy JSON', 'JSON', 'CSV', 'MD POM', 'MD Table']);
    await panel.getByRole('button', { name: /^Copy JSON/ }).click();
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain('sample-late');
    assertExport(JSON.parse(await page.evaluate(() => navigator.clipboard.readText())));

    const exports = [
      [/^JSON\b/, '.json'],
      [/^CSV\b/, '.csv'],
      [/^MD POM\b/, '.pom.md'],
      [/^MD Table\b/, '.reference.md'],
    ];
    for (const [name, extension] of exports) {
      const [download] = await Promise.all([page.waitForEvent('download'), panel.getByRole('button', { name }).click()]);
      assert.ok(download.suggestedFilename().endsWith(extension), download.suggestedFilename());
      const contents = await readFile(await download.path(), 'utf8');
      assert.match(contents, /sample-late/);
      if (extension === '.json') assertExport(JSON.parse(contents));
    }

    assert.deepEqual(startup.sort(), ['document', 'script']);
    assert.deepEqual(requests, []);
    assert.deepEqual(pageErrors, []);
    return {
      viewport,
      dimensions: page.viewportSize(),
      copiedSelector,
      autoIdsAfterRefresh: 4,
      localDownloads: exports.length,
      requests,
      pageErrors,
    };
  } catch (error) {
    console.error({ viewport, requests, pageErrors });
    throw error;
  } finally {
    await context.close();
  }
}

try {
  const packageVersion = await buildFixture();
  const browserRoot = join(consumer, 'dist/browser');
  const files = new Map(
    await Promise.all(
      [
        ['/', 'index.html', 'text/html; charset=utf-8'],
        ['/main.js', 'main.js', 'application/javascript'],
      ].map(async ([route, name, type]) => [route, { body: await readFile(join(browserRoot, name)), type }])
    )
  );
  const server = createServer((request, response) => {
    const file = request.method === 'GET' && files.get(request.url);
    if (!file) return response.writeHead(404).end();
    response.writeHead(200, { 'Content-Type': file.type }).end(file.body);
  });
  try {
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const origin = `http://127.0.0.1:${server.address().port}`;
    const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN });
    try {
      const desktop = await verifyViewport(browser, origin, 'desktop', { viewport: { width: 1280, height: 800 } });
      const mobile = await verifyViewport(browser, origin, 'mobile', devices['Pixel 7']);
      console.log(
        JSON.stringify({ packageVersion, sha256, playwright, browser: browser.version(), runs: [desktop, mobile], status: 'PASS' }, null, 2)
      );
    } finally {
      await browser.close();
    }
  } finally {
    await new Promise(done => server.close(done));
  }
} finally {
  await rm(consumer, { recursive: true, force: true });
}
