import { ChangeDetectionStrategy as SdAngular22ChangeDetectionStrategy } from '@angular/core';
import { Component, Injector, ViewContainerRef, signal } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, flush } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { By } from '@angular/platform-browser';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MatBottomSheet, MatBottomSheetRef } from '@angular/material/bottom-sheet';
import { Subject } from 'rxjs';
import { I18nService } from '@sdcorejs/angular/i18n';
import { SdModal } from './modal.component';

// ---------------------------------------------------------------------------
// Host helpers
// ---------------------------------------------------------------------------

/** Force dialog mode via view="dialog" to bypass isMobile detection in tests. */
@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  standalone: true,
  imports: [SdModal],
  template: `
    <sd-modal
      view="dialog"
      [title]="title"
      [width]="width"
      [hideClose]="hideClose"
      [modalClass]="modalClass"
      [disableBackdropClose]="disableBackdropClose"
      [closeOnNavigation]="closeOnNavigation"
      [beforeClose]="beforeClose"
      (sdCloseError)="onCloseError($event)"
      (sdClosed)="onClosed()">
      <span id="body-content">modal body</span>
      <span sdFooterRight id="footer-content">footer</span>
    </sd-modal>
  `,
})
class HostComponent {
  title = 'Test Modal';
  width = 'md';
  hideClose = false;
  modalClass: string | string[] | Record<string, boolean> = '';
  disableBackdropClose = true;
  closeOnNavigation = true;
  beforeClose: (() => boolean | Promise<boolean>) | undefined;
  closedCount = 0;
  closeErrors: unknown[] = [];
  onCloseError(error: unknown): void {
    this.closeErrors.push(error);
  }
  onClosed(): void {
    this.closedCount++;
  }
}

// ---------------------------------------------------------------------------
// Fake dialog / bottom-sheet refs
// ---------------------------------------------------------------------------

function makeFakeDialogRef(): {
  ref: MatDialogRef<any>;
  afterClosed$: Subject<void>;
  backdropClick$: Subject<MouseEvent>;
  keydownEvents$: Subject<KeyboardEvent>;
} {
  const afterClosed$ = new Subject<void>();
  const backdropClick$ = new Subject<MouseEvent>();
  const keydownEvents$ = new Subject<KeyboardEvent>();
  const ref = {
    afterClosed: () => afterClosed$.asObservable(),
    backdropClick: () => backdropClick$.asObservable(),
    keydownEvents: () => keydownEvents$.asObservable(),
    close: jasmine.createSpy('dialogRef.close'),
  } as unknown as MatDialogRef<any>;
  return { ref, afterClosed$, backdropClick$, keydownEvents$ };
}

function makeFakeBottomSheetRef(): { ref: MatBottomSheetRef<any>; afterDismissed$: Subject<void> } {
  const afterDismissed$ = new Subject<void>();
  const ref = {
    afterDismissed: () => afterDismissed$.asObservable(),
    dismiss: jasmine.createSpy('bottomSheetRef.dismiss'),
  } as unknown as MatBottomSheetRef<any>;
  return { ref, afterDismissed$ };
}

// ---------------------------------------------------------------------------
// Helper: get SdModal debugElement and component instance
// ---------------------------------------------------------------------------

function getModalDe(fixture: ComponentFixture<HostComponent>) {
  return fixture.debugElement.query(By.directive(SdModal));
}

function getModal(fixture: ComponentFixture<HostComponent>): SdModal {
  return getModalDe(fixture).componentInstance as SdModal;
}

/**
 * Get MatDialog from the component's own injector (not TestBed root).
 * SdModal imports MatDialogModule standalone — its injector may provide a
 * scoped MatDialog instance rather than the root one.
 */
function getDialogFromComponent(fixture: ComponentFixture<HostComponent>): MatDialog {
  const injector: Injector = getModalDe(fixture).injector;
  return injector.get(MatDialog);
}

function getBottomSheetFromComponent(fixture: ComponentFixture<HostComponent>): MatBottomSheet {
  const injector: Injector = getModalDe(fixture).injector;
  return injector.get(MatBottomSheet);
}

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------

