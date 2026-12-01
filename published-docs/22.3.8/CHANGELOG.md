# @sdcorejs/angular 22.3.8

Release tag `v3.8`, published 2026-12-01.

Packages `19.3.8` · `20.3.8` · `21.3.8` · `22.3.8`, validated against `*.3.7`.

> [!IMPORTANT]
> **Before upgrading:** If your portal reads translated text during startup or renders HTML on the server, register `provideSdCore()` at bootstrap or preload the catalogs. Await live language changes before reading translated text, and add the new date message to custom catalogs.

**Highlights**

- Portals load the selected language catalog on demand. The default language is Vietnamese when storage is empty.
- Date pickers can block individual days. Utility columns keep their controls centered when a table shows inline filters.

### Changed (BREAKING for consumers)

#### i18n

- Built-in catalogs load asynchronously. Register `provideSdCore()` for translations during initial render and SSR. A component that caches translated strings can also await `i18n.initialize()` before it reads them. See the [i18n migration and eager provider](https://github.com/sdcorejs/sdcorejs-angular/blob/v3.8/versions/v19/projects/sdcorejs-angular/i18n/i18n.md#load-only-the-portal-languages).

- Await `i18n.setLanguage(language, { reload: false })` before reading the selected language or its messages. A live switch can return a promise while it fetches the catalog.
- Add `core.form.date.unavailable-date` to custom exhaustive `I18nCatalog` objects. The five built-in catalogs supply this validation message.

### Added

#### i18n

- Built-in languages now load on demand by default. Register `provideSdCore()` for translation before first render, or supply `provideSdI18n` to restrict languages. Migrate code that needs synchronously initialized catalogs using the [bootstrap or eager compatibility provider](https://github.com/sdcorejs/sdcorejs-angular/blob/v3.8/versions/v19/projects/sdcorejs-angular/i18n/i18n.md#load-only-the-portal-languages).

#### SdDate

- `[dateFilter]` disables individual calendar days and rejects typed or pasted dates that the filter blocks.

### Fixed

#### Table

- Desktop inline filters appear only under data columns. The select-all checkbox and utility header actions are centered, and the row drag handle stays centered in its cell.

### Security

#### Excel

- Use the MIT-licensed `exceljs-lts@4.5.6` distribution under the existing `exceljs` import name. It removes the vulnerable UUID dependency from workbook metadata and the prebuilt browser bundle (CVE-2026-41907).

## Compare with the previous release

- Previous documented release: [22.3.7](https://sdcorejs.github.io/sdcorejs-angular/docs/22.3.7/index.json)
- Source diff: https://github.com/sdcorejs/sdcorejs-angular/compare/v3.7...v3.8
