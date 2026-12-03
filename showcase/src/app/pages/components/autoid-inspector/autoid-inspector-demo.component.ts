import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { SdAutoidInspector } from '@sdcorejs/angular/components/autoid-inspector';

@Component({
  standalone: true,
  selector: 'app-autoid-inspector-demo',
  imports: [SdAutoidInspector],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section #root>
      <label>
        <input #toggle type="checkbox" data-autoid="disable-inspector" [checked]="disabled()" (change)="disabled.set(toggle.checked)" />
        Tắt AutoID Inspector
      </label>
    </section>
    <sd-autoid-inspector [disabled]="disabled()" [config]="{ root }" />
  `,
})
export class AutoidInspectorDemoComponent {
  protected readonly disabled = signal(false);
}
