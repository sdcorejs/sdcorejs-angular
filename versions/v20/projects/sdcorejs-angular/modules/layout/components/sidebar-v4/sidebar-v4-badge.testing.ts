// Fixtures of the Sidebar V4 badge specs (tree, rail, mobile bottom bar). Spec-only: nothing in the library imports this file.
import type { Color } from '@sdcorejs/utils/models';
import type { SdLayoutMenuBadgeType } from '../../services';

/** Badge values the centring specs render: one digit, two digits and a capped count. */
export const BADGE_DIGIT_VALUES: readonly string[] = ['4', '12', '99+'];

/** Every `color` of sd-badge, which a sidebar V4 badge accepts as is. */
export const BADGE_COLORS: readonly Color[] = ['primary', 'secondary', 'info', 'success', 'warning', 'error'];
export const BADGE_TYPES: readonly SdLayoutMenuBadgeType[] = ['solid', 'round'];

const SHADES = ['', '-contrast', '-light', '-dark'] as const;

/** One distinct `rgb()` per `--sd-<color>`, `-contrast`, `-light` and `-dark`, so a spec can tell which token a badge painted. */
export const BADGE_PALETTE: Readonly<Record<string, string>> = Object.fromEntries(
  BADGE_COLORS.flatMap((color, c) => SHADES.map((shade, s) => [`--sd-${color}${shade}`, `rgb(${10 + c}, ${20 + s}, 30)`]))
);

/** Sets `BADGE_PALETTE` on `<html>` and returns the function that removes it again. */
export function applyBadgePalette(): () => void {
  const root = document.documentElement;
  for (const [name, value] of Object.entries(BADGE_PALETTE)) root.style.setProperty(name, value);
  return () => {
    for (const name of Object.keys(BADGE_PALETTE)) root.style.removeProperty(name);
  };
}

/** Background and text colour a badge of `color` and `type` must compute to under `BADGE_PALETTE`. */
export function badgePaletteColors(color: Color, type: SdLayoutMenuBadgeType): { background: string; ink: string } {
  return type === 'round'
    ? { background: BADGE_PALETTE[`--sd-${color}-light`], ink: BADGE_PALETTE[`--sd-${color}-dark`] }
    : { background: BADGE_PALETTE[`--sd-${color}`], ink: BADGE_PALETTE[`--sd-${color}-contrast`] };
}

/**
 * A local system font whose ascent/descent are overridden to 60% / 40%. Centring the line box puts digits about 4px above
 * the middle of a 20px badge in this font, while centring the cap height leaves them in the middle, so the spec fails on
 * the old layout whatever the default font of the test browser is. Resolves `null` when none of the fonts is installed;
 * the spec then measures the inherited font.
 */
export async function loadSkewedBadgeFont(): Promise<FontFace | null> {
  const face = new FontFace(
    'sd-sidebar-v4-badge-skewed',
    'local("Arial"), local("Liberation Sans"), local("DejaVu Sans"), local("Helvetica"), local("Segoe UI")',
    { ascentOverride: '60%', descentOverride: '40%' }
  );
  try {
    document.fonts.add(await face.load());
    return face;
  } catch {
    return null;
  }
}

/**
 * Space above and below the ink of the badge text, in CSS px. The baseline comes from a 0×0 inline-block probe placed after
 * the text; the glyph bounds come from canvas TextMetrics at 100× the font size, scaled back, so they are not rounded to
 * whole pixels.
 */
export function badgeInkGaps(badge: HTMLElement): { top: number; bottom: number } {
  const textNode = Array.from(badge.childNodes).find(node => node.nodeType === Node.TEXT_NODE && node.textContent?.trim());
  if (!textNode) throw new Error('badge has no text');
  const line = document.createElement('span');
  const probe = document.createElement('span');
  probe.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline';
  textNode.replaceWith(line);
  line.append(textNode, probe);
  const box = badge.getBoundingClientRect();
  const baseline = probe.getBoundingClientRect().top - box.top;
  line.replaceWith(textNode);

  const style = getComputedStyle(badge);
  const context = document.createElement('canvas').getContext('2d') as CanvasRenderingContext2D;
  context.font = `${style.fontStyle} ${style.fontWeight} ${parseFloat(style.fontSize) * 100}px ${style.fontFamily}`;
  const metrics = context.measureText(textNode.textContent?.trim() ?? '');
  return {
    top: baseline - metrics.actualBoundingBoxAscent / 100,
    bottom: box.height - baseline - metrics.actualBoundingBoxDescent / 100,
  };
}
