# `<sd-section>` and `<sd-section-item>`

`sd-section` is the standard card-style wrapper for related fields, tables, and detail blocks. `sd-section-item` is the compact label/value row intended to live inside a section body.

## Import

```ts
import { SdSection, SdSectionItem } from '@sdcorejs/angular/components/section';
```

## `<sd-section>` Inputs

| Name | Type | Default | Notes |
| --- | --- | --- | --- |
| `title` | `string \| null \| undefined` | `undefined` | Header title. |
| `subTitle` | `string \| null \| undefined` | `undefined` | Optional secondary line below the title. |
| `headingLevel` | `SdSectionHeadingLevel` | `2` | `2 \| 3 \| 4 \| 5 \| 6 \| 'none'`: heading level of the title for assistive technology. The look does not change. See *Heading level*. |
| `icon` | `string \| null \| undefined` | `undefined` | Material icon name shown before the title, centered at 20px inside a 32px soft background tile. |
| `iconColor` | `Color` | `'primary'` | Icon color token; the tile background uses the matching light tone. |
| `iconShape` | `SdIconShape \| null \| undefined` | `undefined` | Tile shape: `'square'` (8px radius), `'circle'` or `'none'` (no background). Leave unset to inherit `provideSdIcon({ defaultShape })` (default `square`). See [icon tile shape](../../modules/icon/sd-icon.md#icon-tile-shape). |
| `collapsed` | `boolean` model | `false` | Two-way bindable through `[(collapsed)]`. |
| `collapsible` | `boolean` | `false` | Enables header click collapse. Bare attribute = true. |
| `hideHeader` | `boolean` | `false` | Hides the header row. Bare attribute = true. |
| `dividers` | `SdSectionDividers` | `'all'` | Show both inner rules, only `'header'`, only `'footer'`, or `'none'`. |
| `appearance` | `SdSectionAppearance` | `'elevated'` | `'outlined'` uses a flat inset stroke in `--sd-border`. `'flush'` provides a transparent, square-edged surface. |

## Heading level

The title is a heading (`role="heading"` with `aria-level`), so screen reader users can list the sections of a page and jump between them. Choose the level from the place of the section, not from its look:

| Place | `headingLevel` |
| --- | --- |
| Directly in `sd-page`, `sd-page-detail`, `sd-page-form` or `sd-page-list` (their title is the `<h1>`) | `2` (default) |
| Inside another section | One level deeper than the parent, for example `3`. The library does not guess it. |
| In `sd-side-drawer` or `sd-modal` | `2` for the main sections of the panel |
| A section that only frames a block and is not part of the outline of the page | `'none'` |

```html
<sd-section title="Customer">
  <sd-section title="Address" appearance="flush" dividers="none" [headingLevel]="3">…</sd-section>
</sd-section>
<sd-section title="Tip" headingLevel="none">…</sd-section>
```

There is no heading without a `title`, with `hideHeader`, or when `[sdHeaderLeft]` replaces the title block. Content projected into `[sdHeaderLeft]` brings its own heading element.

## Horizontal padding

Set `--sd-section-padding-inline` on the host to change the horizontal padding of its header, footer and item rows. All appearances default to 16px. Nested sections inherit a custom value.

```html
<sd-section title="Shipment" dividers="none">…</sd-section>

<sd-side-drawer title="Shipment">
  <sd-section title="Delivery" appearance="flush" dividers="none" style="--sd-section-padding-inline: 0">
    <sd-section-item label="Destination">Hà Nội</sd-section-item>
  </sd-section>
</sd-side-drawer>

<sd-section title="Itinerary" class="itinerary">
  <sd-section title="Origin" appearance="flush" dividers="none">…</sd-section>
  <sd-section title="Destination" appearance="flush" dividers="none">…</sd-section>
</sd-section>
```

The container can draw a rule between its children with `.itinerary sd-section + sd-section { border-top: 1px solid var(--sd-border); }`.

## `<sd-section>` Slots

| Selector | Where it renders |
| --- | --- |
| `[sdHeaderLeft]` | Header left. Replaces the default icon/title/subtitle block. |
| `[sdHeaderRight]` | Header right, before the collapse chevron. |
| (default) | Body/content. Padding is `0` by default. |
| `[sdFooterLeft]` | Footer left action group. |
| `[sdFooterRight]` | Footer right action group. |

Section header/footer padding is `8px 16px`. Section body padding is `0`. Use `sd-section-item` rows or add your own wrapper for free-form content. The footer is hidden when both footer slots are empty.

## `<sd-section-item>` Inputs

| Name | Type | Default | Notes |
| --- | --- | --- | --- |
| `label` | `string` | `''` | Left label text. Optional when the left column is projected through `[itemLeft]`. |
| `labelWidth` | `string` | `'150px'` | CSS width of the label column. With `labelWidth="auto"`, the label fills the available space and the value aligns to the end. |

Each item row uses `8px 16px` padding and projects the value in the default slot.

## `<sd-section-item>` Slots

| Selector | Where it renders |
| --- | --- |
| `[itemLeft]` | Left column (`.c-item-label`), replacing `label`. The column keeps `labelWidth` and its `T14R text-secondary` classes. |
| (default) | Value column (`.c-item-content`). |

- `[itemLeft]` uses `ng-content` default content: `label` renders only when no `[itemLeft]` element is projected. Put typography classes such as `T14M` on the projected element. It inherits the `text-secondary` colour unless it sets its own colour class.
- The fallback is fixed when the template compiles, not at runtime. An `[itemLeft]` element inside `@if` counts as projected even when the condition is false, so the left column stays blank instead of showing `label`. To switch conditionally, put the `@if` around the whole `<sd-section-item>` or bind `label` alone.
- `label` is optional (default `''`). Leaving out both `label` and `[itemLeft]` renders an empty left column that still takes `labelWidth`.

## Examples

```html
<sd-section title="Orders">
  <sd-section-item labelWidth="auto">
    <span itemLeft class="T14M">Order ORD-1042</span>
    <sd-badge title="Approved" color="success"></sd-badge>
    <span>1,250,000 ₫</span>
  </sd-section-item>
</sd-section>
```

```html
<sd-section icon="info" title="General info" subTitle="Basic employee profile">
  <sd-section-item label="Name">Nguyen Van An</sd-section-item>
  <sd-section-item label="Email">an.nv@onemount.com</sd-section-item>

  <sd-button sdFooterLeft type="text" title="History"></sd-button>
  <sd-button sdFooterRight type="fill" color="primary" title="Save"></sd-button>
</sd-section>
```

```html
<sd-section icon="apartment" title="Unit A-12.05">
  <sd-section-item labelWidth="180px">
    <span itemLeft class="T14M">General info</span>
  </sd-section-item>
  <sd-section-item label="Area" labelWidth="180px">75 m²</sd-section-item>
</sd-section>
```

```html
<sd-section [hideHeader]="true">
  <div class="section-body">
    Free-form content adds its own padding.
  </div>
</sd-section>
```

## Accessibility

- The header is **never** `aria-hidden`. It holds the title/subtitle and everything projected into `[sdHeaderLeft]` / `[sdHeaderRight]` (usually real buttons) — hiding it erased all of that from the accessibility tree while the region still took clicks.
- The title is a heading of level `headingLevel`, see *Heading level*.
- When `collapsible` is set, a localized native `<button>` exposes the collapse action through `aria-label`, `aria-expanded`, `aria-controls`, and a visible focus ring. Native Enter/Space behavior works without turning the projected header container into a nested interactive control.
- When `collapsible` is **not** set, the header stays non-interactive and no collapse trigger is rendered.
- Header whitespace remains clickable for compatibility. Clicks from projected links, buttons, form controls, editable content, roles, or explicit tab stops do not bubble into a second collapse action. Only elements inside the header count: a focusable element around the section, such as a host with `tabindex="0"`, does not block the header click.
- Collapsed body content is removed from the DOM, so focusable descendants are never left inside an `aria-hidden` container.

## Inside a page with a table of contents

Every outermost `sd-section` registers itself with the nearest `SD_SECTION_REGISTRY` (exported from this entry), also when it sits in a child component. `sd-page` provides the registry for its `toc`, so a form split into `-form` components still lists all its groups. A section inside another `sd-section` does not register: it is part of its parent.
