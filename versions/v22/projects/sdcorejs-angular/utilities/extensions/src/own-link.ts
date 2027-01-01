import { sdParseUrl } from './url-safety';

/**
 * Requests an http(s) link of this origin to read its content, following redirects.
 *
 * Gives `null` when the link leads to another origin that does not let this page read it, such as file storage without
 * CORS. Rejects when there is no answer to read: no network, or a Content Security Policy that blocks the request.
 *
 * why: a click on `<a download>` does not work for every such link. When the server redirects to another origin, the browser
 * ignores `download` and replaces the application with the file.
 *
 * Internal (`ɵ`): not covered by SemVer, applications must not use it.
 */
export async function ɵsdReadOwnLink(href: string): Promise<Response | null> {
  try {
    return await fetch(href);
  } catch (error) {
    const redirected = await fetch(href, { redirect: 'manual' }).then(
      ({ type }) => type === 'opaqueredirect',
      () => false
    );
    if (redirected) return null;
    throw error;
  }
}

/**
 * The file name at the end of a link, decoded. `undefined` when the path ends with `/`.
 *
 * Internal (`ɵ`): not covered by SemVer, applications must not use it.
 */
export function ɵsdLinkFileName(href: string): string | undefined {
  const segment = sdParseUrl(href)?.pathname.split('/').pop();
  try {
    return segment ? decodeURIComponent(segment) : undefined;
  } catch {
    return segment;
  }
}
