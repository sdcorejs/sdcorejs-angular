import { SdAutoidScannerService } from './autoid-scanner.service';
import { SdAutoidHighlightService } from './autoid-highlight.service';

describe('SdAutoidHighlightService', () => {
  let svc: SdAutoidHighlightService;
  let root: HTMLElement;

  const apply = (selectors: readonly string[] = []) => {
    const scanner = new SdAutoidScannerService();
    svc.apply(scanner.scan([{ el: root, region: { id: 'page', kind: 'page', title: 'Trang' } }], selectors).rows);
  };

  beforeEach(() => {
    svc = new SdAutoidHighlightService();
    root = document.createElement('div');
    document.body.appendChild(root);
  });

  afterEach(() => root.remove());

  it('apply outline trên element unique với marker ok (target = chính node khi không có sd-* ancestor)', () => {
    root.innerHTML = `<input data-autoid="a"/>`;
    apply();
    const el = root.querySelector('input') as HTMLElement;
    expect(el.style.outline).toContain('solid');
    expect(el.style.outline).toContain('var(--sd-success');
    expect(el.style.outlineOffset).toBe('2px');
    expect(el.getAttribute('data-sd-autoid-highlight')).toBe('ok');
  });

  it('apply outline đỏ trên target = sd-* host cha (không phải input con)', () => {
    root.innerHTML = `<sd-input><input data-autoid="d"/></sd-input><sd-input><input data-autoid="d"/></sd-input>`;
    apply();
    // Highlight ở sd-input host, KHÔNG ở <input> con.
    root.querySelectorAll('sd-input').forEach(el => {
      const e = el as HTMLElement;
      expect(e.getAttribute('data-sd-autoid-highlight')).toBe('duplicate');
      expect(e.style.outline).toContain('var(--sd-error');
    });
    root.querySelectorAll('input').forEach(el => {
      expect((el as HTMLElement).hasAttribute('data-sd-autoid-highlight')).toBe(false);
    });
  });

  it('apply dedupe khi nhiều [data-autoid] chia sẻ 1 sd-* host', () => {
    root.innerHTML = `<sd-date-range>
      <input data-autoid="forms-date-range-from"/>
      <input data-autoid="forms-date-range-to"/>
    </sd-date-range>`;
    apply();
    const host = root.querySelector('sd-date-range') as HTMLElement;
    expect(host.getAttribute('data-sd-autoid-highlight')).toBe('ok');
    // Chỉ 1 marker trên host (không apply 2 lần).
    expect(root.querySelectorAll('[data-sd-autoid-highlight]').length).toBe(1);
  });

  it('apply idempotent — gọi lần 2 vẫn restore đúng style gốc', () => {
    root.innerHTML = `<input data-autoid="a" style="outline: 1px solid blue;"/>`;
    const el = root.querySelector('input') as HTMLElement;
    const originalOutline = el.style.outline;
    apply();
    apply();
    svc.clear();
    expect(el.style.outline).toBe(originalOutline);
  });

  it('clear remove mọi attribute marker và restore style', () => {
    root.innerHTML = `<input data-autoid="a"/>`;
    const el = root.querySelector('input') as HTMLElement;
    el.style.backgroundColor = 'yellow';
    apply();
    svc.clear();
    expect(el.hasAttribute('data-sd-autoid-highlight')).toBe(false);
    expect(el.hasAttribute('data-sd-autoid-prev-outline')).toBe(false);
    expect(el.hasAttribute('data-sd-autoid-prev-outline-offset')).toBe(false);
    expect(el.hasAttribute('data-sd-autoid-prev-radius')).toBe(false);
    expect(el.style.backgroundColor).toBe('yellow');
  });

  it('highlights missing AutoIDs with a dashed warning', () => {
    root.innerHTML = `<sd-input></sd-input>`;
    const node = root.querySelector('sd-input') as HTMLElement;
    apply(['sd-input']);
    expect(node.style.outline).toContain('dashed');
    expect(node.style.outline).toContain('var(--sd-warning');
    expect(node.getAttribute('data-sd-autoid-highlight')).toBe('missing');
  });

  it('preserves the OK marker for selected controls with an AutoID', () => {
    root.innerHTML = `<sd-input data-autoid="a"></sd-input>`;
    apply();
    const node = root.querySelector('sd-input') as HTMLElement;
    apply(['sd-input']);
    expect(node.getAttribute('data-sd-autoid-highlight')).toBe('ok');
  });
  it('AI-10 restores both the temporary active outline and the original inline style', () => {
    root.innerHTML = '<input data-autoid="a" style="outline: 1px solid blue; box-shadow: none;">';
    const node = root.querySelector('input') as HTMLElement;
    const originalOutline = node.style.outline;
    apply();
    svc.applyActive(node);
    expect(node.style.outline).toContain('var(--sd-primary');
    svc.clearActive();
    expect(node.style.outline).toContain('var(--sd-success');
    svc.clear();
    expect(node.style.outline).toBe(originalOutline);
    expect(node.style.boxShadow).toBe('none');
  });
});
