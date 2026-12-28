import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Operator } from '@sdcorejs/utils/models';
import { SdOperatorGroup } from './operator-group.component';

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  imports: [SdOperatorGroup],
  template: `
    <div style="display: flex; flex-direction: column; gap: 16px; width: 350px">
      <sd-operator-group
        [(model)]="operator"
        [operators]="operators()"
        [label]="label()"
        [disabled]="disabled()"
        [readonly]="readonly()"
        [autoId]="autoId()"></sd-operator-group>
      <div class="next" style="height: 10px"></div>
    </div>
  `,
})
class Host {
  readonly operator = signal<Operator | undefined>(undefined);
  readonly operators = signal<readonly Operator[]>(['CONTAIN', 'EQUAL', 'START_WITH']);
  readonly label = signal<string | null>(null);
  readonly disabled = signal(false);
  readonly readonly = signal(false);
  readonly autoId = signal<string | undefined>('op');
}

describe('SdOperatorGroup', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;

  const element = (): HTMLElement => fixture.nativeElement.querySelector('sd-operator-group');
  const group = () => element().querySelector<HTMLElement>('[role="radiogroup"]');
  const radios = () => Array.from(element().querySelectorAll<HTMLInputElement>('input[type="radio"]'));
  const chips = () => Array.from(element().querySelectorAll<HTMLElement>('.sd-operator-group__chip'));
  const text = (chip: HTMLElement) => chip.querySelector('.sd-operator-group__text')!.textContent!.trim();

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [Host] });
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
  });

  describe('several operators', () => {
    it('shows every operator with its icon and name, in the order given', () => {
      expect(radios().map(radio => radio.value)).toEqual(['CONTAIN', 'EQUAL', 'START_WITH']);
      for (const chip of chips()) {
        expect(chip.querySelector('svg[aria-hidden="true"]')).withContext(chip.textContent!).not.toBeNull();
        expect(text(chip)).toBeTruthy();
        expect(text(chip)).not.toContain('core.operator');
      }
    });

    it('is one radio group with a single choice that follows the model', () => {
      expect(new Set(radios().map(radio => radio.name)).size).toBe(1);
      expect(radios().some(radio => radio.checked)).toBeFalse();

      host.operator.set('EQUAL');
      fixture.detectChanges();

      expect(radios().map(radio => radio.checked)).toEqual([false, true, false]);
      expect(element().querySelectorAll('.sd-operator-group__chip--selected').length).toBe(1);
    });

    it('writes the operator picked', () => {
      host.operator.set('CONTAIN');
      fixture.detectChanges();

      chips()[2].click();
      fixture.detectChanges();

      expect(host.operator()).toBe('START_WITH');
      expect(radios()[2].checked).toBeTrue();
      expect(chips()[2].classList).toContain('sd-operator-group__chip--selected');
      expect(chips()[0].classList).not.toContain('sd-operator-group__chip--selected');
    });

    it('takes its name from the label, or a hidden one without a label', () => {
      expect(group()!.getAttribute('aria-label')).toBeTruthy();
      expect(group()!.hasAttribute('aria-labelledby')).toBeFalse();
      expect(element().querySelector('.sd-operator-group__label')).toBeNull();

      host.label.set('Điều kiện');
      fixture.detectChanges();

      expect(group()!.hasAttribute('aria-label')).toBeFalse();
      expect(document.getElementById(group()!.getAttribute('aria-labelledby')!)?.textContent?.trim()).toBe('Điều kiện');
    });

    it('keeps the width of the chips when the choice changes', () => {
      const widths = () => chips().map(chip => Math.round(chip.getBoundingClientRect().width));
      const before = widths();
      host.operator.set('START_WITH');
      fixture.detectChanges();
      expect(widths()).toEqual(before);
    });

    it('locks every choice with disabled', () => {
      host.disabled.set(true);
      fixture.detectChanges();
      expect(radios().every(radio => radio.disabled)).toBeTrue();

      chips()[1].click();
      expect(host.operator()).toBeUndefined();
    });

    it('puts autoId on the group and one per choice', () => {
      expect(group()!.getAttribute('data-autoid')).toBe('op');
      expect(radios().map(radio => radio.getAttribute('data-autoid'))).toEqual(['op-CONTAIN', 'op-EQUAL', 'op-START_WITH']);

      host.autoId.set(undefined);
      fixture.detectChanges();
      expect(element().querySelector('[data-autoid]')).toBeNull();
    });
  });

  describe('one operator', () => {
    const single = () => element().querySelector<HTMLElement>('.sd-operator-group__chip--single');

    it('shows it as a tinted chip with its icon and nothing to press', () => {
      element().style.setProperty('--sd-primary-light', 'rgb(219, 232, 245)');
      host.operators.set(['CONTAIN']);
      fixture.detectChanges();

      expect(group()).toBeNull();
      expect(single()!.querySelector('svg')).not.toBeNull();
      expect(text(single()!)).toBeTruthy();
      expect(element().querySelector('input, button, [tabindex]')).toBeNull();
      expect(single()!.getAttribute('data-autoid')).toBe('op');
      expect(getComputedStyle(single()!).backgroundColor).toBe('rgb(219, 232, 245)');
    });

    it('shows the model when the list is empty', () => {
      host.operators.set([]);
      host.operator.set('IN');
      fixture.detectChanges();
      expect(single()).not.toBeNull();
    });

    it('shows only the model with readonly', () => {
      host.readonly.set(true);
      host.operator.set('EQUAL');
      fixture.detectChanges();
      expect(group()).toBeNull();
      expect(chips().length).toBe(1);
    });

    it('counts the operators it knows, not the ones it was given', () => {
      host.operators.set(['EQUAL', 'NOT_A_REAL_OP' as Operator]);
      fixture.detectChanges();
      expect(group()).toBeNull();
      expect(single()).not.toBeNull();
    });
  });

  describe('no operator', () => {
    it('renders nothing and leaves no gap in the layout around it', () => {
      host.operators.set([]);
      host.label.set('Điều kiện');
      fixture.detectChanges();

      expect(element().textContent!.trim()).toBe('');
      expect(getComputedStyle(element()).display).toBe('none');
      const next = fixture.nativeElement.querySelector('.next') as HTMLElement;
      expect(next.offsetTop - next.parentElement!.offsetTop).toBe(0);
    });

    it('stays empty with readonly and no model', () => {
      host.readonly.set(true);
      fixture.detectChanges();
      expect(getComputedStyle(element()).display).toBe('none');
    });
  });
});
