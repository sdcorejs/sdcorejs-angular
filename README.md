<p align="center">
  <a href="https://sdcorejs.github.io/sdcorejs-angular/">
    <img src="images/readme/banner.png" width="100%" alt="SDCoreJS for Angular. An orders screen built with the library: app menu, query bar, data table and status badges." />
  </a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@sdcorejs/angular"><img src="https://img.shields.io/npm/v/@sdcorejs/angular?style=flat-square&color=1E6FE8&label=npm" alt="npm version" /></a>
  <a href="https://www.npmjs.com/package/@sdcorejs/angular"><img src="https://img.shields.io/npm/dm/@sdcorejs/angular?style=flat-square&color=1E6FE8&label=downloads" alt="Monthly npm downloads" /></a>
  <a href="#install"><img src="https://img.shields.io/badge/Angular-19%20%7C%2020%20%7C%2021%20%7C%2022-DD0031?style=flat-square&logo=angular&logoColor=white" alt="Angular 19, 20, 21 and 22" /></a>
  <a href="https://github.com/sdcorejs/sdcorejs-angular/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sdcorejs/sdcorejs-angular/ci.yml?branch=main&style=flat-square&label=tests" alt="Test status on main" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/sdcorejs/sdcorejs-angular?style=flat-square&color=FF7A1A" alt="MIT license" /></a>
</p>

<p align="center">
  <a href="https://sdcorejs.github.io/sdcorejs-angular/"><b>Live showcase</b></a>
  &nbsp;·&nbsp;
  <a href="#quick-start"><b>Quick start</b></a>
  &nbsp;·&nbsp;
  <a href="#whats-inside"><b>What's inside</b></a>
  &nbsp;·&nbsp;
  <a href="#documentation"><b>Docs</b></a>
  &nbsp;·&nbsp;
  <a href="CHANGELOG.md"><b>Changelog</b></a>
  &nbsp;·&nbsp;
  <a href="https://www.npmjs.com/package/@sdcorejs/angular"><b>npm</b></a>
</p>

<br />

`@sdcorejs/angular` is a component library for back-office apps, internal tools and portals. It builds on Angular Material and adds the larger pieces those apps need: data tables with saved filters and Excel export, planning boards, an app layout with permissions, and form controls that all bind and validate the same way.

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="images/readme/kanban.png" alt="Kanban board of work orders in four lanes, with priority badges on the cards" />
      <p><b>Kanban</b><br />Move cards by mouse, touch or keyboard. The board changes only after your <code>onMove</code> accepts.</p>
    </td>
    <td width="50%" valign="top">
      <img src="images/readme/scheduler.png" alt="Scheduler day view with one row per driver and their deliveries" />
      <p><b>Scheduler</b><br />Day, week and month plans with one row per person, room or vehicle.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="images/readme/form.png" alt="Purchase order form with a required email field showing its error" />
      <p><b>Forms</b><br />21 controls with one way to bind, validate, disable and show read-only values.</p>
    </td>
    <td width="50%" valign="top">
      <img src="images/readme/dark.png" alt="Orders table with a query bar in dark mode" />
      <p><b>Dark mode</b><br />Set <code>data-sd-theme="dark"</code> on <code>&lt;html&gt;</code>, or follow the operating system.</p>
    </td>
  </tr>
</table>

## Quick start

### Install

Use the package major that matches your Angular version.

| Angular | Command |
| :-----: | :------ |
| 22 | `npm install @sdcorejs/angular@^22 @angular/material@^22 @angular/material-date-fns-adapter@^22` |
| 21 | `npm install @sdcorejs/angular@^21 @angular/material@^21 @angular/material-date-fns-adapter@^21` |
| 20 | `npm install @sdcorejs/angular@^20 @angular/material@^20 @angular/material-date-fns-adapter@^20` |
| 19 | `npm install @sdcorejs/angular@^19 @angular/material@^19 @angular/material-date-fns-adapter@^19` |

