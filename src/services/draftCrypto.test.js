import {decryptDraftPayload, encryptDraftPayload} from './draftCrypto';

describe('draft encryption on the app engine', () => {
  const originalDecoder = global.TextDecoder;

  // Hermes has no TextDecoder; Node does, which would hide its use.
  beforeEach(() => {
    delete global.TextDecoder;
  });

  afterEach(() => {
    global.TextDecoder = originalDecoder;
  });

  it('reads back a Hebrew draft', async () => {
    const data = new Uint8Array([1]);
    const text = JSON.stringify({firstName: 'שרה', notes: '100% 😀'});

    const sealed = await encryptDraftPayload(text, data);

    await expect(decryptDraftPayload(sealed, data)).resolves.toBe(text);
  });
});