describe('SdModal', () => {
  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let component: SdModal;
  let dialogOpenSpy: jasmine.Spy;
  let bottomSheetOpenSpy: jasmine.Spy;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HostComponent, NoopAnimationsModule],
    }).compileComponents();

    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
    component = getModal(fixture);

    // Get service from the component's own injector to ensure same instance
    const dialog = getDialogFromComponent(fixture);
    const bottomSheet = getBottomSheetFromComponent(fixture);

    const { ref: defaultDialogRef } = makeFakeDialogRef();
    dialogOpenSpy = spyOn(dialog, 'open').and.returnValue(defaultDialogRef);

    const { ref: defaultBsRef } = makeFakeBottomSheetRef();
    bottomSheetOpenSpy = spyOn(bottomSheet, 'open').and.returnValue(defaultBsRef);
  });

  // -------------------------------------------------------------------------
  // Creation & rendering
  // -------------------------------------------------------------------------

  describe('creation & rendering', () => {
    it('creates the component', () => {
      expect(component).toBeTruthy();
    });

    it('starts with isOpened = false', () => {
      expect(component.isOpened()).toBeFalse();
    });

    it('starts with alreadyOpened = false', () => {
      expect(component.alreadyOpened()).toBeFalse();
    });
  });

  // -------------------------------------------------------------------------
  // Inputs
  // -------------------------------------------------------------------------

  describe('input: title', () => {
    it('reads title input from host', () => {
      expect(component.title()).toBe('Test Modal');
    });

    it('coerces null title to empty string', () => {
      host.title = null as any;
      fixture.detectChanges();
      expect(component.title()).toBe('');
    });

    it('coerces undefined title to empty string', () => {
      host.title = undefined as any;
      fixture.detectChanges();
      expect(component.title()).toBe('');
    });
  });

  describe('input: width', () => {
    it('reads width default value "md"', () => {
      expect(component.width()).toBe('md');
    });

    it('accepts custom CSS width string', () => {
      host.width = '600px';
      fixture.detectChanges();
      expect(component.width()).toBe('600px');
    });

    it('accepts token "lg"', () => {
      host.width = 'lg';
      fixture.detectChanges();
      expect(component.width()).toBe('lg');
    });
  });

  describe('input: hideClose', () => {
    it('defaults hideClose to false', () => {
      expect(component.hideClose()).toBeFalse();
    });

    it('reflects hideClose = true', () => {
      host.hideClose = true;
      fixture.detectChanges();
      expect(component.hideClose()).toBeTrue();
    });
  });

  describe('input: disableBackdropClose', () => {
    it('defaults disableBackdropClose to true', () => {
      expect(component.disableBackdropClose()).toBeTrue();
    });

    it('reflects disableBackdropClose = false', () => {
      host.disableBackdropClose = false;
      fixture.detectChanges();
      expect(component.disableBackdropClose()).toBeFalse();
    });
  });

  describe('input: lazyLoadContent', () => {
    it('defaults lazyLoadContent to true', () => {
      expect(component.lazyLoadContent()).toBeTrue();
    });
  });

  // -------------------------------------------------------------------------
  // open() — lifecycle (view="dialog" enforced in host to bypass isMobile)
  // -------------------------------------------------------------------------

  describe('open() — lifecycle', () => {
    it('caps a custom dialog width to the viewport while preserving its requested width', () => {
      host.width = '600px';
      fixture.detectChanges();
      component.open();
      const opts = dialogOpenSpy.calls.mostRecent().args[1];
      expect(opts.width).toBe('600px');
      expect(opts.maxWidth).toBe('calc(100vw - 32px)');
    });
    it('sets isOpened to true', () => {
      component.open();
      expect(component.isOpened()).toBeTrue();
    });

    it('sets alreadyOpened to true after first open()', () => {
      component.open();
      expect(component.alreadyOpened()).toBeTrue();
    });

    it('is a no-op when already opened (second call skipped)', () => {
      component.open();
      component.open();
      expect(dialogOpenSpy).toHaveBeenCalledTimes(1);
    });

    it('calls MatDialog.open() when view="dialog"', () => {
      component.open();
      expect(dialogOpenSpy).toHaveBeenCalledTimes(1);
      expect(bottomSheetOpenSpy).not.toHaveBeenCalled();
    });

    it('passes disableClose=true when disableBackdropClose is true', () => {
      component.open();
      const opts = dialogOpenSpy.calls.mostRecent().args[1] as any;
      expect(opts.disableClose).toBeTrue();
    });

    it('closes on a backdrop click when disableBackdropClose is false (the modal handles it, not Material)', () => {
      const fake = makeFakeDialogRef();
      dialogOpenSpy.and.returnValue(fake.ref);
      host.disableBackdropClose = false;
      fixture.detectChanges();
      component.open();
      const opts = dialogOpenSpy.calls.mostRecent().args[1] as any;
      expect(opts.disableClose).toBeTrue();
      fake.backdropClick$.next(new MouseEvent('click'));
      expect(fake.ref.close).toHaveBeenCalledTimes(1);
    });

    it('closes on navigation by default', () => {
      component.open();
      expect((dialogOpenSpy.calls.mostRecent().args[1] as any).closeOnNavigation).toBeTrue();
    });

    it('passes closeOnNavigation=false through, so the content can handle Back', () => {
      host.closeOnNavigation = false;
      fixture.detectChanges();
      component.open();
      expect((dialogOpenSpy.calls.mostRecent().args[1] as any).closeOnNavigation).toBeFalse();
    });

    it('adds the default dialog panel class and preserves custom classes', () => {
      host.modalClass = 'custom-a custom-b';
      fixture.detectChanges();

      component.open();
      const opts = dialogOpenSpy.calls.mostRecent().args[1] as any;

      expect(opts.panelClass).toEqual(['sd-modal-panel', 'custom-a', 'custom-b']);
    });
  });

  // -------------------------------------------------------------------------
  // close() — lifecycle
  // -------------------------------------------------------------------------

  describe('close() — lifecycle', () => {
    it('calls dialogRef.close() on close()', () => {
      const { ref } = makeFakeDialogRef();
      dialogOpenSpy.and.returnValue(ref);

      component.open();
      component.close();

      expect(ref.close as jasmine.Spy).toHaveBeenCalled();
    });

    it('sets isOpened to false when afterClosed$ emits', () => {
      const { ref, afterClosed$ } = makeFakeDialogRef();
      dialogOpenSpy.and.returnValue(ref);

      component.open();
      expect(component.isOpened()).toBeTrue();

      afterClosed$.next();
      expect(component.isOpened()).toBeFalse();
    });

    it('keeps the dialog open when beforeClose returns false', async () => {
      const { ref } = makeFakeDialogRef();
      dialogOpenSpy.and.returnValue(ref);
      host.beforeClose = () => false;
      fixture.detectChanges();

      component.open();
      const closed = await component.requestClose();

      expect(closed).toBeFalse();
      expect(ref.close as jasmine.Spy).not.toHaveBeenCalled();
    });

    it('closes the dialog when async beforeClose resolves true', async () => {
      const { ref } = makeFakeDialogRef();
      dialogOpenSpy.and.returnValue(ref);
      host.beforeClose = () => Promise.resolve(true);
      fixture.detectChanges();

      component.open();
      const closed = await component.requestClose();

      expect(closed).toBeTrue();
      expect(ref.close as jasmine.Spy).toHaveBeenCalledTimes(1);
    });

    it('fails closed and emits sdCloseError when beforeClose rejects', async () => {
      const error = new Error('confirmation failed');
      host.beforeClose = () => Promise.reject(error);
      fixture.detectChanges();

      component.open();
      const closed = await component.requestClose();

      expect(closed).toBeFalse();
      expect(host.closeErrors).toEqual([error]);
    });

    it('coalesces concurrent guarded close requests', async () => {
      let resolveGuard!: (value: boolean) => void;
      host.beforeClose = () => new Promise<boolean>(resolve => (resolveGuard = resolve));
      fixture.detectChanges();
      component.open();

      const first = component.requestClose();
      const second = component.requestClose();

      expect(second).toBe(first);
      await Promise.resolve();
      resolveGuard(false);
      await first;
    });

    it('keeps Material automatic close disabled while beforeClose owns the decision', () => {
      host.disableBackdropClose = false;
      host.beforeClose = () => true;
      fixture.detectChanges();

      component.open();

      const opts = dialogOpenSpy.calls.mostRecent().args[1] as any;
      expect(opts.disableClose).toBeTrue();
    });

    it('routes backdrop clicks through beforeClose when automatic close is enabled', async () => {
      const { ref, backdropClick$ } = makeFakeDialogRef();
      dialogOpenSpy.and.returnValue(ref);
      host.disableBackdropClose = false;
      host.beforeClose = () => false;
      fixture.detectChanges();
      component.open();

      backdropClick$.next(new MouseEvent('click'));
      await fixture.whenStable();

      expect(ref.close as jasmine.Spy).not.toHaveBeenCalled();
    });

    it('routes Escape through beforeClose when automatic close is enabled', async () => {
      const { ref, keydownEvents$ } = makeFakeDialogRef();
      dialogOpenSpy.and.returnValue(ref);
      host.disableBackdropClose = false;
      host.beforeClose = () => true;
      fixture.detectChanges();
      component.open();

      keydownEvents$.next(new KeyboardEvent('keydown', { key: 'Escape' }));
      await fixture.whenStable();

      expect(ref.close as jasmine.Spy).toHaveBeenCalledTimes(1);
    });
  });

  // -------------------------------------------------------------------------
  // Output: sdClosed
  // -------------------------------------------------------------------------

  describe('output: sdClosed', () => {
    it('emits sdClosed after afterClosed$ fires', () => {
      const { ref, afterClosed$ } = makeFakeDialogRef();
      dialogOpenSpy.and.returnValue(ref);

      let emitCount = 0;
      component.sdClosed.subscribe(() => emitCount++);

      component.open();
      afterClosed$.next();

      expect(emitCount).toBe(1);
    });

    it('does NOT emit sdClosed before dialog is closed', () => {
      const { ref } = makeFakeDialogRef();
      dialogOpenSpy.and.returnValue(ref);

      let emitCount = 0;
      component.sdClosed.subscribe(() => emitCount++);

      component.open();
      expect(emitCount).toBe(0);
    });
  });

  // -------------------------------------------------------------------------
  // view="bottom-sheet"
  // -------------------------------------------------------------------------

  // -------------------------------------------------------------------------
  // Destroy cleanup — overlay không được sống sót sau host
  // -------------------------------------------------------------------------

  describe('destroy cleanup', () => {
    it('closes the open dialog when the host view is destroyed', () => {
      const { ref } = makeFakeDialogRef();
      dialogOpenSpy.and.returnValue(ref);

      component.open();
      fixture.destroy();

      expect(ref.close as jasmine.Spy).toHaveBeenCalled();
    });

    it('dismisses the open bottom sheet when the host view is destroyed', () => {
      const { ref } = makeFakeBottomSheetRef();
      bottomSheetOpenSpy.and.returnValue(ref);
      // Ép nhánh bottom-sheet bằng cách gọi thẳng service qua input view
      const bsFixture = TestBed.createComponent(SdModal);
      bsFixture.componentRef.setInput('view', 'bottom-sheet');
      bsFixture.detectChanges();
      const bsComponent = bsFixture.componentInstance;
      const bsInjector: Injector = bsFixture.debugElement.injector;
      spyOn(bsInjector.get(MatBottomSheet), 'open').and.returnValue(ref);

      bsComponent.open();
      bsFixture.destroy();

      expect(ref.dismiss as jasmine.Spy).toHaveBeenCalled();
    });

    it('passes closeOnNavigation to the bottom sheet as well', () => {
      let open: jasmine.Spy | undefined;
      const openSheet = (closeOnNavigation?: boolean): boolean => {
        const bsFixture = TestBed.createComponent(SdModal);
        bsFixture.componentRef.setInput('view', 'bottom-sheet');
        if (closeOnNavigation !== undefined) bsFixture.componentRef.setInput('closeOnNavigation', closeOnNavigation);
        bsFixture.detectChanges();
        // why: both fixtures share the standalone injector of SdModal, so one spy serves both.
        open ??= spyOn(bsFixture.debugElement.injector.get(MatBottomSheet), 'open').and.returnValue(makeFakeBottomSheetRef().ref);
        bsFixture.componentInstance.open();
        const passed = (open.calls.mostRecent().args[1] as any).closeOnNavigation;
        bsFixture.destroy();
        return passed;
      };

      expect(openSheet()).toBeTrue();
      expect(openSheet(false)).toBeFalse();
    });

    it('does not throw when destroyed without ever opening', () => {
      expect(() => fixture.destroy()).not.toThrow();
    });

    it('ignores beforeClose on destroy — teardown cannot be vetoed', () => {
      const { ref } = makeFakeDialogRef();
      dialogOpenSpy.and.returnValue(ref);
      host.beforeClose = () => false;
      fixture.detectChanges();

      component.open();
      fixture.destroy();

      expect(ref.close as jasmine.Spy).toHaveBeenCalled();
    });

    // why: afterClosed()/afterDismissed() bắn BẤT ĐỒNG BỘ và subscription của chúng dùng
    // takeUntilDestroyed(#destroyRef) — tới lúc chúng bắn thì đã bị gỡ. Nếu destroy không tự emit
    // thì consumer nghe (sdClosed) để dọn state (mở lại tab, unlock form, huỷ request…) sẽ không
    // bao giờ được gọi khi modal bị destroy lúc đang mở, và isOpened() kẹt ở true.
    it('emits sdClosed synchronously when an OPEN modal is destroyed', () => {
      const { ref } = makeFakeDialogRef();
      dialogOpenSpy.and.returnValue(ref);

      component.open();
      expect(host.closedCount).toBe(0);

      fixture.destroy();

      expect(host.closedCount).toBe(1);
    });

    it('flips isOpened back to false on the destroy path', () => {
      const { ref } = makeFakeDialogRef();
      dialogOpenSpy.and.returnValue(ref);

      component.open();
      expect(component.isOpened()).toBeTrue();

      fixture.destroy();

      expect(component.isOpened()).toBeFalse();
    });

    it('emits sdClosed exactly once even if afterClosed$ still fires after destroy', () => {
      const { ref, afterClosed$ } = makeFakeDialogRef();
      dialogOpenSpy.and.returnValue(ref);

      component.open();
      fixture.destroy();
      afterClosed$.next();

      expect(host.closedCount).toBe(1);
    });

    it('does NOT emit sdClosed when a never-opened modal is destroyed', () => {
      fixture.destroy();

      expect(host.closedCount).toBe(0);
    });

    it('emits sdClosed when an open bottom sheet host is destroyed', () => {
      const { ref } = makeFakeBottomSheetRef();
      const bsFixture = TestBed.createComponent(SdModal);
      bsFixture.componentRef.setInput('view', 'bottom-sheet');
      bsFixture.detectChanges();
      const bsComponent = bsFixture.componentInstance;
      const bsInjector: Injector = bsFixture.debugElement.injector;
      spyOn(bsInjector.get(MatBottomSheet), 'open').and.returnValue(ref);

      let closedCount = 0;
      bsComponent.sdClosed.subscribe(() => closedCount++);

      bsComponent.open();
      bsFixture.destroy();

      expect(closedCount).toBe(1);
    });
  });

  describe('view="bottom-sheet"', () => {
    @Component({
      changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
      standalone: true,
      imports: [SdModal],
      template: `<sd-modal view="bottom-sheet" title="BS Modal"></sd-modal>`,
    })
    class BsHostComponent {}

    let bsFixture: ComponentFixture<BsHostComponent>;
    let bsComponent: SdModal;
    let bsBottomSheetSpy: jasmine.Spy;

    beforeEach(() => {
      bsFixture = TestBed.createComponent(BsHostComponent);
      bsFixture.detectChanges();
      bsComponent = bsFixture.debugElement.query(By.directive(SdModal)).componentInstance as SdModal;

      // Get services from the bs component's own injector
      const bsInjector: Injector = bsFixture.debugElement.query(By.directive(SdModal)).injector;
      const bsDialog = bsInjector.get(MatDialog);
      const bsBottomSheet = bsInjector.get(MatBottomSheet);

      const { ref: bsDefaultDialogRef } = makeFakeDialogRef();
      spyOn(bsDialog, 'open').and.returnValue(bsDefaultDialogRef);

      const { ref: bsDefaultBsRef } = makeFakeBottomSheetRef();
      bsBottomSheetSpy = spyOn(bsBottomSheet, 'open').and.returnValue(bsDefaultBsRef);
    });

    it('calls MatBottomSheet.open() when view="bottom-sheet"', () => {
      bsComponent.open();
      expect(bsBottomSheetSpy).toHaveBeenCalledTimes(1);
      const opts = bsBottomSheetSpy.calls.mostRecent().args[1] as any;
      expect(opts.panelClass).toEqual(['sd-modal-bottom-sheet-panel']);
      expect(opts.ariaLabel).toBe('BS Modal');
    });

    it('sets isOpened to true after bottom-sheet open()', () => {
      bsComponent.open();
      expect(bsComponent.isOpened()).toBeTrue();
    });

    it('emits sdClosed after afterDismissed$ fires', () => {
      const { ref, afterDismissed$ } = makeFakeBottomSheetRef();
      bsBottomSheetSpy.and.returnValue(ref);

      let emitCount = 0;
      bsComponent.sdClosed.subscribe(() => emitCount++);

      bsComponent.open();
      afterDismissed$.next();
      expect(emitCount).toBe(1);
    });
  });

  // -------------------------------------------------------------------------
  // autoId — namespaced prefix + derived child IDs
  // (merged in from local branch's autoId refactor work)
  // -------------------------------------------------------------------------

  describe('autoId', () => {
    @Component({
      changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
      standalone: true,
      imports: [SdModal],
      template: `<sd-modal [autoId]="autoId" [title]="'Test'"></sd-modal>`,
    })
    class AutoIdHost {
      autoId: string | null | undefined = undefined;
    }

    let aFixture: ComponentFixture<AutoIdHost>;
    let aModal: SdModal;

    beforeEach(() => {
      aFixture = TestBed.createComponent(AutoIdHost);
      aFixture.detectChanges();
      aModal = aFixture.debugElement.query(By.directive(SdModal)).componentInstance as SdModal;
    });

    it('autoId() returns undefined when not provided', () => {
      expect(aModal.autoId()).toBeUndefined();
      expect(aModal.closeButtonAutoId()).toBeUndefined();
    });

    it('prefixes autoId with "components-modal-"', () => {
      aFixture.componentInstance.autoId = 'dialog1';
      aFixture.detectChanges();
      expect(aModal.autoId()).toBe('components-modal-dialog1');
    });

    it('derives closeButtonAutoId with "-close" suffix', () => {
      aFixture.componentInstance.autoId = 'dialog1';
      aFixture.detectChanges();
      expect(aModal.closeButtonAutoId()).toBe('components-modal-dialog1-close');
    });
  });

  // -------------------------------------------------------------------------
  // E2E attributes — .sd-modal-root wrapper with data-autoId + data-opened
  // -------------------------------------------------------------------------
  //
  // NOTE: The fake MatDialog.open() spy does NOT render the <ng-template> into
  // the real CDK overlay, so document.querySelector('.sd-modal-root') returns
  // null in unit tests. Instead we exercise the template via a host that sets
  // [lazyLoadContent]="false" so the @if block renders immediately, and we
  // read the TemplateRef's embedded view via ViewContainerRef to confirm the
  // wrapper element and its attributes. isOpened / dataOpened are verified
  // directly via the SdModal instance.
  // -------------------------------------------------------------------------

  describe('E2E attributes', () => {
    @Component({
      changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
      standalone: true,
      imports: [SdModal],
      template: `
        <sd-modal view="dialog" [autoId]="autoId" [title]="'E2E Test'" [lazyLoadContent]="false">
          <span sdHeaderRight id="header-action">Header action</span>
          <span id="body-slot">Body content</span>
          <span id="body-extra">Additional body content</span>
          <span sdFooterLeft id="footer-left">Secondary</span>
          <span sdFooterRight id="footer-right">Primary</span>
        </sd-modal>
      `,
    })
    class E2EHost {
      autoId = 'confirm';
    }

    let eFixture: ComponentFixture<E2EHost>;
    let eModal: SdModal;
    let eDialogSpy: jasmine.Spy;
    let eAfterClosed$: Subject<void>;

    beforeEach(() => {
      eFixture = TestBed.createComponent(E2EHost);
      eFixture.detectChanges();
      eModal = eFixture.debugElement.query(By.directive(SdModal)).componentInstance as SdModal;

      const eDialog = eFixture.debugElement.query(By.directive(SdModal)).injector.get(MatDialog);
      const { ref, afterClosed$ } = makeFakeDialogRef();
      eAfterClosed$ = afterClosed$;
      eDialogSpy = spyOn(eDialog, 'open').and.returnValue(ref);
    });

    it('dataOpened() returns "false" before open()', () => {
      expect(eModal.dataOpened()).toBe('false');
    });

    it('dataOpened() returns "true" after open()', () => {
      eModal.open();
      expect(eModal.dataOpened()).toBe('true');
    });

    it('dataOpened() returns "false" again after afterClosed$ emits', () => {
      eModal.open();
      expect(eModal.dataOpened()).toBe('true');

      eAfterClosed$.next();
      expect(eModal.dataOpened()).toBe('false');
    });

    it('renders .sd-modal-root wrapper element inside the TemplateRef', () => {
      // Create an embedded view from the templateRef so we can inspect the DOM
      // without needing a real CDK overlay. This is equivalent to what MatDialog
      // does when it opens the template — it calls templateRef.createEmbeddedView().
      const vcr = eFixture.debugElement.query(By.directive(SdModal)).injector.get(ViewContainerRef);
      const view = eModal.templateRef().createEmbeddedView({});
      vcr.insert(view);
      eFixture.detectChanges();

      const root = view.rootNodes[0] as HTMLElement;
      expect(root).toBeTruthy();
      expect(root.classList.contains('sd-modal-root')).toBeTrue();
    });

    it('renders default body content without legacy horizontal padding class', () => {
      const vcr = eFixture.debugElement.query(By.directive(SdModal)).injector.get(ViewContainerRef);
      const view = eModal.templateRef().createEmbeddedView({});
      vcr.insert(view);
      eFixture.detectChanges();

      const root = view.rootNodes[0] as HTMLElement;
      const body = root.querySelector('.sd-modal-body') as HTMLElement | null;

      expect(body).not.toBeNull();
      expect(body?.querySelector('#body-slot')?.textContent?.trim()).toBe('Body content');
      expect(body?.classList.contains('px-16')).toBeFalse();
      expect(body?.classList.contains('p-16')).toBeFalse();
    });

    it('projects header and footer slots into the normalized left/right containers', () => {
      const vcr = eFixture.debugElement.query(By.directive(SdModal)).injector.get(ViewContainerRef);
      const view = eModal.templateRef().createEmbeddedView({});
      vcr.insert(view);
      eFixture.detectChanges();

      const root = view.rootNodes[0] as HTMLElement;

      expect(root.querySelector('.sd-modal-header-right #header-action')?.textContent?.trim()).toBe('Header action');
      expect(root.querySelector('.sd-modal-footer-left #footer-left')?.textContent?.trim()).toBe('Secondary');
      expect(root.querySelector('.sd-modal-footer-right #footer-right')?.textContent?.trim()).toBe('Primary');
      expect(root.querySelector('.sd-modal-body #body-extra')?.textContent?.trim()).toBe('Additional body content');
    });

    it('limits the dialog surface to viewport height so body scroll does not hide footer actions', () => {
      const styles = ((SdModal as any).ɵcmp.styles as string[]).join('\n');

      expect(styles).toContain('max-height: calc(100dvh - 32px)');
    });

    it('keeps right-only footer actions aligned to the end when the left slot is empty', () => {
      const styles = ((SdModal as any).ɵcmp.styles as string[]).join('\n');

      expect(styles).toContain('margin-left: auto');
    });

    it('renders a compact close button with the derived autoId', () => {
      const vcr = eFixture.debugElement.query(By.directive(SdModal)).injector.get(ViewContainerRef);
      const view = eModal.templateRef().createEmbeddedView({});
      vcr.insert(view);
      eFixture.detectChanges();

      const root = view.rootNodes[0] as HTMLElement;
      const closeButton = root.querySelector('button.sd-modal-close-btn') as HTMLButtonElement | null;

      expect(closeButton).not.toBeNull();
      expect(closeButton?.getAttribute('data-autoid')).toBe('components-modal-confirm-close');
      expect(closeButton?.querySelector('mat-icon')?.textContent?.trim()).toBe('close');
    });

    it('autoId() computes to "components-modal-confirm"', () => {
      expect(eModal.autoId()).toBe('components-modal-confirm');
    });
  });
});

