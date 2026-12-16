import { ConfiguredColumn, ConfiguredTable } from '../models/table-option-config.model';
import { SdTableOption } from '../models/table-option.model';
import { SdTableExternalFilter, SdTableOptionFilter } from './table-filter/table-filter.model';

/**
 * Whether an external filter is shown before the user changes it: yes, unless `hidden` or a legacy `defaultShowing: false`.
 * A `required` one is always shown: hidden, it would block the read with no place to fill it in.
 */
export const sdTableExternalShown = ({
  hidden,
  defaultShowing,
  required,
}: Pick<SdTableExternalFilter, 'hidden' | 'defaultShowing' | 'required'>): boolean => !!required || !(hidden ?? defaultShowing === false);

/** The column setup of an option before anyone changes it: every column that is not `hidden`, in option order. */
export const defaultConfiguredTable = (option: SdTableOption | undefined): ConfiguredTable => ({
  columns:
    option?.columns
      ?.filter(e => !e.hidden)
      .map(e => ({
        origin: {
          field: e.field,
          title: typeof e.title === 'string' ? e.title : e.title?.title,
          width: e.width,
          invisible: e.invisible,
          fixed: e.fixed,
          truncate: e?.cell?.truncate?.enable,
        },
        title: typeof e.title === 'string' ? e.title : e.title?.title,
        width: e.width,
        invisible: e.invisible,
        fixed: e.fixed,
        truncate: e?.cell?.truncate?.enable,
      })) || [],
});

// why: so với `origin` đã lưu chứ không với option hiện tại — tiêu đề dịch theo ngôn ngữ hay đổi trong code không
// phải là thiết lập của người dùng. Giá trị rỗng nghĩa là "dùng giá trị gốc", như `loadConfigurationResult` đọc.
const changedFromOrigin = (column: ConfiguredColumn): boolean => {
  const { origin } = column;
  return (
    (column.title || origin.title) !== origin.title ||
    (column.width || origin.width) !== origin.width ||
    !!column.invisible !== !!origin.invisible ||
    !!column.fixed !== !!origin.fixed ||
    !!(column.truncate ?? origin.truncate) !== !!origin.truncate
  );
};

/** What `loadConfigurationResult` reads from a stored column: empty values fall back to `origin`. */
const effectiveColumn = (column: ConfiguredColumn) => {
  const { origin } = column;
  return [
    origin.field,
    column.title || origin.title,
    column.width || origin.width,
    !!column.invisible,
    !!column.fixed,
    !!(column.truncate ?? origin.truncate),
  ];
};

/**
 * Whether two column setups build the same table: the same columns in the same order, with the same title, width,
 * visibility, fixed and truncate. A value set back to its original counts as unchanged.
 */
export const sdTableSameColumnSetup = (left: ConfiguredTable | undefined, right: ConfiguredTable | undefined): boolean => {
  const a = left?.columns ?? [];
  const b = right?.columns ?? [];
  return (
    a.length === b.length &&
    a.every((column, index) => {
      const other = effectiveColumn(b[index]);
      return effectiveColumn(column).every((value, part) => value === other[part]);
    })
  );
};

/**
 * Whether the table uses a setup of its own: the stored columns differ from the defaults in order, visibility, title,
 * width (the settings modal or a resize on the table), fixed or truncate, the inline external filters differ from
 * their default (`hidden`), or the stored filter mode differs from `filter.mode` (only while `filter.modeSelectable` is not
 * `false`). Columns added to or removed from the option since the setup was stored do not count.
 */
export const sdTableHasCustomSetup = ({
  option,
  configuration,
  inlineExternal,
  filterMode,
}: {
  option: SdTableOption | undefined;
  configuration: ConfiguredTable | undefined;
  inlineExternal?: Record<string, boolean>;
  filterMode?: SdTableOptionFilter['mode'];
}): boolean => {
  const defaults = defaultConfiguredTable(option).columns!.map(column => column.origin.field);
  const known = new Set(defaults);
  const stored = (configuration?.columns ?? []).filter(column => known.has(column.origin.field));
  const storedFields = new Set(stored.map(column => column.origin.field));
  const order = defaults.filter(field => storedFields.has(field));
  if (stored.some((column, index) => column.origin.field !== order[index] || changedFromOrigin(column))) return true;

  const filter = option?.filter;
  if (filter?.disabled) return false;
  if (filterMode && filter?.modeSelectable !== false && filterMode !== (filter?.mode ?? 'default')) return true;
  if (!inlineExternal) return false;
  return (filter?.externalFilters ?? []).some(external => !!inlineExternal[external.field] !== sdTableExternalShown(external));
};
