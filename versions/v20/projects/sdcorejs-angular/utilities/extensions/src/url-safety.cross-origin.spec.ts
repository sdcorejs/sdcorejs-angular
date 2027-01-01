import { ɵsdIsCrossOriginHttpUrl } from './url-safety';

describe('ɵsdIsCrossOriginHttpUrl', () => {
  it('accepts an absolute http(s) link on another origin', () => {
    for (const url of ['https://cdn.example.com/a.pdf', `http://${location.hostname}:1/a.pdf`]) {
      expect(ɵsdIsCrossOriginHttpUrl(url)).withContext(url).toBe(true);
    }
  });

  it('refuses links on this origin, other schemes and values that are not links', () => {
    for (const url of [
      `${location.origin}/a.pdf`,
      '/a.pdf',
      'a.pdf',
      `blob:${location.origin}/0f8e2c4a`,
      'data:application/pdf;base64,JVBERi0=',
      'javascript:alert(1)//http',
      '',
      null,
      undefined,
    ]) {
      expect(ɵsdIsCrossOriginHttpUrl(url)).withContext(String(url)).toBe(false);
    }
  });
});