// ---------------------------------------------------------------------------
// Overlay teardown với MatDialog THẬT (không stub) — bằng chứng trực tiếp rằng
// overlay + backdrop không ở lại trong CDK overlay container sau khi host destroy.
// ---------------------------------------------------------------------------

@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  imports: [SdModal],
  template: `
    <sd-modal view="bottom-sheet" title="Bộ lọc" hideClose>
      <div sdHeaderLeft>
        <button type="button" class="head-close">Đóng</button>
        @if (page()) {
          <h2 class="head-title">{{ page() }}</h2>
        } @else {
          <h2 class="head-title">Bộ lọc</h2>
        }
        <button type="button">Xóa tất cả</button>
      </div>
      body
    </sd-modal>
  `,
})
class HeadingHost {
  readonly page = signal<string | undefined>(undefined);
}

// why: modal không title giờ vẫn có header (nút đóng), nên heading tự chiếu vào `sdHeaderLeft` hiện ra và phải đặt tên.
@Component({
  changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
  imports: [SdModal],
  template: `
    <sd-modal [view]="view">
      @if (heading) {
        <h2 sdHeaderLeft>{{ name() }}</h2>
      }
      body
    </sd-modal>
  `,
})
class TitlelessHost {
  view: 'dialog' | 'bottom-sheet' = 'bottom-sheet';
  heading = true;
  readonly name = signal('Chọn kho');
}

