import { Injectable } from '@angular/core';
import type { AutoidElement, AutoidRegion } from '../models/autoid-element.model';
import type { AutoidBundle, AutoidExportFormat, AutoidStep } from '../models/autoid-export-format.model';

const dateFormat = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export const AUTOID_EXPORT_FORMATS = {
  md: { label: 'Markdown', extension: 'md', mime: 'text/markdown;charset=utf-8' },
  json: { label: 'JSON', extension: 'json', mime: 'application/json' },
  csv: { label: 'CSV', extension: 'csv', mime: 'text/csv;charset=utf-8' },
} as const;

export function autoidValue(element: AutoidElement): string {
  return element.state.dataValue ?? element.text;
}

export function autoidConstraints(element: AutoidElement): string[] {
  const { required, maxlength, minlength, pattern } = element.state;
  return [
    required === 'true' ? 'bắt buộc' : '',
    maxlength ? `tối đa ${maxlength}` : '',
    minlength ? `tối thiểu ${minlength}` : '',
    pattern ? `mẫu ${pattern}` : '',
  ].filter(Boolean);
}

export function autoidStates(element: AutoidElement, duplicateCount?: number): string[] {
  const { invalid, errorMessage, disabled, loading, opened, count } = element.state;
  return [
    element.duplicate ? (duplicateCount ? `trùng ×${duplicateCount}` : 'trùng') : '',
    element.missingAutoid ? 'thiếu autoid' : '',
    invalid === 'true' ? (errorMessage ? `invalid: ${errorMessage}` : 'invalid') : '',
    disabled === 'true' ? 'disabled' : '',
    loading === 'true' ? 'loading' : '',
    opened === 'true' ? 'opened' : '',
    element.visible ? '' : 'ẩn',
    count === undefined ? '' : `${count} dòng`,
  ].filter(Boolean);
}

@Injectable({ providedIn: 'root' })
export class SdAutoidExportService {
  serialize(bundle: AutoidBundle, format: AutoidExportFormat): string {
    switch (format) {
      case 'md':
        return this.toAiMarkdown(bundle);
      case 'json':
        return this.toJson(bundle);
      case 'csv':
        return this.toCsv(bundle);
    }
  }

  toAiMarkdown(bundle: AutoidBundle): string {
    const total = bundle.steps.reduce((count, step) => count + step.elements.length, 0);
    const time = Object.fromEntries(dateFormat.formatToParts(new Date(bundle.generatedAt)).map(part => [part.type, part.value]));
    const timestamp = `${time['day']}/${time['month']}/${time['year']} ${time['hour']}:${time['minute']}`;
    const lines = [
      '# Ngữ cảnh màn hình để sinh test case',
      '',
      `- Ứng dụng: ${bundle.origin}`,
      `- Xuất lúc: ${timestamp}`,
      `- Số bước: ${bundle.steps.length} · ${total} phần tử`,
      '- Locator: `//*[@data-autoid="<autoid>"]`. Phần tử thiếu autoid ghi xpath theo vị trí.',
    ];
    if (bundle.requirement?.trim()) lines.push('', '## Yêu cầu', '', bundle.requirement.trim());
    const warnings: string[] = [];
    for (const [index, step] of bundle.steps.entries()) {
      const number = index + 1;
      const counts = this.duplicateCounts(step);
      lines.push(
        '',
        `## Bước ${number} · ${step.label}`,
        '',
        `- Tab: ${step.tabName ?? step.meta.pageTitle}`,
        `- URL: \`${step.meta.pageUrl}\``
      );
      if (step.meta.params && Object.keys(step.meta.params).length) {
        lines.push(`- Route params: ${new URLSearchParams(step.meta.params)}`);
      }
      for (const region of step.regions) {
        const elements = this.inRegion(step, region);
        if (!elements.length) continue;
        const heading = this.regionHeading(region);
        lines.push(
          '',
          `### ${heading}`,
          '',
          '| # | Tên | Loại | autoid | Ràng buộc | Trạng thái | Giá trị |',
          '| --- | --- | --- | --- | --- | --- | --- |'
        );
        for (const element of elements) {
          const locator = element.missingAutoid ? `THIẾU · \`${element.xpath}\`` : `\`${element.autoid}\``;
          const values = [
            element.stt,
            element.name,
            element.tag,
            locator,
            autoidConstraints(element).join(' · '),
            autoidStates(element, counts.get(element.autoid)).join('; '),
            autoidValue(element),
          ];
          lines.push(`| ${values.map(value => this.mdCell(String(value))).join(' | ')} |`);
          if (element.missingAutoid)
            warnings.push(
              `- Bước ${number} · ${heading}: ${element.tag} "${this.mdCell(element.name)}" thiếu autoid, đang dùng \`${element.xpath}\``
            );
        }
      }
      for (const [autoid, count] of counts) {
        if (count > 1) warnings.push(`- Bước ${number}: \`${autoid}\` xuất hiện ${count} lần`);
      }
    }
    if (warnings.length) lines.push('', '## Cảnh báo autoid', ...warnings);
    return lines.join('\n');
  }

