import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { InputScanDemoComponent } from './input-scan-demo.component';

describe('InputScanDemoComponent', () => {
  async function render(width: number) {
    await TestBed.configureTestingModule({
      imports: [InputScanDemoComponent],
      providers: [provideRouter([]), provideNoopAnimations()],
    }).compileComponents();
    const fixture = TestBed.createComponent(InputScanDemoComponent);
    const host = fixture.nativeElement as HTMLElement;
    host.style.display = 'block';
    host.style.width = `${width}px`;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return host;
  }

  it('shows the five examples, with the camera only where the demo decoder is provided', async () => {
    const host = await render(760);
    expect(host.querySelectorAll('demo-section').length).toBe(5);
    expect(Array.from(host.querySelectorAll('.demo-actions sd-button button'), button => button.textContent?.trim())).toEqual([
      'Disable scanner',
      'Check form',
      'Reset',
    ]);
    expect(host.querySelector('[data-autoid="forms-input-scan-camera-camera"]')).not.toBeNull();
    expect(host.querySelector('[data-autoid="forms-input-scan-station-camera"]')).toBeNull();
    expect(host.querySelector('[data-autoid="forms-input-scan-toolbar-camera"]')).toBeNull();
  });

  it('keeps every field inside a 390px phone preview', async () => {
    // Available preview width inside a 390px viewport (see the segmented demo spec).
    const host = await render(349);
    const bounds = host.getBoundingClientRect();
    for (const field of Array.from(host.querySelectorAll<HTMLElement>('sd-input-scan'))) {
      const rect = field.getBoundingClientRect();
      expect(rect.right)
        .withContext(field.querySelector('input')?.dataset['autoid'] ?? 'field')
        .toBeLessThanOrEqual(bounds.right + 0.5);
    }
  });
});