describe('SdModal — real overlay teardown', () => {
  let fixture: ComponentFixture<HostComponent>;
  let component: SdModal;

  function overlayPanes(): NodeListOf<Element> {
    return document.querySelectorAll('.cdk-overlay-container .sd-modal-panel');
  }

  function overlayBackdrops(): NodeListOf<Element> {
    return document.querySelectorAll('.cdk-overlay-container .cdk-overlay-backdrop');
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HostComponent, NoopAnimationsModule],
    }).compileComponents();

    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    component = getModal(fixture);
  });

  it('mounts a real dialog overlay on open()', fakeAsync(() => {
    component.open();
    fixture.detectChanges();
    flush();

    expect(overlayPanes().length).toBe(1);
  }));

  // MutationObserver callbacks run after the current task's microtasks in a zone-based fixture.
  const afterDomChange = () => new Promise<void>(resolve => setTimeout(resolve));

  for (const view of ['dialog', 'bottom-sheet'] as const) {
    it(`names the untitled ${view} on the actual dialog container`, async () => {
      const own = TestBed.createComponent(SdModal);
      own.componentRef.setInput('view', view);
      own.detectChanges();
      own.componentInstance.open();
      own.detectChanges();
      await own.whenStable();
      own.detectChanges();
      const dialog = document.querySelector('.cdk-overlay-container .sd-modal-root')!.closest('[role="dialog"]')!;
      expect(dialog.getAttribute('aria-labelledby')).toBeNull();
      expect(dialog.getAttribute('aria-label')?.trim()).toBeTruthy();
      expect(dialog.getAttribute('aria-label')).not.toBe(dialog.querySelector('button.sd-modal-close-btn')!.getAttribute('aria-label'));
      const i18n = TestBed.inject(I18nService);
      const names = { vi: 'Hộp thoại', en: 'Dialog', ja: 'ダイアログ', ko: '대화 상자', zh: '对话框' };
      for (const locale of ['vi', 'en', 'ja', 'ko', 'zh'] as const) {
        await i18n.setLanguage(locale, { reload: false });
        own.detectChanges();
        await own.whenStable();
        expect(dialog.getAttribute('aria-label')).withContext(locale).toBe(names[locale]);
      }
      own.destroy();
      await own.whenStable();
    });
  }

  for (const view of ['dialog', 'bottom-sheet'] as const) {
    it(`tracks explicit names and visible titles on a ${view}, including a hidden header`, async () => {
      const own = TestBed.createComponent(SdModal);
      own.componentRef.setInput('view', view);
      own.componentRef.setInput('hideClose', true);
      own.componentRef.setInput('ariaLabel', '  Order details  ');
      own.detectChanges();
      own.componentInstance.open();
      const render = async () => {
        own.detectChanges();
        await own.whenStable();
        own.detectChanges();
        await afterDomChange();
      };
      await render();
      const dialog = document.querySelector('.cdk-overlay-container .sd-modal-root')!.closest('[role="dialog"]')!;
      expect(dialog.getAttribute('aria-label')).toBe('Order details');
      expect(dialog.getAttribute('aria-labelledby')).toBeNull();
      own.componentRef.setInput('title', 'Visible title');
      await render();
      const id = dialog.getAttribute('aria-labelledby');
      expect(document.getElementById(id ?? '')?.textContent).toBe('Visible title');
      own.componentRef.setInput('title', '');
      own.componentRef.setInput('ariaLabel', 'New label');
      await render();
      expect(dialog.getAttribute('aria-labelledby')).toBeNull();
      expect(dialog.getAttribute('aria-label')).toBe('New label');
      own.componentRef.setInput('ariaLabel', '   ');
      own.componentRef.setInput('title', '   ');
      await render();
      expect(dialog.getAttribute('aria-labelledby')).toBeNull();
      expect(dialog.getAttribute('aria-label')?.trim()).toBeTruthy();
      own.destroy();
    });

    it(`follows a changed or removed heading id in a ${view}`, async () => {
      const own = TestBed.createComponent(TitlelessHost);
      own.componentInstance.view = view;
      own.detectChanges();
      const modal = own.debugElement.query(By.directive(SdModal)).componentInstance as SdModal;
      modal.open();
      own.detectChanges();
      await own.whenStable();
      own.detectChanges();
      const dialog = document.querySelector('.cdk-overlay-container .sd-modal-root')!.closest('[role="dialog"]')!;
      const heading = dialog.querySelector('h2')!;
      heading.id = 'order-heading';
      await afterDomChange();
      expect(dialog.getAttribute('aria-labelledby')).toBe('order-heading');
      heading.removeAttribute('id');
      await afterDomChange();
      expect(heading.id).toBeTruthy();
      expect(dialog.getAttribute('aria-labelledby')).toBe(heading.id);
      own.componentInstance.name.set('  ');
      own.detectChanges();
      await afterDomChange();
      expect(dialog.getAttribute('aria-labelledby')).toBeNull();
      expect(dialog.getAttribute('aria-label')?.trim()).toBeTruthy();
      own.destroy();
    });
  }

  it('names a real bottom sheet from its live heading', fakeAsync(() => {
    const ownFixture = TestBed.createComponent(SdModal);
    ownFixture.componentRef.setInput('view', 'bottom-sheet');
    ownFixture.componentRef.setInput('title', 'Row One');
    ownFixture.detectChanges();
    ownFixture.componentInstance.open();
    ownFixture.detectChanges();
    flush();
    ownFixture.detectChanges();
    const dialog = document.querySelector('.cdk-overlay-container [role="dialog"]')!;
    const titleId = dialog.getAttribute('aria-labelledby')!;
    expect(document.getElementById(titleId)?.textContent).toContain('Row One');
    ownFixture.componentRef.setInput('title', 'Row Two');
    ownFixture.detectChanges();
    expect(document.getElementById(titleId)?.textContent).toContain('Row Two');
    ownFixture.destroy();
    flush();
  }));

  it('names the sheet by the heading of a custom header, not its buttons, and follows a swapped heading', async () => {
    const own = TestBed.createComponent(HeadingHost);
    own.detectChanges();
    const modal = own.debugElement.query(By.directive(SdModal)).componentInstance as SdModal;
    modal.open();
    own.detectChanges();
    await own.whenStable();
    own.detectChanges();
    const dialog = document.querySelector('.cdk-overlay-container [role="dialog"]')!;
    const name = () => document.getElementById(dialog.getAttribute('aria-labelledby') ?? '')?.textContent?.trim();
    expect(name()).toBe('Bộ lọc');

    own.componentInstance.page.set('Trạng thái');
    own.detectChanges();
    // why: the MutationObserver callback runs as a microtask after the DOM change.
    await new Promise(resolve => setTimeout(resolve));
    expect(name()).toBe('Trạng thái');
    expect(dialog.querySelectorAll(`[id="${dialog.getAttribute('aria-labelledby')}"]`).length).toBe(1);

    modal.forceClose();
    own.destroy();
    await new Promise(resolve => setTimeout(resolve));
  });

  it('names a sheet without title once the text of its heading arrives', async () => {
    const own = TestBed.createComponent(TitlelessHost);
    own.componentInstance.name.set('');
    own.detectChanges();
    const modal = own.debugElement.query(By.directive(SdModal)).componentInstance as SdModal;
    modal.open();
    own.detectChanges();
    await own.whenStable();
    own.detectChanges();
    const dialog = document.querySelector('.cdk-overlay-container [role="dialog"]')!;
    expect(dialog.getAttribute('aria-labelledby')).toBeNull();

    own.componentInstance.name.set('Chọn kho');
    own.detectChanges();
    // why: MutationObserver chạy ở microtask sau khi DOM đổi.
    await new Promise(resolve => setTimeout(resolve));
    expect(document.getElementById(dialog.getAttribute('aria-labelledby') ?? '')?.textContent?.trim()).toBe('Chọn kho');

    modal.forceClose();
    own.destroy();
    await new Promise(resolve => setTimeout(resolve));
  });

  for (const heading of [true, false]) {
    it(`names a sheet without title ${heading ? 'by the heading of its custom header' : 'by nothing rather than an empty cell'}`, async () => {
      const own = TestBed.createComponent(TitlelessHost);
      own.componentInstance.heading = heading;
      own.detectChanges();
      const modal = own.debugElement.query(By.directive(SdModal)).componentInstance as SdModal;
      modal.open();
      own.detectChanges();
      await own.whenStable();
      own.detectChanges();
      const dialog = document.querySelector('.cdk-overlay-container [role="dialog"]')!;
      const labelledBy = dialog.getAttribute('aria-labelledby');
      if (heading) expect(document.getElementById(labelledBy ?? '')?.textContent?.trim()).toBe('Chọn kho');
      else expect(labelledBy).toBeNull();

      modal.forceClose();
      own.destroy();
      await new Promise(resolve => setTimeout(resolve));
    });
  }

  it('leaves no orphaned overlay or backdrop in the CDK container after the host is destroyed', fakeAsync(() => {
    component.open();
    fixture.detectChanges();
    flush();
    expect(overlayPanes().length).toBe(1);

    fixture.destroy();
    flush();

    expect(overlayPanes().length).toBe(0);
    expect(overlayBackdrops().length).toBe(0);
  }));
});

