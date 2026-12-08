// Count formats of `sd-view-tabs`, the same `Intl.NumberFormat` options as the compact stats of `sd-card`.

const compactFormats = new Map<string, Intl.NumberFormat>();
const fullFormats = new Map<string, Intl.NumberFormat>();

function format(cache: Map<string, Intl.NumberFormat>, locale: string, options: Intl.NumberFormatOptions): Intl.NumberFormat {
  let formatter = cache.get(locale);
  if (!formatter) {
    try {
      formatter = new Intl.NumberFormat(locale, options);
    } catch {
      formatter = new Intl.NumberFormat(undefined, options);
    }
    cache.set(locale, formatter);
  }
  return formatter;
}

/** Short count shown in the chip: `18`, `1.2K` / `1,2 N`, `1.3M` / `1,3 Tr`. */
export function ɵsdViewTabsCompactCount(value: number, locale: string): string {
  return format(compactFormats, locale, { notation: 'compact', maximumFractionDigits: 1 }).format(value);
}

/** Full count for the accessible name and announcements: `1,200` / `1.200`. */
export function ɵsdViewTabsFullCount(value: number, locale: string): string {
  return format(fullFormats, locale, { maximumFractionDigits: 0 }).format(value);
}
