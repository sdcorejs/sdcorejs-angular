import { ComponentFixture, TestBed, discardPeriodicTasks, fakeAsync, flush, tick } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { I18N_MESSAGES, SD_I18N_PRELOADED } from '@sdcorejs/angular/i18n';

import { SdScanInput } from './scan-input.component';
import { SD_SCAN_DECODER, sdBarcodeDetectorScanDecoder } from './scan-input.decoder';
import { SdScanDecoder } from './scan-input.model';
import { ScanHostComponent, fakeDecoder, fakeStream } from './scan-input.testing';

describe('sd-scan-input camera', () => {
  let fixture: ComponentFixture<ScanHostComponent>;
  let host: ScanHostComponent;
  const root = (): HTMLElement => fixture.nativeElement;
  const field = (): HTMLInputElement | null => root().querySelector('[data-autoid="forms-scan-input-t"]');
  const cameraButton = (): HTMLButtonElement | null => root().querySelector('[data-autoid="forms-scan-input-t-camera"] button');
  const component = (): SdScanInput => fixture.debugElement.query(By.directive(SdScanInput)).componentInstance;
  const dialog = (): Element | null => document.querySelector('.cdk-overlay-container [role="dialog"]');

  function setup(decoder: SdScanDecoder | null): void {
    TestBed.configureTestingModule({
      imports: [ScanHostComponent],
      providers: [
        provideNoopAnimations(),
        { provide: SD_I18N_PRELOADED, useValue: I18N_MESSAGES },
        { provide: SD_SCAN_DECODER, useValue: decoder },
      ],
    });
    fixture = TestBed.createComponent(ScanHostComponent);
    host = fixture.componentInstance;
  }

  function render(): void {
    fixture.detectChanges();
    tick();
    fixture.detectChanges();
  }

  function settle(ms = 0): void {
    tick(ms);
    fixture.detectChanges();
  }

  function stubCamera(stream: MediaStream | Error): jasmine.Spy {
    spyOn(navigator.mediaDevices, 'enumerateDevices').and.resolveTo([
      { kind: 'videoinput', deviceId: 'back', groupId: '', label: 'Back', toJSON: () => ({}) } as MediaDeviceInfo,
    ]);
    return spyOn(navigator.mediaDevices, 'getUserMedia').and.callFake(() =>
      stream instanceof Error ? Promise.reject(stream) : Promise.resolve(stream)
    );
  }

  it('[SCN-U-20] no camera button without a decoder', fakeAsync(() => {
    setup(null);
    render();
    expect(cameraButton()).toBeNull();
    flush();
  }));

  it('[SCN-U-20] no camera button with camera="off", nor when the decoder cannot scan', fakeAsync(() => {
    setup(fakeDecoder(true));
    host.camera = 'off';
    render();
    expect(cameraButton()).toBeNull();

    host.camera = 'auto';
    fixture.detectChanges();
    settle();
    expect(cameraButton()).not.toBeNull();
    flush();
  }));

  it('[SCN-U-20] the default decoder hides the button when the browser has no BarcodeDetector', fakeAsync(() => {
    TestBed.configureTestingModule({ imports: [ScanHostComponent], providers: [provideNoopAnimations()] });
    fixture = TestBed.createComponent(ScanHostComponent);
    host = fixture.componentInstance;
    render();
    const supported = 'BarcodeDetector' in window;
    expect(!!cameraButton()).toBe(supported);
    flush();
  }));

  it('does not request camera permission after the component is destroyed', fakeAsync(() => {
    let resolveSupport: (supported: boolean) => void = () => undefined;
    const support = new Promise<boolean>(resolve => (resolveSupport = resolve));
    setup({ ...fakeDecoder(true), isSupported: () => support });
    const getUserMedia = stubCamera(fakeStream().stream);
    render();
    void component().openCamera();
    fixture.destroy();
    resolveSupport(true);
    flush();
    expect(getUserMedia).not.toHaveBeenCalled();
  }));

  it('only requests camera access once for overlapping open calls', fakeAsync(() => {
    setup(fakeDecoder(true));
    const { stream, stops } = fakeStream();
    const getUserMedia = stubCamera(stream);
    render();

    void component().openCamera();
    void component().openCamera();
    settle();
    expect(getUserMedia).toHaveBeenCalledTimes(1);

    component().closeCamera();
    settle();
    flush();
    for (const stop of stops) expect(stop).toHaveBeenCalled();
  }));

  it('[SCN-U-21] a code from the decoder is sent with source camera and the dialog closes', fakeAsync(() => {
    setup(fakeDecoder(true, [{ rawValue: '8935049500124', format: 'ean_13' }]));
    const { stream } = fakeStream();
    const getUserMedia = stubCamera(stream);
    render();
    cameraButton()!.click();
    settle();
    expect(getUserMedia).toHaveBeenCalledWith({ video: { facingMode: 'environment' } });
    expect(dialog()).not.toBeNull();
    expect(document.querySelector('.sd-scan-input__video')).not.toBeNull();

    settle(150);
    settle();
    flush();
    fixture.detectChanges();

    expect(host.scans.length).toBe(1);
    expect(host.scans[0]).toEqual(jasmine.objectContaining({ code: '8935049500124', source: 'camera', format: 'ean_13' }));
    expect(dialog()).toBeNull();
    expect(document.activeElement).toBe(field());
  }));

  it('[SCN-U-21] cameraContinuous keeps the dialog open and reads a code once while it stays in the frame', fakeAsync(() => {
    const decoder: SdScanDecoder = {
      isSupported: () => Promise.resolve(true),
      detect: () => Promise.resolve([{ rawValue: 'QR-1', format: 'qr_code' }]),
    };
    setup(decoder);
    stubCamera(fakeStream().stream);
    host.cameraContinuous = true;
    render();
    cameraButton()!.click();
    settle();
    settle(150);
    settle(150);
    settle(150);

    expect(host.scans.map(event => event.code)).toEqual(['QR-1']);
    expect(dialog()).not.toBeNull();
    component().closeCamera();
    settle();
    flush();
    discardPeriodicTasks();
  }));

  it('[SCN-U-22] refused permission: warning, camera-denied, focus back to the field', fakeAsync(() => {
    setup(fakeDecoder(true));
    stubCamera(new DOMException('Permission denied', 'NotAllowedError'));
    render();
    cameraButton()!.click();
    settle();
    flush();
    fixture.detectChanges();

    expect(host.errors.length).toBe(1);
    expect(host.errors[0].code).toBeNull();
    expect(host.errors[0].reason).toBe('camera-denied');
    const warning = root().querySelector('sd-inform.sd-scan-input__camera-warning');
    expect(warning?.textContent).toContain('Chưa có quyền camera hoặc trình duyệt không hỗ trợ quét.');
    expect(dialog()).toBeNull();
    expect(document.activeElement).toBe(field());
  }));

  it('a camera that cannot start (no device) is unsupported and the button goes away', fakeAsync(() => {
    setup(fakeDecoder(true));
    stubCamera(new DOMException('No camera', 'NotFoundError'));
    render();
    cameraButton()!.click();
    settle();
    flush();
    fixture.detectChanges();

    expect(host.errors.map(error => error.reason)).toEqual(['unsupported']);
    expect(cameraButton()).toBeNull();
  }));

  it('[SCN-U-23] stops every track when the dialog closes and when the component is destroyed', fakeAsync(() => {
    setup(fakeDecoder(true));
    const first = fakeStream();
    const second = fakeStream();
    const streams = [first.stream, second.stream];
    spyOn(navigator.mediaDevices, 'enumerateDevices').and.resolveTo([]);
    spyOn(navigator.mediaDevices, 'getUserMedia').and.callFake(() => Promise.resolve(streams.shift()!));
    render();

    cameraButton()!.click();
    settle();
    expect(first.stops.length).toBeGreaterThan(0);
    component().closeCamera();
    settle();
    flush();
    for (const stop of first.stops) expect(stop).toHaveBeenCalled();

    // sd-button ignores a second click within 300ms.
    tick(300);
    cameraButton()!.click();
    settle();
    expect((document.querySelector('.sd-scan-input__video') as HTMLVideoElement | null)?.srcObject).toBe(second.stream);
    for (const stop of second.stops) expect(stop).not.toHaveBeenCalled();
    fixture.destroy();
    flush();
    for (const stop of second.stops) expect(stop).toHaveBeenCalled();
    expect(dialog()).toBeNull();
  }));

  it('Esc in the dialog closes the camera', fakeAsync(() => {
    setup(fakeDecoder(true));
    const { stream, stops } = fakeStream();
    stubCamera(stream);
    render();
    cameraButton()!.click();
    settle();
    document
      .querySelector('.cdk-overlay-container [role="dialog"]')!
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true } as KeyboardEventInit));
    settle();
    flush();
    fixture.detectChanges();

    expect(dialog()).toBeNull();
    for (const stop of stops) expect(stop).toHaveBeenCalled();
    expect(document.activeElement).toBe(field());
  }));

  it('"Nhập tay" closes the camera and focuses the field', fakeAsync(() => {
    setup(fakeDecoder(true));
    stubCamera(fakeStream().stream);
    render();
    cameraButton()!.click();
    settle();
    const manual = document.querySelector('[data-autoid="forms-scan-input-t-camera-manual"] button') as HTMLButtonElement;
    expect(manual.textContent).toContain('Nhập tay');
    manual.click();
    settle();
    flush();
    fixture.detectChanges();

    expect(dialog()).toBeNull();
    expect(document.activeElement).toBe(field());
  }));

  it('[SCN-U-24] camera="only" shows only the camera button; without support the field comes back with the warning', fakeAsync(() => {
    setup(fakeDecoder(true));
    host.camera = 'only';
    render();
    expect(field()).toBeNull();
    expect(root().querySelector('.sd-scan-input__chip')).toBeNull();
    expect(cameraButton()!.textContent).toContain('Quét bằng camera');
    flush();
  }));

  it('[SCN-U-24] camera="only" with an unsupported decoder', fakeAsync(() => {
    setup(fakeDecoder(false));
    host.camera = 'only';
    render();
    settle();
    expect(field()).not.toBeNull();
    expect(root().querySelector('sd-inform.sd-scan-input__camera-warning')).not.toBeNull();
    flush();
  }));

  describe('sdBarcodeDetectorScanDecoder', () => {
    class FakeDetector {
      static getSupportedFormats = (): Promise<string[]> => Promise.resolve(['qr_code', 'ean_13']);
      constructor(readonly options: { formats: string[] }) {}
      detect(): Promise<{ rawValue: string; format: string }[]> {
        return Promise.resolve([
          { rawValue: '123', format: 'ean_13' },
          { rawValue: 'x', format: 'aztec' },
        ]);
      }
    }
    const documentWith = (view: object | null): Document => ({ defaultView: view }) as unknown as Document;

    it('is unsupported without BarcodeDetector', async () => {
      const decoder = sdBarcodeDetectorScanDecoder(documentWith({}));
      expect(await decoder.isSupported(['qr_code'])).toBeFalse();
      expect(await decoder.detect(document.createElement('video'), ['qr_code'])).toEqual([]);
      expect(await sdBarcodeDetectorScanDecoder(documentWith(null)).isSupported(['qr_code'])).toBeFalse();
    });

    it('keeps the formats the browser supports and maps the detections', async () => {
      const decoder = sdBarcodeDetectorScanDecoder(documentWith({ BarcodeDetector: FakeDetector }));
      expect(await decoder.isSupported(['code_128'])).toBeFalse();
      expect(await decoder.isSupported(['code_128', 'ean_13'])).toBeTrue();
      expect(await decoder.detect(document.createElement('video'), ['ean_13'])).toEqual([{ rawValue: '123', format: 'ean_13' }]);
    });
  });
});