// ---------------------------------------------------------------------------
// enableBackdropClose
// ---------------------------------------------------------------------------

describe('SdModal — enableBackdropClose', () => {
  const FLAG_TABLE: { name: string; attrs: string; backdropCloses: boolean }[] = [
    { name: 'no flag', attrs: '', backdropCloses: false },
    { name: 'only disableBackdropClose false', attrs: '[disableBackdropClose]="false"', backdropCloses: true },
    { name: 'only disableBackdropClose true', attrs: '[disableBackdropClose]="true"', backdropCloses: false },
    { name: 'only enableBackdropClose true', attrs: '[enableBackdropClose]="true"', backdropCloses: true },
    {
      name: 'enableBackdropClose true wins over disableBackdropClose true',
      attrs: '[enableBackdropClose]="true" [disableBackdropClose]="true"',
      backdropCloses: true,
    },
    {
      name: 'enableBackdropClose false wins over disableBackdropClose false',
      attrs: '[enableBackdropClose]="false" [disableBackdropClose]="false"',
      backdropCloses: false,
    },
    { name: 'bare enableBackdropClose attribute is true', attrs: 'enableBackdropClose', backdropCloses: true },
    {
      name: 'enableBackdropClose undefined counts as not passed',
      attrs: '[enableBackdropClose]="undefined" [disableBackdropClose]="false"',
      backdropCloses: true,
    },
    { name: 'enableBackdropClose null counts as not passed', attrs: '[enableBackdropClose]="null"', backdropCloses: false },
  ];

  function openWith(view: 'dialog' | 'bottom-sheet', attrs: string) {
    @Component({
      changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
      standalone: true,
      imports: [SdModal],
      template: `<sd-modal view="${view}" ${attrs}><span>body</span></sd-modal>`,
    })
    class FlagHostComponent {}

    TestBed.configureTestingModule({ imports: [FlagHostComponent, NoopAnimationsModule] });
    const fixture = TestBed.createComponent(FlagHostComponent);
    fixture.detectChanges();
    const modalDe = fixture.debugElement.query(By.directive(SdModal));
    const fake = makeFakeDialogRef();
    const close = fake.ref.close as jasmine.Spy;
    const sheetRef = { ...fake.ref, afterDismissed: () => fake.afterClosed$.asObservable(), dismiss: close };
    const dialogOpen = spyOn(modalDe.injector.get(MatDialog), 'open').and.returnValue(fake.ref);
    const sheetOpen = spyOn(modalDe.injector.get(MatBottomSheet), 'open').and.returnValue(sheetRef as unknown as MatBottomSheetRef<any>);
    (modalDe.componentInstance as SdModal).open();
    const options = (view === 'dialog' ? dialogOpen : sheetOpen).calls.mostRecent().args[1] as { disableClose?: boolean };
    return { options, close, backdropClick$: fake.backdropClick$ };
  }

  // why: Material luôn bị tắt tự đóng (disableClose: true); modal tự nghe nền và Esc để mọi đường đóng đều qua cùng một
  // chỗ (beforeClose, Esc đã được control con xử lý).
  for (const view of ['dialog', 'bottom-sheet'] as const) {
    for (const row of FLAG_TABLE) {
      it(`${view}: ${row.name} → backdrop ${row.backdropCloses ? 'closes' : 'stays'}`, () => {
        const { options, close, backdropClick$ } = openWith(view, row.attrs);
        expect(options.disableClose).toBeTrue();
        backdropClick$.next(new MouseEvent('click'));
        expect(close).toHaveBeenCalledTimes(row.backdropCloses ? 1 : 0);
      });
    }
  }

  it('defaults enableBackdropClose to undefined and keeps disableBackdropClose true', () => {
    @Component({
      changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
      standalone: true,
      imports: [SdModal],
      template: `<sd-modal view="dialog"></sd-modal>`,
    })
    class DefaultHostComponent {}
    TestBed.configureTestingModule({ imports: [DefaultHostComponent, NoopAnimationsModule] });
    const fixture = TestBed.createComponent(DefaultHostComponent);
    fixture.detectChanges();
    const modal = fixture.debugElement.query(By.directive(SdModal)).componentInstance as SdModal;
    expect(modal.enableBackdropClose()).toBeUndefined();
    expect(modal.disableBackdropClose()).toBeTrue();
  });

  // beforeClose keeps owning the close decision; the new flag only decides whether backdrop/Esc reach the guard.
  @Component({
    changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
    standalone: true,
    imports: [SdModal],
    template: `<sd-modal view="dialog" [enableBackdropClose]="enable" [disableBackdropClose]="disable" [beforeClose]="guard"></sd-modal>`,
  })
  class GuardHostComponent {
    enable: boolean | undefined;
    disable = true;
    guard = jasmine.createSpy('beforeClose').and.returnValue(false);
  }

  async function openGuarded(enable: boolean | undefined, disable: boolean) {
    TestBed.configureTestingModule({ imports: [GuardHostComponent, NoopAnimationsModule] });
    const fixture = TestBed.createComponent(GuardHostComponent);
    fixture.componentInstance.enable = enable;
    fixture.componentInstance.disable = disable;
    fixture.detectChanges();
    const modalDe = fixture.debugElement.query(By.directive(SdModal));
    const fake = makeFakeDialogRef();
    const dialogOpen = spyOn(modalDe.injector.get(MatDialog), 'open').and.returnValue(fake.ref);
    (modalDe.componentInstance as SdModal).open();
    fake.backdropClick$.next(new MouseEvent('click'));
    await fixture.whenStable();
    return { guard: fixture.componentInstance.guard, disableClose: (dialogOpen.calls.mostRecent().args[1] as any).disableClose };
  }

  it('with beforeClose, enableBackdropClose true routes a backdrop click through the guard', async () => {
    const { guard, disableClose } = await openGuarded(true, true);
    expect(disableClose).toBeTrue();
    expect(guard).toHaveBeenCalledTimes(1);
  });

  it('with beforeClose, enableBackdropClose false keeps backdrop clicks away from the guard', async () => {
    const { guard, disableClose } = await openGuarded(false, false);
    expect(disableClose).toBeTrue();
    expect(guard).not.toHaveBeenCalled();
  });

  it('with beforeClose and no new flag, disableBackdropClose false still routes a backdrop click through the guard', async () => {
    const { guard } = await openGuarded(undefined, false);
    expect(guard).toHaveBeenCalledTimes(1);
  });
});

