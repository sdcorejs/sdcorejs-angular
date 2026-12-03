import type { AutoidElement, AutoidRegion } from '../models/autoid-element.model';
import type { AutoidBundle, AutoidExportMeta } from '../models/autoid-export-format.model';
import { SdAutoidExportService } from './autoid-export.service';

const page: AutoidRegion = { id: 'page', kind: 'page', title: 'Trang' };
const overlay: AutoidRegion = { id: 'overlay', kind: 'overlay', title: 'Xác nhận' };
const meta: AutoidExportMeta = {
  pageUrl: '/customers?filter=new',
  pageTitle: 'Customers',
  timestamp: '2026-12-02T15:42:10Z',
  url: 'https://portal.example.test/customers?filter=new',
  pathname: '/customers',
  search: '?filter=new',
  queryParams: { filter: 'new' },
  params: { id: '42' },
};
const element = (overrides: Partial<AutoidElement> = {}): AutoidElement => ({
  stt: 1,
  region: 'page',
  visible: true,
  name: 'A | B',
  autoid: 'save',
  tag: 'sd-button',
  text: 'line 1\nline "2"',
  xpath: '//*[@data-autoid="save"]',
  duplicate: false,
  state: {},
  ...overrides,
});

function fixture(): AutoidBundle {
  return {
    origin: 'https://portal.example.test',
    generatedAt: meta.timestamp,
    requirement: 'AC1 · Lưu khách hàng',
    steps: [
      {
        id: '1',
        label: 'Khách hàng',
        tabName: 'Danh bạ',
        meta,
        regions: [page],
        elements: [
          element({ duplicate: true, state: { disabled: 'false', required: 'true', minlength: '2', dataValue: 'A | B' } }),
          element({ stt: 2, duplicate: true }),
        ],
      },
      {
        id: '2',
        label: 'Khách hàng · Xác nhận',
        meta,
        regions: [overlay],
        elements: [
          element({
            region: 'overlay',
            name: 'Xác nhận',
            autoid: '',
            xpath: '(//sd-button)[3]',
            missingAutoid: true,
            visible: false,
            state: { invalid: 'true', errorMessage: 'Bắt buộc', loading: 'true' },
          }),
        ],
      },
    ],
  };
}

describe('SdAutoidExportService', () => {
  const exporter = new SdAutoidExportService();

  it('AI-13 serializes instructions, both steps, overlay, escaped cells and scoped warnings in Markdown', () => {
    const result = exporter.toAiMarkdown(fixture());
    expect(result).toContain('# Ngữ cảnh màn hình để sinh test case');
    expect(result).toContain('## Yêu cầu\n\nAC1 · Lưu khách hàng');
    expect(result).toContain('## Bước 1 · Khách hàng');
    expect(result).toContain('- Route params: id=42');
    expect(result).toContain('A \\| B');
    expect(result).toContain('line 1 line "2"');
    expect(result).toContain('bắt buộc · tối thiểu 2');
    expect(result).toContain('### Hộp thoại · Xác nhận');
    expect(result).toContain('THIẾU · `(//sd-button)[3]`');
    expect(result).toContain('invalid: Bắt buộc; loading; ẩn');
    expect(result).toContain('## Cảnh báo autoid');
    expect(result).toContain('- Bước 1: `save` xuất hiện 2 lần');
    expect(result).not.toContain('disabled');
  });

  it('AI-13 omits the requirement block when the requirement is blank', () => {
    expect(exporter.toAiMarkdown({ ...fixture(), requirement: '  ' })).not.toContain('## Yêu cầu');
  });

  it('AI-14 emits JSON v2 with grouped steps, original DOM state and optional fields', () => {
    const parsed = JSON.parse(exporter.toJson(fixture()));
    expect(parsed.version).toBe(2);
    expect(parsed.meta.requirement).toBe('AC1 · Lưu khách hàng');
    expect(parsed.steps.map((step: { index: number }) => step.index)).toEqual([1, 2]);
    expect(parsed.steps[0].regions[0].elements[0]).toEqual(
      jasmine.objectContaining({
        autoid: 'save',
        duplicate: true,
        required: 'true',
        minlength: '2',
        value: 'A | B',
        visible: true,
        state: { disabled: 'false', required: 'true', minlength: '2', dataValue: 'A | B' },
      })
    );
    expect(parsed.steps[1].regions[0]).toEqual(jasmine.objectContaining({ kind: 'overlay', title: 'Xác nhận' }));
    expect(parsed.steps[1].regions[0].elements[0]).toEqual(
      jasmine.objectContaining({
        autoid: '',
        xpath: '(//sd-button)[3]',
        missingAutoid: true,
        visible: false,
      })
    );
    expect(JSON.parse(exporter.toJson({ ...fixture(), requirement: undefined })).meta.requirement).toBeUndefined();
  });

  it('AI-14 labels both steps and doubles embedded quotes in CSV', () => {
    const result = exporter.toCsv(fixture());
    expect(result).toMatch(/^step,region,stt,name,tag,autoid,xpath,required,maxlength,pattern,state,value,visible\n/u);
    expect(result).toContain('1,"Trang",2,"A | B","sd-button","save"');
    expect(result).toContain('"line 1\nline ""2""",true');
    expect(result).toContain('2,"Hộp thoại · Xác nhận",1');
    expect(result).toContain('"thiếu autoid; invalid: Bắt buộc; loading; ẩn"');
  });

  it('retains the last repeated query value', () => {
    expect(exporter.parseQueryParams('?filter=old&filter=new&n=2')).toEqual({ filter: 'new', n: '2' });
  });
});
