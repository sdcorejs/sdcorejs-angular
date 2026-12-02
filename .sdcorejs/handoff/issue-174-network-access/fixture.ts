import 'zone.js';
import { Component, provideZoneChangeDetection, viewChild } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { SdAutoidInspector, SD_AUTOID_INSPECTOR_CONFIGURATION } from '@sdcorejs/angular/components/autoid-inspector';
import { SdUtilities } from '@sdcorejs/angular/utilities/extensions';

@Component({
  selector: 'fixture-app',
  standalone: true,
  imports: [SdAutoidInspector],
  template: `
    <main #scanRoot>
      <h1>AutoID Inspector fixture</h1>
      <label>Email <input data-autoid="sample-email" value="name@example.test" /></label>
      <button type="button" data-autoid="sample-save">Save</button>
      <button type="button" data-autoid="sample-delete">Delete</button>
    </main>
    <sd-autoid-inspector [config]="{ root: scanRoot, host: '/legacy-generator' }" />
  `,
  styles: 'main { padding: 16px; } button { margin: 4px; }',
})
class FixtureApp {
  readonly inspector = viewChild.required(SdAutoidInspector);

  constructor() {
    window.runLegacyApis = () => this.runLegacyApis();
  }

  async runLegacyApis() {
    const inspector = this.inspector();
    inspector.openRobotExportContext();
    inspector.updateRobotExportContext('requirement', 'Fixture requirement');
    await inspector.confirmRobotExport();
    const robotDialog = inspector.robotContextOpen();
    inspector.closeRobotExportContext();

    const getIp = SdUtilities.getClientPublicIp as (endpoint?: string) => Promise<string | null>;
    return {
      generatorHost: inspector.e2eGeneratorHost(),
      robotDialog,
      robotContext: inspector.hasRobotExportContext(),
      playwright: await inspector.exportE2eTest('playwright'),
      robot: await inspector.exportE2eTest('robot', { requirement: 'Fixture requirement' }),
      ip: await Promise.all([getIp('/legacy-ip'), getIp('https://ip.example.test/json'), getIp(''), getIp()]),
    };
  }
}

declare global {
  interface Window {
    runLegacyApis: FixtureApp['runLegacyApis'];
  }
}

void bootstrapApplication(FixtureApp, {
  providers: [
    provideZoneChangeDetection(),
    provideNoopAnimations(),
    { provide: SD_AUTOID_INSPECTOR_CONFIGURATION, useValue: { host: 'https://generator.example.test' } },
  ],
});
