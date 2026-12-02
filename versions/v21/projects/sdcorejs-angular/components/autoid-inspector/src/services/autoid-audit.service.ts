import { Injectable } from '@angular/core';
import type { AutoidAuditResult, AutoidScannedElement } from '../models/autoid-element.model';

@Injectable({ providedIn: 'root' })
export class SdAutoidAuditService {
  audit(rows: readonly AutoidScannedElement[]): AutoidAuditResult {
    const duplicates = new Map<string, number>();
    const missing: AutoidAuditResult['missing'] = [];
    for (const { element, node } of rows) {
      if (element.duplicate) duplicates.set(element.autoid, (duplicates.get(element.autoid) ?? 0) + 1);
      if (element.missingAutoid) {
        missing.push({
          tag: element.tag,
          selector: this.buildSelectorPath(node),
          outerHtmlPreview: this.shortHtml(node),
          nameHint: element.name,
        });
      }
    }
    return {
      total: rows.length,
      duplicates: Object.fromEntries(duplicates),
      duplicateCount: duplicates.size,
      missing,
      missingCount: missing.length,
    };
  }

  private buildSelectorPath(node: HTMLElement): string {
    const parts: string[] = [];
    for (let current: HTMLElement | null = node; current && parts.length < 4; current = current.parentElement) {
      const tag = current.tagName.toLowerCase();
      if (current.id) {
        parts.unshift(`${tag}#${current.id}`);
        break;
      }
      const classes = [...current.classList].slice(0, 2);
      parts.unshift([tag, ...classes].join('.'));
    }
    return parts.join(' > ');
  }

  private shortHtml(node: HTMLElement): string {
    const html = node.outerHTML.replace(/\s+/gu, ' ');
    return html.length > 160 ? `${html.slice(0, 157)}...` : html;
  }
}