// ---------------------------------------------------------------------------
// Escape is its own flag, separate from the backdrop
// ---------------------------------------------------------------------------

describe('SdModal — Escape closes independently of the backdrop', () => {
  function openWith(view: 'dialog' | 'bottom-sheet', attrs: string) {
    @Component({
      changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
      standalone: true,
      imports: [SdModal],
      template: `<sd-modal view="${view}" ${attrs}><span>body</span></sd-modal>`,
    })
    class EscapeHostComponent {}

    TestBed.configureTestingModule({ imports: [EscapeHostComponent, NoopAnimationsModule] });
    const fixture = TestBed.createComponent(EscapeHostComponent);
    fixture.detectChanges();
    const modalDe = fixture.debugElement.query(By.directive(SdModal));
    const fake = makeFakeDialogRef();
    const close = fake.ref.close as jasmine.Spy;
    if (view === 'dialog') {
      spyOn(modalDe.injector.get(MatDialog), 'open').and.returnValue(fake.ref);
    } else {
      const sheetRef = Object.assign(fake.ref, { afterDismissed: () => fake.afterClosed$.asObservable(), dismiss: close });
      spyOn(modalDe.injector.get(MatBottomSheet), 'open').and.returnValue(sheetRef as unknown as MatBottomSheetRef<any>);
    }
    (modalDe.componentInstance as SdModal).open();
    return { ...fake, close };
  }

  const escape = (init: KeyboardEventInit = {}) => new KeyboardEvent('keydown', { key: 'Escape', cancelable: true, ...init });

  for (const view of ['dialog', 'bottom-sheet'] as const) {
    it(`${view}: Escape closes by default while the backdrop stays blocked`, () => {
      const { keydownEvents$, backdropClick$, close } = openWith(view, '');
      backdropClick$.next(new MouseEvent('click'));
      expect(close).not.toHaveBeenCalled();

      const event = escape();
      keydownEvents$.next(event);
      expect(close).toHaveBeenCalledTimes(1);
      expect(event.defaultPrevented).toBeTrue();
    });

    it(`${view}: disableEscapeClose keeps the modal open on Escape`, () => {
      const { keydownEvents$, close } = openWith(view, 'disableEscapeClose');
      keydownEvents$.next(escape());
      expect(close).not.toHaveBeenCalled();
    });

    it(`${view}: enableBackdropClose=false still blocks Escape`, () => {
      const { keydownEvents$, close } = openWith(view, '[enableBackdropClose]="false"');
      keydownEvents$.next(escape());
      expect(close).not.toHaveBeenCalled();
    });

    it(`${view}: disableEscapeClose with an open backdrop closes only on the backdrop`, () => {
      const { keydownEvents$, backdropClick$, close } = openWith(view, 'enableBackdropClose disableEscapeClose');
      keydownEvents$.next(escape());
      expect(close).not.toHaveBeenCalled();
      backdropClick$.next(new MouseEvent('click'));
      expect(close).toHaveBeenCalledTimes(1);
    });
  }

  it('handles Escape itself when the backdrop closes too, so a handled Escape inside does not close the modal', () => {
    // why: Material tự đóng thì không xét defaultPrevented — Esc đã dùng để huỷ sửa ô bên trong cũng đóng luôn modal.
    const { keydownEvents$, backdropClick$, close } = openWith('dialog', 'enableBackdropClose');
    const handled = escape();
    handled.preventDefault();
    keydownEvents$.next(handled);
    expect(close).not.toHaveBeenCalled();

    keydownEvents$.next(escape());
    expect(close).toHaveBeenCalledTimes(1);
    backdropClick$.next(new MouseEvent('click'));
    expect(close).toHaveBeenCalledTimes(2);
  });

  it('ignores an Escape another handler already handled or typed with a modifier', () => {
    const { keydownEvents$, close } = openWith('dialog', '');
    const handled = escape();
    handled.preventDefault();
    keydownEvents$.next(handled);
    keydownEvents$.next(escape({ shiftKey: true }));
    expect(close).not.toHaveBeenCalled();
  });

  it('passes disableClose=true when only Escape is allowed, so Material does not close on the backdrop', () => {
    @Component({
      changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
      standalone: true,
      imports: [SdModal],
      template: `<sd-modal view="dialog"></sd-modal>`,
    })
    class DefaultHostComponent {}
    TestBed.configureTestingModule({ imports: [DefaultHostComponent, NoopAnimationsModule] });
    const fixture = TestBed.createComponent(DefaultHostComponent);
    fixture.detectChanges();
    const modalDe = fixture.debugElement.query(By.directive(SdModal));
    const open = spyOn(modalDe.injector.get(MatDialog), 'open').and.returnValue(makeFakeDialogRef().ref);
    (modalDe.componentInstance as SdModal).open();
    expect((open.calls.mostRecent().args[1] as any).disableClose).toBeTrue();
  });
});

