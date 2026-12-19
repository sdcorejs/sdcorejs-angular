import { TestBed } from '@angular/core/testing';
import { MatBottomSheet } from '@angular/material/bottom-sheet';
import { MatDialog, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { Subject } from 'rxjs';
import { DialogConfirmComponent, type DialogData } from './components/dialog-confirm/dialog-confirm.component';
import { SdConfirmService } from './confirm.service';

const ACTIONS = [
  { value: 'stay', title: 'Ở lại' },
  { value: 'discard', title: 'Bỏ thay đổi', color: 'warning' },
  { value: 'save', title: 'Lưu và rời', color: 'primary' },
] as const;

describe('SdConfirmService.withActions()', () => {
  let afterClosed$: Subject<unknown>;
  let open: jasmine.Spy;
  let service: SdConfirmService;

  beforeEach(() => {
    afterClosed$ = new Subject();
    const dialog = jasmine.createSpyObj<MatDialog>('MatDialog', ['open']);
    dialog.open.and.returnValue({ afterClosed: () => afterClosed$.asObservable() } as MatDialogRef<unknown>);
    open = dialog.open;
    TestBed.configureTestingModule({ providers: [{ provide: MatDialog, useValue: dialog }] });
    service = TestBed.inject(SdConfirmService);
  });

  it('resolves the value of the clicked action', async () => {
    const result = service.withActions('Bạn có thay đổi chưa lưu.', { title: 'Rời đi?', view: 'dialog', actions: ACTIONS });
    afterClosed$.next({ action: 'ACCEPT', value: 'save' });
    await expectAsync(result).toBeResolvedTo('save');
  });

  it('rejects without opening a dialog when there is no action to close it with', async () => {
    await expectAsync(service.withActions('x', { view: 'dialog', actions: [] })).toBeRejectedWithError(/at least one action/);
    expect(open).not.toHaveBeenCalled();
  });

  it("rejects 'CANCEL' when the dialog is dismissed without a choice", async () => {
    const result = service.withActions('x', { view: 'dialog', actions: ACTIONS });
    afterClosed$.next(undefined);
    await expectAsync(result).toBeRejectedWith('CANCEL');
  });

  it('passes the actions, focuses the first one and takes the icon tone of the destructive action', () => {
    void service.withActions('x', { view: 'dialog', actions: ACTIONS }).catch(() => undefined);
    const [component, config] = open.calls.mostRecent().args;
    expect(component).toBe(DialogConfirmComponent);
    expect(config.autoFocus).toBe('[data-confirm-action-index="0"] button');
    const data = config.data as DialogData;
    expect(data.actions?.map(action => action.value)).toEqual(['stay', 'discard', 'save']);
    expect(data.yesButtonColor).toBe('warning');
    expect(data.title).toBeTruthy();
  });

  it('opens a bottom sheet when asked', () => {
    const sheet = TestBed.inject(MatBottomSheet);
    const sheetOpen = spyOn(sheet, 'open').and.returnValue({ afterDismissed: () => new Subject().asObservable() } as never);
    void service.withActions('x', { view: 'bottom-sheet', actions: ACTIONS }).catch(() => undefined);
    expect(sheetOpen).toHaveBeenCalled();
  });
});

describe('DialogConfirmComponent with actions', () => {
  function setup(data: DialogData) {
    const ref = jasmine.createSpyObj<MatDialogRef<DialogConfirmComponent>>('MatDialogRef', ['close']);
    TestBed.configureTestingModule({
      imports: [NoopAnimationsModule, DialogConfirmComponent],
      providers: [
        { provide: MatDialogRef, useValue: ref },
        { provide: MAT_DIALOG_DATA, useValue: data },
      ],
    });
    const fixture = TestBed.createComponent(DialogConfirmComponent);
    fixture.detectChanges();
    const buttons = (): HTMLElement[] => Array.from(fixture.nativeElement.querySelectorAll('[data-confirm-action-index]'));
    return { fixture, ref, buttons };
  }

  it('renders one button per action in order, the last one filled, instead of yes/no', () => {
    const { fixture, buttons } = setup({ title: 'T', message: 'M', actions: [...ACTIONS] });
    expect(buttons().map(button => button.textContent?.trim())).toEqual(['Ở lại', 'Bỏ thay đổi', 'Lưu và rời']);
    expect(buttons().map(button => button.getAttribute('data-confirm-action'))).toEqual(['stay', 'discard', 'save']);
    expect(fixture.nativeElement.querySelector('[data-confirm-accept]')).toBeNull();
    expect(fixture.nativeElement.querySelector('[data-confirm-cancel]')).toBeNull();
    expect(buttons().at(-1)!.querySelector('button')!.className).toContain('fill');
  });

  it('closes with the value of the clicked action', () => {
    const { ref, buttons } = setup({ title: 'T', actions: [...ACTIONS] });
    buttons()[1].querySelector('button')!.click();
    expect(ref.close).toHaveBeenCalledOnceWith({ action: 'ACCEPT', value: 'discard' });
  });
});
