import { SdUtilities } from './utility.extension';

/** `SdUtilities.download` với link http(s) tuyệt đối của chính origin này. */
describe('SdUtilities.download with a link on this origin', () => {
  const LINK = `${location.origin}/files/bao%20cao.pdf?v=1#p`;
  let clicked: { href: string; download: string }[];
  let saved: Blob[];
  let open: jasmine.Spy;
  let errors: jasmine.Spy;

  const onClick = (event: Event): void => {
    event.preventDefault();
    const { href, download } = event.target as HTMLAnchorElement;
    clicked.push({ href, download });
  };
  const settle = () => new Promise(resolve => setTimeout(resolve, 20));
  const until = async (condition: () => boolean) => {
    for (let attempt = 0; attempt < 100 && !condition(); attempt++) await settle();
  };
  const answer = (...answers: (Partial<Response> | Error)[]) => {
    const fetch = spyOn(window, 'fetch');
    fetch.and.callFake(() => {
      const next = answers.shift() ?? new Error('unexpected request');
      return next instanceof Error ? Promise.reject(next) : Promise.resolve(next as Response);
    });
    return fetch;
  };

  beforeEach(() => {
    clicked = [];
    saved = [];
    document.addEventListener('click', onClick);
    open = spyOn(window, 'open').and.returnValue(null);
    errors = spyOn(console, 'error');
    const create = URL.createObjectURL.bind(URL);
    spyOn(URL, 'createObjectURL').and.callFake(source => {
      saved.push(source as Blob);
      return create(source);
    });
  });
  afterEach(() => document.removeEventListener('click', onClick));

  it('reads the link and saves its content, never following the link itself', async () => {
    const fetch = answer(new Response('content'));
    SdUtilities.download(LINK, 'report.pdf');
    await until(() => clicked.length > 0);

    expect(fetch.calls.allArgs()).toEqual([[LINK]]);
    expect(clicked.length).toBe(1);
    expect(clicked[0].href).toMatch(/^blob:/);
    expect(clicked[0].download).toBe('report.pdf');
    expect(await saved[0].text()).toBe('content');
    expect(open).not.toHaveBeenCalled();
  });

  it('saves a real answer of the server', async () => {
    SdUtilities.download(`${location.origin}/context.html`, 'context.html');
    await until(() => clicked.length > 0);
    expect(clicked.map(({ download }) => download)).toEqual(['context.html']);
    expect(await saved[0].text()).toContain('<html');
  });

  it('names the file after the link when the caller gives no name', async () => {
    answer(new Response('1'), new Response('2'), new Response('3'));
    SdUtilities.download(LINK);
    SdUtilities.download(`${location.origin}/files/100%.pdf`, null);
    SdUtilities.download(`${location.origin}/`, '');
    await until(() => clicked.length === 3);
    const names = clicked.map(({ download }) => download);
    expect(names.slice(0, 2)).toEqual(['bao cao.pdf', '100%.pdf']);
    expect(names[2]).toMatch(/^file_/);
  });

  it('opens a tab when the link leads to another origin that cannot be read', async () => {
    const fetch = answer(new TypeError('Failed to fetch'), { type: 'opaqueredirect' });
    SdUtilities.download(LINK, 'report.pdf');
    await until(() => open.calls.any());

    expect(fetch.calls.allArgs()).toEqual([[LINK], [LINK, { redirect: 'manual' }]]);
    expect(open).toHaveBeenCalledOnceWith(LINK, '_blank', 'noopener,noreferrer');
    expect(clicked).toEqual([]);
  });

  for (const status of [401, 404, 500]) {
    it(`shows the server's answer in a tab, and saves nothing, on status ${status}`, async () => {
      answer(new Response('error', { status }));
      SdUtilities.download(LINK, 'report.pdf');
      await until(() => open.calls.any());

      expect(open).toHaveBeenCalledOnceWith(LINK, '_blank', 'noopener,noreferrer');
      expect(clicked).toEqual([]);
      expect(saved).toEqual([]);
    });
  }

  const unreadable: { title: string; answers: () => (Partial<Response> | Error)[] }[] = [
    { title: 'the server cannot be reached', answers: () => [new TypeError('Failed to fetch'), new TypeError('Failed to fetch')] },
    { title: 'the link works only without following it', answers: () => [new TypeError('Failed to fetch'), { type: 'basic' }] },
    { title: 'the content is cut off', answers: () => [{ ok: true, blob: () => Promise.reject(new TypeError('network error')) }] },
  ];
  for (const { title, answers } of unreadable) {
    it(`keeps the page, opens nothing and tells the developer when ${title}`, async () => {
      answer(...answers());
      expect(() => SdUtilities.download(LINK, 'report.pdf')).not.toThrow();
      await until(() => errors.calls.any());

      expect(errors).toHaveBeenCalledTimes(1);
      expect(open).not.toHaveBeenCalled();
      expect(clicked).toEqual([]);
    });
  }

  it('leaves relative paths to the browser', () => {
    const fetch = answer();
    SdUtilities.download('/files/a.pdf', 'a.pdf');
    expect(fetch).not.toHaveBeenCalled();
    expect(clicked).toEqual([{ href: `${location.origin}/files/a.pdf`, download: 'a.pdf' }]);
  });
});