// ---------------------------------------------------------------------------
// Escape and backdrop follow the current flags, not the ones at open
// ---------------------------------------------------------------------------

describe('SdModal — dismiss flags changed while open', () => {
  @Component({
    changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
    standalone: true,
    imports: [SdModal],
    template: `
      <sd-modal [view]="view" [disableEscapeClose]="disableEscape" [enableBackdropClose]="enableBackdrop" [beforeClose]="guard">
        <span>body</span>
      </sd-modal>
    `,
  })
  class LiveFlagHostComponent {
    view: 'dialog' | 'bottom-sheet' = 'dialog';
    disableEscape = false;
    enableBackdrop: boolean | undefined;
    guard = jasmine.createSpy('beforeClose').and.returnValue(false);
  }

  function setup(view: 'dialog' | 'bottom-sheet', initial: Partial<LiveFlagHostComponent> = {}) {
    TestBed.configureTestingModule({ imports: [LiveFlagHostComponent, NoopAnimationsModule] });
    const fixture = TestBed.createComponent(LiveFlagHostComponent);
    Object.assign(fixture.componentInstance, { view, ...initial });
    fixture.detectChanges();
    const modalDe = fixture.debugElement.query(By.directive(SdModal));
    // why: mỗi lần mở là một ref mới, như Material.
    const fakes = [makeFakeDialogRef(), makeFakeDialogRef()];
    if (view === 'dialog') {
      spyOn(modalDe.injector.get(MatDialog), 'open').and.returnValues(...fakes.map(fake => fake.ref));
    } else {
      const sheets = fakes.map(fake =>
        Object.assign(fake.ref, { afterDismissed: () => fake.afterClosed$.asObservable(), dismiss: fake.ref.close })
      );
      spyOn(modalDe.injector.get(MatBottomSheet), 'open').and.returnValues(...(sheets as unknown as MatBottomSheetRef<any>[]));
    }
    const set = (patch: Partial<LiveFlagHostComponent>): void => {
      Object.assign(fixture.componentInstance, patch);
      fixture.detectChanges();
    };
    return { fixture, modal: modalDe.componentInstance as SdModal, fakes, set, guard: fixture.componentInstance.guard };
  }

  const escape = () => new KeyboardEvent('keydown', { key: 'Escape', cancelable: true });

  for (const view of ['dialog', 'bottom-sheet'] as const) {
    it(`${view}: Escape stops reaching beforeClose once disableEscapeClose turns on while open`, async () => {
      const { fixture, modal, fakes, set, guard } = setup(view);
      modal.open();

      set({ disableEscape: true });
      const blocked = escape();
      fakes[0].keydownEvents$.next(blocked);
      await fixture.whenStable();
      expect(guard).not.toHaveBeenCalled();
      expect(blocked.defaultPrevented).toBeFalse();

      set({ disableEscape: false });
      fakes[0].keydownEvents$.next(escape());
      await fixture.whenStable();
      expect(guard).toHaveBeenCalledTimes(1);
    });

    it(`${view}: a modal opened with Escape blocked closes by Escape once allowed, across repeated opens`, async () => {
      const { fixture, modal, fakes, set, guard } = setup(view, { disableEscape: true });
      modal.open();
      fakes[0].keydownEvents$.next(escape());
      await fixture.whenStable();
      expect(guard).not.toHaveBeenCalled();

      set({ disableEscape: false });
      fakes[0].keydownEvents$.next(escape());
      await fixture.whenStable();
      expect(guard).toHaveBeenCalledTimes(1);

      fakes[0].afterClosed$.next();
      set({ disableEscape: true });
      modal.open();
      fakes[1].keydownEvents$.next(escape());
      await fixture.whenStable();
      expect(guard).toHaveBeenCalledTimes(1);

      set({ disableEscape: false });
      fakes[1].keydownEvents$.next(escape());
      await fixture.whenStable();
      expect(guard).toHaveBeenCalledTimes(2);
    });
  }

  it('backdrop and the Escape block of enableBackdropClose=false follow enableBackdropClose changed while open', async () => {
    const { fixture, modal, fakes, set, guard } = setup('dialog');
    modal.open();
    fakes[0].backdropClick$.next(new MouseEvent('click'));
    await fixture.whenStable();
    expect(guard).withContext('backdrop blocked by default').not.toHaveBeenCalled();

    set({ enableBackdrop: true });
    fakes[0].backdropClick$.next(new MouseEvent('click'));
    await fixture.whenStable();
    expect(guard).toHaveBeenCalledTimes(1);

    set({ enableBackdrop: false });
    fakes[0].backdropClick$.next(new MouseEvent('click'));
    fakes[0].keydownEvents$.next(escape());
    await fixture.whenStable();
    expect(guard).toHaveBeenCalledTimes(1);
  });
});