Load the stylesheet once, before your own overrides. It brings the Roboto and Material icon fonts with it, so you don't need a Google Fonts link.

```scss
/* styles.scss */
@use '@sdcorejs/angular/assets/scss/sd-core';
```

Built-in text is Vietnamese until you choose a language. For English, add one provider:

```ts
// app.config.ts
import { ApplicationConfig } from '@angular/core';
import { SD_CORE_CONFIGURATION } from '@sdcorejs/angular/configurations';

export const appConfig: ApplicationConfig = {
  providers: [{ provide: SD_CORE_CONFIGURATION, useValue: { language: 'en' } }],
};
```

### Your first table

```ts
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { SdTable, type SdTableOption } from '@sdcorejs/angular/components/table';

interface Order {
  code: string;
  customer: string;
  createdAt: string;
  total: number;
}

@Component({
  selector: 'app-orders',
  standalone: true,
  imports: [SdTable],
  template: `<sd-table [option]="orders" />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrdersComponent {
  readonly orders: SdTableOption<Order> = {
    type: 'local',
    items: () => [
      { code: 'SO-24180', customer: 'Lotus Trading', createdAt: '2026-12-22', total: 1840 },
      { code: 'SO-24179', customer: 'Riverside Hotel', createdAt: '2026-12-21', total: 625.5 },
      { code: 'SO-24178', customer: 'An Phu Clinic', createdAt: '2026-12-19', total: 3120 },
    ],
    sort: { enable: true },
    columns: [
      { field: 'code', title: 'Order', type: 'string', width: '120px', sortable: true },
      { field: 'customer', title: 'Customer', type: 'string' },
      { field: 'createdAt', title: 'Created', type: 'date', width: '140px', sortable: true },
      { field: 'total', title: 'Total', type: 'number', width: '120px', align: 'right', sortable: true },
    ],
  };
}
```

You get sorting, a filter under each column title, and paging. When the data lives on your server, change `type` to `'server'` and return `{ items, total }` from `items(filter, paging)`. The [table guide](versions/v19/projects/sdcorejs-angular/components/table/sd-table.md) covers grouping, tree rows, totals, selection, saved filters and phone cards.

## What's inside

The [live showcase](https://sdcorejs.github.io/sdcorejs-angular/) runs every component. The names below link to their guides.

| Area | Guides |
| :-- | :-- |
| **Data** | [Table](versions/v19/projects/sdcorejs-angular/components/table/sd-table.md) · [Query bar](versions/v19/projects/sdcorejs-angular/components/query-bar/sd-query-bar.md) · [Query builder](versions/v19/projects/sdcorejs-angular/components/query-builder/sd-query-builder.md) · [View tabs](versions/v19/projects/sdcorejs-angular/components/view-tabs/sd-view-tabs.md) · [Tree](versions/v19/projects/sdcorejs-angular/components/tree/sd-tree.md) · [Org chart](versions/v19/projects/sdcorejs-angular/components/org-chart/sd-org-chart.md) · [Excel import](versions/v19/projects/sdcorejs-angular/components/import-excel/sd-import-excel.md) |
| **Planning** | [Kanban](versions/v19/projects/sdcorejs-angular/components/kanban/sd-kanban.md) · [Scheduler](versions/v19/projects/sdcorejs-angular/components/scheduler/sd-scheduler.md) · [Dispatch board](versions/v19/projects/sdcorejs-angular/components/dispatch-board/sd-dispatch-board.md) · [Calendar](versions/v19/projects/sdcorejs-angular/components/calendar/sd-calendar.md) · [Timeline](versions/v19/projects/sdcorejs-angular/components/timeline/sd-timeline.md) · [Map panel](versions/v19/projects/sdcorejs-angular/components/map-panel/sd-map-panel.md) |
| **App frame** | [Layout and menu](versions/v19/projects/sdcorejs-angular/modules/layout/sd-layout.md) · [Page](versions/v19/projects/sdcorejs-angular/modules/layout/components/page/sd-page.md) · [Page list](versions/v19/projects/sdcorejs-angular/modules/layout/components/page-list/sd-page-list.md) · [Tab router](versions/v19/projects/sdcorejs-angular/components/tab-router/sd-tab-router.md) · [Breadcrumb](versions/v19/projects/sdcorejs-angular/components/breadcrumb/sd-breadcrumb.md) · [Modal](versions/v19/projects/sdcorejs-angular/components/modal/sd-modal.md) · [Side drawer](versions/v19/projects/sdcorejs-angular/components/side-drawer/sd-side-drawer.md) · [Window](versions/v19/projects/sdcorejs-angular/components/window/sd-window.md) · [Splitter](versions/v19/projects/sdcorejs-angular/components/splitter/sd-splitter.md) · [Stepper](versions/v19/projects/sdcorejs-angular/components/stepper/sd-stepper.md) |
| **Files and content** | [PDF and file preview](versions/v19/projects/sdcorejs-angular/components/preview/sd-preview.md) · [File explorer](versions/v19/projects/sdcorejs-angular/components/file-explorer/sd-file-explorer.md) · [Upload](versions/v19/projects/sdcorejs-angular/components/upload-file/sd-upload-file.md) · [Editor](versions/v19/projects/sdcorejs-angular/components/editor/sd-editor.md) · [Code editor](versions/v19/projects/sdcorejs-angular/components/code-editor/sd-code-editor.md) · [Image editor](versions/v19/projects/sdcorejs-angular/components/image-editor/sd-image-editor.md) · [Print sheet](versions/v19/projects/sdcorejs-angular/components/print-sheet/sd-print-sheet.md) · [Barcode](versions/v19/projects/sdcorejs-angular/components/barcode/sd-barcode.md) |
| **Status** | [Badge](versions/v19/projects/sdcorejs-angular/components/badge/sd-badge.md) · [Data state](versions/v19/projects/sdcorejs-angular/components/data-state/sd-data-state.md) · [Job progress](versions/v19/projects/sdcorejs-angular/components/job-progress/sd-job-progress.md) · [Audit diff](versions/v19/projects/sdcorejs-angular/components/audit-diff/sd-audit-diff.md) · [AI chat](versions/v19/projects/sdcorejs-angular/components/ai-chat/sd-ai-chat.md) |
| **Forms** | [Input](versions/v19/projects/sdcorejs-angular/forms/input/sd-input.md) · [Number](versions/v19/projects/sdcorejs-angular/forms/input-number/sd-input-number.md) · [Select](versions/v19/projects/sdcorejs-angular/forms/select/sd-select.md) · [Autocomplete](versions/v19/projects/sdcorejs-angular/forms/autocomplete/sd-autocomplete.md) · [Entity picker](versions/v19/projects/sdcorejs-angular/forms/entity-picker/sd-entity-picker.md) · [Tree select](versions/v19/projects/sdcorejs-angular/forms/tree-select/sd-tree-select.md) · [Date](versions/v19/projects/sdcorejs-angular/forms/date/sd-date.md) · [Date range](versions/v19/projects/sdcorejs-angular/forms/date-range/sd-date-range.md) · [Time](versions/v19/projects/sdcorejs-angular/forms/time/sd-time.md) · [Barcode scan](versions/v19/projects/sdcorejs-angular/forms/input-scan/sd-input-scan.md) and 11 more |
| **Services** | [API calls with retry](versions/v19/projects/sdcorejs-angular/services/api/sd-api.md) · [Cache](versions/v19/projects/sdcorejs-angular/services/cache/sd-cache.md) · [Storage](versions/v19/projects/sdcorejs-angular/services/storage/sd-storage.md) · [Notify](versions/v19/projects/sdcorejs-angular/services/notify/sd-notify.md) · [Confirm](versions/v19/projects/sdcorejs-angular/services/confirm/sd-confirm.md) · [Excel export](versions/v19/projects/sdcorejs-angular/services/excel/sd-excel.md) · [Background tasks](versions/v19/projects/sdcorejs-angular/services/task/sd-task.md) · [Unsaved changes](versions/v19/projects/sdcorejs-angular/services/unsaved-changes/sd-unsaved-changes.md) |
| **Modules** | [Auth](versions/v19/projects/sdcorejs-angular/modules/auth/sd-auth.md) · [Keycloak](versions/v19/projects/sdcorejs-angular/modules/keycloak/sd-keycloak.md) · [Permissions](versions/v19/projects/sdcorejs-angular/modules/permission/sd-permission.md) · [Icons](versions/v19/projects/sdcorejs-angular/modules/icon/sd-icon.md) · [Sample screens](versions/v19/projects/sdcorejs-angular/modules/pattern/README.md) |

Built-in text comes in English, Vietnamese, Japanese, Korean and Chinese. Charts are left to the library of your choice.

## Working with it

<details>
<summary><b>Imports</b></summary>
<br />

Everything is standalone and has its own entry point. Import the leaf you need, so that features you don't use stay out of your bundle.

```ts
import { SdButton } from '@sdcorejs/angular/components/button';
import { SdTable, type SdTableOption } from '@sdcorejs/angular/components/table';
import { SdInput } from '@sdcorejs/angular/forms/input';
import { SdNotifyService } from '@sdcorejs/angular/services/notify';
```

</details>

<details>
<summary><b>Forms and validation</b></summary>
<br />

Controls bind with `[(model)]`. To validate several together, pass the same `FormGroup` to `[form]` and give each control a `name`. The control registers itself and cleans up when it goes away.

```ts
import { Component } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { SdInput } from '@sdcorejs/angular/forms/input';

