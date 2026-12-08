/** Inputs of the split between the tab strip and the "More (n)" menu. */
export interface ɵSdViewTabsSplitInput {
  /** Every view id, in display order. */
  readonly ids: readonly string[];
  readonly selectedId: string | null;
  readonly maxVisible: number;
  /** Measured tab widths by id; without them only `maxVisible` applies (scrolling strip, first render, tests). */
  readonly widths?: ReadonlyMap<string, number> | null;
  /** Room for the tabs, "More (n)" excluded. */
  readonly available?: number | null;
  /** Width of the "More (n)" button. */
  readonly moreWidth?: number;
}

export interface ɵSdViewTabsSplit {
  readonly visible: readonly string[];
  readonly hidden: readonly string[];
}

/**
 * Tabs past `maxVisible`, or past the room of the strip, go to "More (n)". The selected tab is never hidden: when it
 * would be, it takes the place of the last visible tab.
 */
export function ɵsdViewTabsSplit(input: ɵSdViewTabsSplitInput): ɵSdViewTabsSplit {
  const { ids, selectedId } = input;
  const cap = Math.max(1, Math.floor(input.maxVisible) || 1);
  const visible = ids.slice(0, cap);
  if (selectedId !== null && ids.includes(selectedId) && !visible.includes(selectedId)) {
    visible[visible.length - 1] = selectedId;
  }
  const widths = input.widths;
  const available = input.available;
  if (widths && available !== null && available !== undefined && available > 0) {
    const widthOf = (id: string): number => widths.get(id) ?? 0;
    const total = (list: readonly string[]): number => list.reduce((sum, id) => sum + widthOf(id), 0);
    const room = (count: number): number => available - (count < ids.length ? (input.moreWidth ?? 0) : 0);
    while (visible.length > 1 && total(visible) > room(visible.length)) {
      // Drop the last tab that is not the selected one.
      let index = visible.length - 1;
      if (visible[index] === selectedId) index--;
      visible.splice(index, 1);
    }
  }
  const shown = new Set(visible);
  return { visible, hidden: ids.filter(id => !shown.has(id)) };
}
