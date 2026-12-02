import { SdAutoidScannerService } from './autoid-scanner.service';

describe('SdAutoidScannerService', () => {
  let svc: SdAutoidScannerService;
  let root: HTMLElement;

  const scan = (el: HTMLElement, selectors: readonly string[] = []) =>
    svc.scan([{ el, region: { id: 'page', kind: 'page', title: 'Trang' } }], selectors).rows.map(row => row.element);

  beforeEach(() => {
    svc = new SdAutoidScannerService();
    root = document.createElement('div');
    document.body.appendChild(root);
  });

  afterEach(() => root.remove());

  it('scan trả mảng rỗng khi không có [data-autoid]', () => {
    root.innerHTML = '<div><span>no autoid</span></div>';
    expect(scan(root)).toEqual([]);
  });

  it('scan trả element với stt tăng dần, xpath đúng format', () => {
    root.innerHTML = `
      <sd-input><input data-autoid="forms-input-email" placeholder="Email"/></sd-input>
      <sd-button><button data-autoid="button-submit">Submit</button></sd-button>
    `;
    const result = scan(root);
    expect(result.length).toBe(2);
    expect(result[0].stt).toBe(1);
    expect(result[1].stt).toBe(2);
    expect(result[0].autoid).toBe('forms-input-email');
    expect(result[0].xpath).toBe('//*[@data-autoid="forms-input-email"]');
  });

  it('scan resolve tag = sd-* parent gần nhất', () => {
    root.innerHTML = `<sd-input><div><input data-autoid="forms-input-email"/></div></sd-input>`;
    const [el] = scan(root);
    expect(el.tag).toBe('sd-input');
  });

  it('scan resolve tag = chính element khi không có sd-* parent', () => {
    root.innerHTML = `<button data-autoid="button-x">x</button>`;
    const [el] = scan(root);
    expect(el.tag).toBe('button');
  });

  it('AI-02 resolves labels and native tags within the pane when another tab reuses the same input ID', () => {
    const outlet = document.createElement('sd-tab-router-outlet');
    outlet.innerHTML = '<div><label for="shared">Wrong tab</label><input id="shared"></div>';
    document.body.appendChild(outlet);
    outlet.appendChild(root);
    root.innerHTML = '<label for="shared">Current tab</label><input id="shared" data-autoid="current">';
    const [item] = scan(root);
    expect(item.name).toBe('Current tab');
    expect(item.tag).toBe('input');
    outlet.remove();
  });

  it('scan flag duplicate khi nhiều element cùng autoid', () => {
    root.innerHTML = `
      <input data-autoid="dup"/>
      <input data-autoid="dup"/>
      <input data-autoid="unique"/>
    `;
    const result = scan(root);
    expect(result.filter(r => r.duplicate).length).toBe(2);
    expect(result.find(r => r.autoid === 'unique')!.duplicate).toBe(false);
  });

  it('resolveName ưu tiên label[for=id]', () => {
    root.innerHTML = `
      <label for="x-email">Email address</label>
      <input id="x-email" data-autoid="forms-input-email"/>
    `;
    const [el] = scan(root);
    expect(el.name).toBe('Email address');
  });

  it('resolveName fallback aria-label → placeholder → title', () => {
    root.innerHTML = `<input data-autoid="a" aria-label="ARIA"/>`;
    expect(scan(root)[0].name).toBe('ARIA');

    root.innerHTML = `<input data-autoid="b" placeholder="PH"/>`;
    expect(scan(root)[0].name).toBe('PH');

    root.innerHTML = `<div data-autoid="c" title="T">x</div>`;
    expect(scan(root)[0].name).toBe('T');
  });

  it('resolveName CSS.escape cho id ký tự đặc biệt (không throw)', () => {
    root.innerHTML = `
      <label for="x.y">Special</label>
      <input id="x.y" data-autoid="weird"/>
    `;
    expect(() => scan(root)).not.toThrow();
  });

  it('resolveText lấy input.value hoặc textContent ≤ 80 ký tự', () => {
    root.innerHTML = `<input data-autoid="a" value="hello"/>`;
    expect(scan(root)[0].text).toBe('hello');

    const long = 'x'.repeat(120);
    root.innerHTML = `<div data-autoid="b">${long}</div>`;
    expect(scan(root)[0].text.length).toBe(80);
  });

  it('AI-06 and AI-07 exclude Inspector controls and retain hidden application elements', () => {
    root.innerHTML =
      '<sd-autoid-inspector><button data-autoid="internal">Inspector</button></sd-autoid-inspector>' +
      '<button data-autoid="hidden-item" style="display:none">Hidden</button>';
    const scoped = svc.scan([{ el: root, region: { id: 'page', kind: 'page', title: 'Trang' } }]);
    expect(scoped.rows.map(row => [row.element.autoid, row.element.visible])).toEqual([['hidden-item', false]]);
  });

  it('AI-08 emits each table group immediately after its parent and keeps its table in the parent', () => {
    root.innerHTML = '<sd-table data-autoid="items"><input data-autoid="field"></sd-table><button data-autoid="outside"></button>';
    const result = svc.scan([{ el: root, region: { id: 'page', kind: 'page', title: 'Trang' } }]);
    expect(result.regions.map(region => region.kind)).toEqual(['page', 'table']);
    expect(result.rows.map(({ element }) => [element.autoid, element.stt])).toEqual([
      ['items', 1],
      ['outside', 2],
      ['field', 3],
    ]);
    expect(result.rows[0].element.region).toBe('page');
    expect(result.rows[2].element.region).toBe(result.regions[1].id);
  });

  it('scan reads data-disabled / data-loading / data-empty / data-value into state object', () => {
    root.innerHTML = `
      <input data-autoid="forms-input-email"
             data-disabled="true"
             data-loading="false"
             data-empty="true"
             data-value="test@example.com"/>
    `;
    const [el] = scan(root);
    expect(el.state.disabled).toBe('true');
    expect(el.state.loading).toBe('false');
    expect(el.state.empty).toBe('true');
    expect(el.state.dataValue).toBe('test@example.com');
    // Attributes not on DOM → undefined.
    expect(el.state.invalid).toBeUndefined();
    expect(el.state.opened).toBeUndefined();
    expect(el.state.count).toBeUndefined();
  });

  it("scan resolves tableScope to closest sd-table's data-autoid", () => {
    root.innerHTML = `
      <sd-table data-autoid="components-table-employees">
        <input data-autoid="forms-input-search"/>
      </sd-table>
    `;
    const results = scan(root);
    // forms-input-search is inside sd-table → tableScope = table autoid
    const inner = results.find(e => e.autoid === 'forms-input-search');
    expect(inner?.tableScope).toBe('components-table-employees');
  });

  it('scan returns undefined tableScope for elements not inside sd-table', () => {
    root.innerHTML = `<input data-autoid="forms-input-email"/>`;
    const [el] = scan(root);
    expect(el.tableScope).toBeUndefined();
  });

  it('scan returns undefined tableScope when element IS the sd-table itself', () => {
    root.innerHTML = `<sd-table data-autoid="components-table-employees"></sd-table>`;
    const [el] = scan(root);
    expect(el.tableScope).toBeUndefined();
  });

  it('scan reads all 5 new validation meta attributes into state', () => {
    root.innerHTML = `
      <input data-autoid="forms-input-email"
             data-required="true"
             data-maxlength="100"
             data-minlength="5"
             data-pattern="VN_PHONE"
             data-error-message="Vui lòng nhập thông tin"/>
    `;
    const [el] = scan(root);
    expect(el.state.required).toBe('true');
    expect(el.state.maxlength).toBe('100');
    expect(el.state.minlength).toBe('5');
    expect(el.state.pattern).toBe('VN_PHONE');
    expect(el.state.errorMessage).toBe('Vui lòng nhập thông tin');
  });

  it('scan returns undefined for validation meta attrs not on DOM', () => {
    root.innerHTML = `<input data-autoid="forms-input-email" data-required="false"/>`;
    const [el] = scan(root);
    expect(el.state.required).toBe('false');
    expect(el.state.maxlength).toBeUndefined();
    expect(el.state.minlength).toBeUndefined();
    expect(el.state.pattern).toBeUndefined();
    expect(el.state.errorMessage).toBeUndefined();
  });

  // ─── notify/toast semantics: data-type / data-title / data-message ──────────

  it('scan reads data-type / data-title / data-message into state', () => {
    root.innerHTML = `
      <div data-autoid="services-notify-toast-success"
           data-type="success"
           data-title="Thành công"
           data-message="Đã lưu dữ liệu"></div>
    `;
    const [el] = scan(root);
    expect(el.state.type).toBe('success');
    expect(el.state.title).toBe('Thành công');
    expect(el.state.message).toBe('Đã lưu dữ liệu');
  });

  it('scan returns undefined for notify attrs not on DOM', () => {
    root.innerHTML = `<input data-autoid="forms-input-email"/>`;
    const [el] = scan(root);
    expect(el.state.type).toBeUndefined();
    expect(el.state.title).toBeUndefined();
    expect(el.state.message).toBeUndefined();
  });

  // ─── fallback for sd-* elements missing data-autoid ─────────────────────────

  it('scan(root, requireSelectors) emits a fallback element for sd-* without data-autoid', () => {
    root.innerHTML = `<sd-button><button>Click</button></sd-button>`;
    const result = scan(root, ['sd-button']);
    const miss = result.find(r => r.missingAutoid);
    expect(miss).toBeTruthy();
    expect(miss!.autoid).toBe('');
    expect(miss!.tag).toBe('sd-button');
    expect(miss!.xpath).toBe('(//sd-button)[1]');
    expect(miss!.warning).toContain('autoid');
  });

  it('scan does NOT emit a fallback when the sd-* already has a data-autoid (self or descendant)', () => {
    root.innerHTML = `<sd-button><button data-autoid="btn-x">x</button></sd-button>`;
    const result = scan(root, ['sd-button']);
    expect(result.filter(r => r.missingAutoid).length).toBe(0);
    expect(result.length).toBe(1);
    expect(result[0].autoid).toBe('btn-x');
  });

  it('scan without requireSelectors keeps prior behavior (no fallback)', () => {
    root.innerHTML = `<sd-button><button>x</button></sd-button>`;
    expect(scan(root)).toEqual([]);
  });

  it('scan reads state + tableScope for a fallback (missing-autoid) element too', () => {
    root.innerHTML = `
      <sd-table data-autoid="components-table-x">
        <sd-input data-required="true"><input/></sd-input>
      </sd-table>
    `;
    const result = scan(root, ['sd-input']);
    const miss = result.find(r => r.missingAutoid);
    expect(miss).toBeTruthy();
    expect(miss!.tag).toBe('sd-input');
    expect(miss!.state.required).toBe('true');
    expect(miss!.tableScope).toBe('components-table-x');
  });
});