@Component({
  selector: 'app-customer-form',
  standalone: true,
  imports: [SdInput],
  template: `
    <sd-input [form]="customerForm" name="customerName" label="Customer name" required maxlength="100" [(model)]="customer.name" />
  `,
})
export class CustomerFormComponent {
  readonly customerForm = new FormGroup({});
  readonly customer = { name: '' };
}
```

Where they apply, controls support required, length, range, pattern and async custom validation, plus disabled, read-only and viewed states. They don't use `formControlName` or `[(ngModel)]`.

</details>

<details>
<summary><b>Theming and dark mode</b></summary>
<br />

Colours, spacing, radius, shadows and motion are CSS variables. Change them with the `sd.theme()` mixin:

```scss
@use '@sdcorejs/angular/assets/scss/sd-core';
@use '@sdcorejs/angular/assets/scss/themes/default' as sd;

html {
  @include sd.theme(
    (
      primary: #2563eb,
      primary-light: #dbeafe,
      primary-dark: #1d4ed8,
    )
  );
}
```

For dark mode, set `data-sd-theme="dark"` on `<html>`, or use `@include sd.theme($mode: 'auto')` to follow the operating system. See the [theme and tokens guide](versions/v19/projects/sdcorejs-angular/assets/THEME.md) and the [SCSS reference](versions/v19/projects/sdcorejs-angular/assets/STYLE-GUIDE.md).

</details>

<details>
<summary><b>Languages</b></summary>
<br />

The provider in [Quick start](#install) sets the default language: `en`, `vi`, `ja`, `ko` or `zh`.

`I18nService.setLanguage()` switches language, remembers it and reloads the page by default. You can also supply your own catalog with `language: () => catalog`. See the [i18n guide](versions/v19/projects/sdcorejs-angular/i18n/i18n.md).

</details>

<details>
<summary><b>Signals in tests and class code</b></summary>
<br />

Inputs, models and outputs use Angular's signal APIs, and components are `OnPush`. Templates bind as usual. In tests or class code, use the signal contract:

```ts
fixture.componentRef.setInput('value', nextValue);
const currentValue = fixture.componentInstance.value();