  toJson(bundle: AutoidBundle): string {
    const { steps, generatedAt, origin } = bundle;
    const requirement = bundle.requirement?.trim() || undefined;
    return JSON.stringify(
      {
        version: 2,
        meta: { origin, generatedAt, requirement },
        steps: steps.map((step, index) => ({
          index: index + 1,
          label: step.label,
          tab: step.tabName ?? step.meta.pageTitle,
          url: step.meta.pageUrl,
          params: step.meta.params,
          meta: step.meta,
          regions: step.regions.map(region => ({
            kind: region.kind,
            title: region.title,
            scope: region.scope,
            elements: this.inRegion(step, region).map(element => {
              const state = Object.fromEntries(Object.entries(element.state).filter(([, value]) => value !== undefined));
              const { name, tag, autoid, xpath, visible } = element;
              const { required, maxlength, minlength, pattern } = element.state;
              return {
                name,
                tag,
                autoid,
                xpath,
                missingAutoid: element.missingAutoid || undefined,
                duplicate: element.duplicate || undefined,
                required,
                maxlength,
                minlength,
                pattern,
                state: Object.keys(state).length ? state : undefined,
                value: autoidValue(element) || undefined,
                visible,
              };
            }),
          })),
        })),
      },
      null,
      2
    );
  }

  toCsv(bundle: AutoidBundle): string {
    const lines = ['step,region,stt,name,tag,autoid,xpath,required,maxlength,pattern,state,value,visible'];
    for (const [index, step] of bundle.steps.entries()) {
      const counts = this.duplicateCounts(step);
      for (const region of step.regions) {
        for (const element of this.inRegion(step, region)) {
          const { required, maxlength, pattern } = element.state;
          const values = [
            index + 1,
            this.regionHeading(region),
            element.stt,
            element.name,
            element.tag,
            element.autoid,
            element.xpath,
            required ?? '',
            maxlength ?? '',
            pattern ?? '',
            autoidStates(element, counts.get(element.autoid)).join('; '),
            autoidValue(element),
            element.visible,
          ];
          lines.push(values.map(value => (typeof value === 'string' ? `"${value.replaceAll('"', '""')}"` : String(value))).join(','));
        }
      }
    }
    return `${lines.join('\n')}\n`;
  }

  private duplicateCounts(step: AutoidStep): Map<string, number> {
    const counts = new Map<string, number>();
    for (const { autoid } of step.elements) {
      if (autoid) counts.set(autoid, (counts.get(autoid) ?? 0) + 1);
    }
    return counts;
  }

  private inRegion(step: AutoidStep, region: AutoidRegion): AutoidElement[] {
    return step.elements.filter(element => element.region === region.id);
  }

  private regionHeading(region: AutoidRegion): string {
    if (region.kind === 'overlay') return `Hộp thoại · ${region.title}`;
    if (region.kind === 'table') return `Bảng \`${region.scope}\``;
    return region.title;
  }

  private mdCell(value: string): string {
    return value.replaceAll('|', '\\|').replace(/\r?\n/gu, ' ') || '—';
  }

  /** Parse a `location.search` string into a flat key/value map (last value wins). */
  parseQueryParams(search: string): Record<string, string> {
    const out: Record<string, string> = {};
    new URLSearchParams(search || '').forEach((v, k) => {
      out[k] = v;
    });
    return out;
  }

  download(content: string, filename: string, mime: string): void {
    const blob = new Blob([content], { type: mime });
    this.downloadBlob(blob, filename);
  }

  downloadBlob(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  async copyToClipboard(content: string): Promise<void> {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(content);
      return;
    }
    // Fallback cho browser cũ / context không có clipboard API.
    const ta = document.createElement('textarea');
    ta.value = content;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
  }
}
