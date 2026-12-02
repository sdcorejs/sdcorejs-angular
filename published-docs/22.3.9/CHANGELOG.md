# @sdcorejs/angular 22.3.9

Release tag `v3.9`, published 2026-12-02.

Packages `19.3.9` · `20.3.9` · `21.3.9` · `22.3.9`, validated against `*.3.8`.

> [!IMPORTANT]
> **Before upgrading:** Migrate Inspector test generation to an app-owned tool that reads the local JSON export. Move IP logging to the backend and pass any IP displayed in the UI through first-party app state.

### Changed (BREAKING for consumers)

#### AutoId Inspector

- The Export tab now uses local copy and file export only. Remove `host` from `[config]` or `SD_AUTOID_INSPECTOR_CONFIGURATION`. Keep the provider if it sets the scan root or required selectors. Use **Copy JSON** or **JSON** as input to an app-owned test generator. The deprecated `exportE2eTest()` method resolves to `false`, and the Robot context methods have no effect.
  See the [Inspector migration guide](https://github.com/sdcorejs/sdcorejs-angular/blob/v3.9/versions/v19/projects/sdcorejs-angular/components/autoid-inspector/sd-autoid-inspector.md#migration-cho-t%C3%ADch-h%E1%BB%A3p-sinh-test).

  ```diff
  - [config]="{ host: generatorUrl, root: scanRoot }"
  + [config]="{ root: scanRoot }"
  ```

#### Utilities

- `SdUtilities.getClientPublicIp(endpoint)` is deprecated and resolves to `null` without making a request. For audit logs, capture the IP from the request already received by the backend and trust only configured, authenticated proxies. For display, pass the optional value from first-party app bootstrap or session data to the view.
  See the [IP migration guide](https://github.com/sdcorejs/sdcorejs-angular/blob/v3.9/versions/v19/projects/sdcorejs-angular/utilities/extensions/extensions.md#migrate-sdutilitiesgetclientpublicip).

  ```diff
  - const clientIp = await SdUtilities.getClientPublicIp('/api/client-ip');
  + const clientIp = session.clientIp ?? null;
  ```

## Compare with the previous release

- Previous documented release: [22.3.8](https://sdcorejs.github.io/sdcorejs-angular/docs/22.3.8/index.json)
- Source diff: https://github.com/sdcorejs/sdcorejs-angular/compare/v3.8...v3.9