const observed: unknown[] = [];
const subscription = fixture.componentInstance.sdChange.subscribe(value => observed.push(value));
subscription.unsubscribe();
```

Signal outputs have `emit()` and `subscribe()` but not the RxJS methods of `EventEmitter`, such as `pipe()`. For end-to-end tests, components expose stable `data-*` attributes, listed in [E2E attributes](versions/v19/projects/sdcorejs-angular/docs/E2E-ATTRIBUTES.md).

</details>

## Documentation

| Where | What it covers |
| :-- | :-- |
| [Live showcase](https://sdcorejs.github.io/sdcorejs-angular/) | Interactive demos with their source code |
| [Sample screens](versions/v19/projects/sdcorejs-angular/modules/pattern/README.md) | List, detail, form, approval and import screens to copy from |
| [Changelog](CHANGELOG.md) | What changed, with migration notes |
| [Docs for your version](https://sdcorejs.github.io/sdcorejs-angular/docs/versions.json) | Markdown guides kept for each published version |

### For AI coding agents

Every guide is also published as plain Markdown with a JSON index, and the sample screens ship inside the npm package. Give your agent these addresses:

```text
https://sdcorejs.github.io/sdcorejs-angular/docs/versions.json           choose the version you installed
https://sdcorejs.github.io/sdcorejs-angular/docs/<version>/index.json    list that version's guides
node_modules/@sdcorejs/angular/modules/pattern/README.md                 choose a sample screen to follow
```

## Versions

- The first number is always the Angular major. `22.3.14` and `19.3.14` are the same release, built for Angular 22 and Angular 19.
- Because that number is taken, a breaking change can arrive in a minor release. The [changelog](CHANGELOG.md) marks each one, so read it before you upgrade.
- Packages for Angular 19 to 21 accept `^19.0.0 || ^20.0.0 || ^21.0.0` peers. The Angular 22 package accepts `^22.0.0` only and starts at `22.2.5`.
- Each change is tested on Angular 19 and 22 with the full unit suite, on 20 and 21 with a build and regression tests, and in the browser against the showcase.

## Contributing

Bug reports and focused pull requests are welcome. For a bug, [open an issue](https://github.com/sdcorejs/sdcorejs-angular/issues) with your Angular major, package version, a small reproduction, and what you expected to happen.

<details>
<summary><b>Set up the repository</b></summary>
<br />

You need Node.js `24.22.1`, npm and Chromium. The source lives in `versions/v19`. The Angular 20, 21 and 22 workspaces are generated from it, so don't edit those by hand.

```bash
git clone https://github.com/sdcorejs/sdcorejs-angular.git
cd sdcorejs-angular

