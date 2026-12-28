[![SDCoreJS for Angular. An orders screen built with the library: app menu, query bar, data table and status badges.](https://raw.githubusercontent.com/sdcorejs/sdcorejs-angular/main/images/readme/banner.png)](https://sdcorejs.github.io/sdcorejs-angular/)

# @sdcorejs/angular

[![npm version](https://img.shields.io/npm/v/@sdcorejs/angular?style=flat-square&color=1E6FE8&label=npm)](https://www.npmjs.com/package/@sdcorejs/angular)
[![Monthly npm downloads](https://img.shields.io/npm/dm/@sdcorejs/angular?style=flat-square&color=1E6FE8&label=downloads)](https://www.npmjs.com/package/@sdcorejs/angular)
[![Angular 19, 20, 21 and 22](https://img.shields.io/badge/Angular-19%20%7C%2020%20%7C%2021%20%7C%2022-DD0031?style=flat-square&logo=angular&logoColor=white)](#install)
[![MIT license](https://img.shields.io/github/license/sdcorejs/sdcorejs-angular?style=flat-square&color=FF7A1A)](https://github.com/sdcorejs/sdcorejs-angular/blob/v3.15/LICENSE)

A component library for back-office apps, internal tools and portals. It builds on Angular Material and adds the larger pieces those apps need: data tables with saved filters and Excel export, planning boards, an app layout with permissions, and form controls that all bind and validate the same way.

**[Live showcase](https://sdcorejs.github.io/sdcorejs-angular/)** · [Install](#install) · [First table](#your-first-table) · [What's inside](#whats-inside) · [Changelog](https://github.com/sdcorejs/sdcorejs-angular/blob/v3.15/CHANGELOG.md) · [GitHub](https://github.com/sdcorejs/sdcorejs-angular)

| Kanban | Scheduler |
| :----: | :-------: |
| ![Kanban board of work orders in four lanes, with priority badges on the cards](https://raw.githubusercontent.com/sdcorejs/sdcorejs-angular/main/images/readme/kanban.png) | ![Scheduler day view with one row per driver and their deliveries](https://raw.githubusercontent.com/sdcorejs/sdcorejs-angular/main/images/readme/scheduler.png) |
| **Forms** | **Dark mode** |
| ![Purchase order form with a required email field showing its error](https://raw.githubusercontent.com/sdcorejs/sdcorejs-angular/main/images/readme/form.png) | ![Orders table with a query bar in dark mode](https://raw.githubusercontent.com/sdcorejs/sdcorejs-angular/main/images/readme/dark.png) |

## Install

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

## Your first table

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

You get sorting, a filter under each column title, and paging. When the data lives on your server, change `type` to `'server'` and return `{ items, total }` from `items(filter, paging)`. The [table guide](https://github.com/sdcorejs/sdcorejs-angular/blob/v3.15/versions/v19/projects/sdcorejs-angular/components/table/sd-table.md) covers grouping, tree rows, totals, selection, saved filters and phone cards.

## What's inside

The [live showcase](https://sdcorejs.github.io/sdcorejs-angular/) runs every component with its source code.

| Area | Included |
| :--- | :------- |
| **Data** | Table, query bar, query builder, saved view tabs, tree, org chart, Excel import |
| **Planning** | Kanban, scheduler, dispatch board, calendar, timeline, map panel |
| **App frame** | Layout and menu, page, page list, tab router, breadcrumb, modal, side drawer, window, splitter, stepper |
| **Files and content** | PDF and file preview, file explorer, upload, editors for text, code and images, print sheet, barcode |
| **Status** | Badge, data state, job progress, audit diff, AI chat |
| **Forms** | 21 controls, including input, number, select, autocomplete, entity picker, tree select, date, date range, time and barcode scan |
| **Services** | API calls with retry and cancel, cache, storage, loading, notify, confirm, Excel export, background tasks, unsaved changes |
| **Modules** | Auth, Keycloak, permissions, icons, sample screens |

Built-in text comes in English, Vietnamese, Japanese, Korean and Chinese. Charts are left to the library of your choice.

## Imports

Everything is standalone and has its own entry point. Import the leaf you need, so that features you don't use stay out of your bundle.

```ts
import { SdButton } from '@sdcorejs/angular/components/button';
import { SdTable, type SdTableOption } from '@sdcorejs/angular/components/table';
import { SdInput } from '@sdcorejs/angular/forms/input';
import { SdNotifyService } from '@sdcorejs/angular/services/notify';
```

## Forms

Controls bind with `[(model)]`. To validate several together, pass the same `FormGroup` to `[form]` and give each control a `name`. They don't use `formControlName` or `[(ngModel)]`.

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

## Theming and dark mode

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

For dark mode, set `data-sd-theme="dark"` on `<html>`, or use `@include sd.theme($mode: 'auto')` to follow the operating system. To read a resolved colour in TypeScript, call `readSdTokens()` from `@sdcorejs/angular/utilities/theme`. See the [theme and tokens guide](https://github.com/sdcorejs/sdcorejs-angular/blob/v3.15/versions/v19/projects/sdcorejs-angular/assets/THEME.md) and the [SCSS reference](https://github.com/sdcorejs/sdcorejs-angular/blob/v3.15/versions/v19/projects/sdcorejs-angular/assets/STYLE-GUIDE.md).

## Languages

The provider in [Install](#install) sets the default language: `en`, `vi`, `ja`, `ko` or `zh`. `I18nService.setLanguage()` switches it, remembers the choice and reloads the page by default. You can also supply your own catalog with `language: () => catalog`. See the [i18n guide](https://github.com/sdcorejs/sdcorejs-angular/blob/v3.15/versions/v19/projects/sdcorejs-angular/i18n/i18n.md).

## Documentation

- [Live showcase](https://sdcorejs.github.io/sdcorejs-angular/) with interactive demos and their source code
- [Component guides on GitHub](https://github.com/sdcorejs/sdcorejs-angular#whats-inside)
- [Release notes for the latest version](https://sdcorejs.github.io/sdcorejs-angular/docs/latest/CHANGELOG.md)
- [E2E attributes](https://github.com/sdcorejs/sdcorejs-angular/blob/v3.15/versions/v19/projects/sdcorejs-angular/docs/E2E-ATTRIBUTES.md) for automated tests

AI coding agents can read the same guides as plain Markdown, and the sample screens ship inside this package:

```text
https://sdcorejs.github.io/sdcorejs-angular/docs/versions.json           choose the version you installed
https://sdcorejs.github.io/sdcorejs-angular/docs/<version>/index.json    list that version's guides
node_modules/@sdcorejs/angular/modules/pattern/README.md                 choose a sample screen to follow
```

## Versions and peer dependencies

The first number is always the Angular major. `22.3.14` and `19.3.14` are the same release, built for Angular 22 and Angular 19. Because that number is taken, a breaking change can arrive in a minor release. The [changelog](https://github.com/sdcorejs/sdcorejs-angular/blob/v3.15/CHANGELOG.md) marks each one, so read it before you upgrade.

| Package | Angular peers | Also needs |
| :------ | :------------ | :--------- |
| `^19`, `^20`, `^21` | `^19.0.0 \|\| ^20.0.0 \|\| ^21.0.0` | `rxjs@^7.8.0` |
| `^22`, from `22.2.5` | `^22.0.0` | `rxjs@^7.8.0` |

The Angular peers are `animations`, `cdk`, `common`, `core`, `forms`, `material`, `material-date-fns-adapter`, `platform-browser` and `router`.

## Support and contributing

[Open an issue](https://github.com/sdcorejs/sdcorejs-angular/issues) with your Angular major, package version, a small reproduction, and what you expected to happen. Pull requests are welcome, and the [contributing section](https://github.com/sdcorejs/sdcorejs-angular#contributing) explains the setup.

## Maintainer

Built and maintained by **Trần Thuận Nghĩa**, full stack developer.
[GitHub](https://github.com/sdcorejs) · [LinkedIn](https://www.linkedin.com/in/tran-thuan-nghia/) · [Email](mailto:tran.thuan.nghia@gmail.com)

## License

MIT © Trần Thuận Nghĩa. See the [license](https://github.com/sdcorejs/sdcorejs-angular/blob/v3.15/LICENSE).
