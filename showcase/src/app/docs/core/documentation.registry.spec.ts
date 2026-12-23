import { DOC_CATEGORIES } from './documentation.models';
import { DOC_NAV_GROUPS, DOC_PAGES, findDocPage, getDocPagesByCategory } from './documentation.registry';
import { SHOWCASE_EXAMPLE_SOURCES } from '../generated/example-sources.generated';

const EXPECTED_EXAMPLE_COUNT = 559;
const EXPECTED_CATEGORY_COUNTS = {
  guides: 4,
  components: 54,
  forms: 24,
  directives: 6,
  services: 12,
  'modules-integrations': 11,
  'pipes-utilities': 11,
} as const;

describe('documentation registry', () => {
  it('exposes every document shipped by the current source exactly once', () => {
    const publishedIds = DOC_PAGES.map(page => page.publishedDocId).filter(id => id !== null);
    const localOnlyPages = DOC_PAGES.filter(page => page.publishedDocId === null);

    expect(DOC_PAGES).toHaveSize(122);
    expect(new Set(publishedIds).size).toBe(122);
    expect(DOC_PAGES.some(page => page.category === 'components' && page.slug === 'chart')).toBeFalse();
    expect(localOnlyPages).toHaveSize(0);
    expect(DOC_CATEGORIES).toHaveSize(7);
    for (const category of DOC_CATEGORIES) {
      expect(getDocPagesByCategory(category)).withContext(category).toHaveSize(EXPECTED_CATEGORY_COUNTS[category]);
    }
    expect(DOC_PAGES.reduce((total, page) => total + page.demoSectionCount, 0)).toBe(EXPECTED_EXAMPLE_COUNT);
  });

  it('uses unique stable page ids and category/slug pairs', () => {
    const ids = DOC_PAGES.map(page => page.id);
    const categorySlugs = DOC_PAGES.map(page => `${page.category}/${page.slug}`);

    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(categorySlugs).size).toBe(categorySlugs.length);
  });

  it('keeps the visible tab order consistent', () => {
    for (const page of DOC_PAGES) {
      expect(page.tabs.map(tab => tab.label)).toEqual(['Overview', 'Styling', 'API', 'Examples']);
      expect(page.tabs.map(tab => tab.id)).toEqual(['overview', 'styling', 'api', 'examples']);
    }
  });

  it('retains every existing demo section as optional live metadata on its published page', () => {
    const exampleIds = DOC_PAGES.flatMap(page => page.examples.map(example => example.id));

    expect(new Set(exampleIds).size).toBe(exampleIds.length);
    expect(exampleIds).toHaveSize(EXPECTED_EXAMPLE_COUNT);
    expect(exampleIds).toContain('components-tree-example-tree-detail');
    expect(exampleIds).toContain('forms-input-scan-example-receiving-station');
    expect(exampleIds).toContain('forms-segmented-example-types');
    const switchSections = findDocPage('forms', 'switch')?.examples.map(example => example.sectionId);
    expect(switchSections).toContain('example-kich-thuoc');
    expect(switchSections).toContain('example-ben-trong-bang');
    expect(findDocPage('components', 'table')?.examples.map(example => example.sectionId)).toContain('example-search-bar');
    expect(findDocPage('components', 'table')?.examples.map(example => example.sectionId)).toContain('example-search-bar-voi-nut-tim-kiem');
    expect(findDocPage('components', 'table')?.examples.map(example => example.sectionId)).toContain('example-column-aggregate');
    expect(findDocPage('components', 'table')?.examples.map(example => example.sectionId)).toContain('example-server-khong-biet-tong');
    const fullPageExamples: string[] = [];
    for (const page of DOC_PAGES) {
      expect(page.examples).toHaveSize(page.demoSectionCount);
      for (const example of page.examples) {
        if (example.sectionId === null) {
          fullPageExamples.push(example.sourceKey);
          expect(page.examples).toHaveSize(1);
          expect(example.id).toBe(`${page.id}-showcase`);
        } else {
          expect(example.id.startsWith(`${page.id}-example-`)).withContext(example.sourceKey).toBeTrue();
          expect(example.sectionId.startsWith('example-')).withContext(example.sourceKey).toBeTrue();
        }
        expect(SHOWCASE_EXAMPLE_SOURCES[example.sourceKey]).toBeDefined();
        expect(typeof example.loadComponent).toBe('function');
      }
    }
    expect(fullPageExamples.sort()).toEqual(['components/ai-chat', 'components/autoid-inspector']);
  });

  it('derives navigation groups and canonical/legacy lookup helpers from the registry', () => {
    expect(DOC_NAV_GROUPS.map(group => group.pages.length)).toEqual([4, 54, 24, 6, 12, 11, 11]);
    expect(findDocPage('components', 'button')?.title).toBe('Button');
    expect(findDocPage('directives', 'tooltip')?.publishedDocId).toBe('directives/src/sd-tooltip');
    expect(findDocPage('components', 'generic')?.title).toBe('Form Generic');
    expect(findDocPage('components', 'generic')?.id).toBe('modules-integrations-generic');
    expect(findDocPage('components', 'generic')?.examples[0]?.id).toBe('modules-integrations-generic-example-builder-render');
    expect(findDocPage('modules-integrations', 'generic')?.category).toBe('components');
    expect(findDocPage('modules-integrations', 'icon')?.demoSectionCount).toBe(8);
    expect(findDocPage('components', 'form-generic')?.slug).toBe('generic');
    expect(findDocPage('components', 'icon-configuration')?.slug).toBe('icon');
    expect(findDocPage('forms', 'time')?.demoSectionCount).toBe(4);
    expect(findDocPage('forms', 'time-range')?.publishedDocId).toBe('forms/time-range/sd-time-range');
    expect(findDocPage('services', 'viewport')?.importPath).toBe('@sdcorejs/angular/services/viewport');
    expect(findDocPage('services', 'unsaved-changes')?.demoSectionCount).toBe(4);
    expect(findDocPage('services', 'task')?.demoSectionCount).toBe(4);
    expect(findDocPage('services', 'persistence')?.importPath).toBe('@sdcorejs/angular/services/persistence');
    expect(findDocPage('components', 'job-progress')?.selector).toBe('sd-job-progress');
    expect(findDocPage('components', 'audit-diff')?.demoSectionCount).toBe(4);
    expect(findDocPage('components', 'breadcrumb')?.demoSectionCount).toBe(3);
    expect(findDocPage('components', 'data-state')?.demoSectionCount).toBe(10);
    expect(findDocPage('components', 'kanban')?.selector).toBe('sd-kanban');
    expect(findDocPage('components', 'kanban')?.demoSectionCount).toBe(4);
    expect(findDocPage('forms', 'segmented')?.selector).toBe('sd-segmented');
    expect(findDocPage('forms', 'segmented')?.title).toBe('Segmented control');
    expect(findDocPage('forms', 'segmented')?.demoSectionCount).toBe(4);
    expect(findDocPage('pipes-utilities', 'read-state')?.publishedDocId).toBe('utilities/read-state/sd-read-state');
    expect(findDocPage('pipes-utilities', 'read-state')?.importPath).toBe('@sdcorejs/angular/utilities/read-state');
    expect(findDocPage('services', 'missing')).toBeUndefined();
  });

  it('owns Window examples once and retains the deprecated name as a reference-only page', () => {
    const window = findDocPage('components', 'window');
    const legacy = findDocPage('components', 'modal-resizable');

    expect(window?.selector).toBe('sd-window');
    expect(window?.importPath).toBe('@sdcorejs/angular/components/window');
    expect(window?.status).toBe('experimental');
    expect(window?.demoSectionCount).toBe(4);
    expect(window?.sourcePath).toBe('showcase/src/app/pages/components/window/window-demo.component.ts');
    expect(window?.examples.map(example => example.sectionId)).toContain('example-contract-dong');
    expect(legacy?.selector).toBe('sd-modal-resizable');
    expect(legacy?.importPath).toBe('@sdcorejs/angular/components/modal-resizable');
    expect(legacy?.status).toBe('deprecated');
    expect(legacy?.sourcePath).toBeNull();
    expect(legacy?.demoSectionCount).toBe(0);
    expect(legacy?.examples).toEqual([]);
  });

  it('registers the authored Editor and MiniEditor content and form examples in order', () => {
    const editor = findDocPage('components', 'editor');
    const mini = findDocPage('components', 'mini-editor');
    expect(editor?.demoSectionCount).toBe(3);
    expect(editor?.examples.map(example => example.sectionId)).toEqual([
      'example-soan-noi-dung',
      'example-bieu-mau',
      'example-chi-doc',
    ]);
    expect(mini?.demoSectionCount).toBe(3);
    expect(mini?.examples.map(example => example.sectionId)).toEqual([
      'example-dinh-dang-dau-ra-html',
      'example-dinh-dang-dau-ra-markdown',
      'example-bieu-mau',
    ]);
  });

  it('preserves authored example order and interaction-gates resource-intensive previews', () => {
    expect(
      findDocPage('components', 'button')
        ?.examples.slice(0, 4)
        .map(example => example.title)
    ).toEqual(['Action Popover', 'Biến thể', 'Bảng màu', 'Secondary vs black']);
    for (const slug of ['editor', 'upload-file']) {
      expect(findDocPage('components', slug)?.examples.every(example => example.activation === 'interaction')).toBeTrue();
    }
    expect(findDocPage('components', 'generic')?.examples.every(example => example.activation === 'interaction')).toBeTrue();
    expect(findDocPage('components', 'button')?.examples.every(example => example.activation === 'viewport')).toBeTrue();
  });

  it('links every live demo to its source in the root showcase workspace', () => {
    for (const page of DOC_PAGES) {
      if (page.examples.length === 0) {
        expect(page.sourcePath).withContext(page.id).toBeNull();
      } else {
        expect(page.sourcePath)
          .withContext(page.id)
          .toMatch(/^showcase\/src\/app\/pages\/[\w-]+\/[\w-]+\/[\w-]+-demo\.component\.ts$/);
      }
    }
    expect(findDocPage('components', 'generic')?.sourcePath).toBe(
      'showcase/src/app/pages/components/form-generic/form-generic-demo.component.ts'
    );
  });

  it('exposes the Layout live-demo loader from the modules registry entry', async () => {
    const layoutPage = findDocPage('modules-integrations', 'layout');

    expect(layoutPage?.sourcePath).toBe('showcase/src/app/pages/modules/layout/layout-demo.component.ts');
    expect(layoutPage?.demoSectionCount).toBe(5);
    expect(layoutPage?.examples.map(example => example.sectionId)).toEqual([
      'example-sidebar-v1-classic',
      'example-sidebar-v2-rail',
      'example-sidebar-v3-collapsible',
      'example-sidebar-v4-navigation',
      'example-sidebar-v4-graphite',
    ]);
    expect((await layoutPage?.examples[0]?.loadComponent())?.name).toBe('LayoutDemoComponent');
  });
});