# Install and build the library
npm --prefix versions/v19 ci --legacy-peer-deps
npm --prefix versions/v19 run build

# Run the showcase at http://localhost:4200
npm --prefix showcase ci --legacy-peer-deps
npm --prefix showcase run start

# Test and lint
npm --prefix versions/v19 run test:ci
npm --prefix versions/v19 run lint
```

</details>

<details>
<summary><b>Send a pull request</b></summary>
<br />

1. Branch from `main` and change `versions/v19`. Update tests, showcase and guides when the public API changes.
2. Run the v19 build, tests and lint.
3. From the repository root, run `npm run sync` and `npm run check:sync`, then review the generated changes for Angular 20, 21 and 22.
4. Describe the change under `## [Unreleased]` in [CHANGELOG.md](CHANGELOG.md). Put anything that breaks existing apps under `Changed (BREAKING for consumers)`.
5. Open the pull request and say what users of the library will notice.

To install the other workspaces, use `npm --prefix versions/v20 ci --legacy-peer-deps`, the same for `v21`, and plain `npm --prefix versions/v22 ci` for Angular 22. The release process is in [AGENTS.md](AGENTS.md).

</details>

## Maintainer

Built and maintained by **Trần Thuận Nghĩa**, full stack developer.
[GitHub](https://github.com/sdcorejs) · [LinkedIn](https://www.linkedin.com/in/tran-thuan-nghia/) · [Email](mailto:tran.thuan.nghia@gmail.com)

## License

[MIT](LICENSE)