// ---------------------------------------------------------------------------
// Close button without a title
// ---------------------------------------------------------------------------

describe('SdModal — header close button', () => {
  function openReal(attrs: string): ComponentFixture<unknown> {
    @Component({
      changeDetection: SdAngular22ChangeDetectionStrategy.Eager,
      standalone: true,
      imports: [SdModal],
      template: `<sd-modal view="dialog" ${attrs}><span>body</span></sd-modal>`,
    })
    class CloseHostComponent {}

    TestBed.configureTestingModule({ imports: [CloseHostComponent, NoopAnimationsModule] });
    const fixture = TestBed.createComponent(CloseHostComponent);
    fixture.detectChanges();
    (fixture.debugElement.query(By.directive(SdModal)).componentInstance as SdModal).open();
    fixture.detectChanges();
    flush();
    fixture.detectChanges();
    return fixture;
  }

  function closeButton(): HTMLButtonElement | null {
    return document.querySelector('.cdk-overlay-container .sd-modal-close-btn');
  }

  afterEach(fakeAsync(() => {
    document.querySelectorAll('.cdk-overlay-container').forEach(container => (container.innerHTML = ''));
  }));

  it('renders the close button even when the modal has no title', fakeAsync(() => {
    const fixture = openReal('');
    expect(closeButton()).not.toBeNull();
    fixture.destroy();
    flush();
  }));

  it('renders no header when there is neither a title nor a close button', fakeAsync(() => {
    const fixture = openReal('hideClose');
    expect(document.querySelector('.cdk-overlay-container .sd-modal-header')).toBeNull();
    fixture.destroy();
    flush();
  }));

  it('labels the close button through i18n instead of a fixed English word', fakeAsync(() => {
    localStorage.setItem('sd-core.language', 'vi');
    const fixture = openReal('title="Detail"');
    expect(TestBed.inject(I18nService).t('core.common.close')).toBe('Đóng');
    expect(closeButton()?.getAttribute('aria-label')).toBe('Đóng');
    fixture.destroy();
    flush();
  }));
});
