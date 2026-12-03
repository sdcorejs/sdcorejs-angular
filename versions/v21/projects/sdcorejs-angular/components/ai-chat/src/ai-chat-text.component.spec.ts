import { TestBed } from '@angular/core/testing';
import { SdAiChatText, safeAiLink } from './ai-chat-text.component';

describe('SdAiChatText', () => {
  it('treats raw HTML as text and blocks non-web link schemes', () => {
    const fixture = TestBed.createComponent(SdAiChatText);
    fixture.componentRef.setInput(
      'markdown',
      '<img src=x onerror=alert(1)> **Mục** [Nội bộ](/help) [Liên kết lỗi](javascript:alert%281%29)'
    );
    fixture.componentRef.setInput('copyLabel', 'Sao chép');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('img')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('<img src=x onerror=alert(1)>');
    expect(fixture.nativeElement.querySelector('strong').textContent).toBe('Mục');
    expect(fixture.nativeElement.querySelectorAll('a').length).toBe(1);
    expect(fixture.nativeElement.querySelector('a').getAttribute('href')).toBe('/help');
  });

  it('only resolves intentional web, same-site or anchor destinations', () => {
    expect(safeAiLink('https://example.com/document#section')).toBe('https://example.com/document#section');
    expect(safeAiLink('#section')).toBe('#section');
    for (const value of [
      '//example.com/path',
      '/\\example.com',
      'data:text/html,text',
      'java\tscript:1',
      'https://example.com/space here',
    ]) {
      expect(safeAiLink(value)).withContext(value).toBeNull();
    }
  });
});
