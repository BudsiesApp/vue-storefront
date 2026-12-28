describe('loadCardFonts', () => {
  it('resolves only after every face has settled, including when one fails', async () => {
    const settle: Record<string, { resolve: () => void, reject: (error: Error) => void }> = {};
    Object.defineProperty(document, 'fonts', {
      configurable: true,
      value: {
        load: (font: string) => new Promise<void>((resolve, reject) => { settle[font] = { resolve, reject }; })
      }
    });
    const { loadCardFonts } = await import('../../helpers/card-glyphs');
    let loaded = false;
    loadCardFonts().then(() => { loaded = true; });
    const faces = Object.keys(settle);
    expect(faces.length).toBeGreaterThan(1);

    settle[faces[0]].reject(new Error('NetworkError'));
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(loaded).toBe(false);

    faces.slice(1).forEach(face => settle[face].resolve());
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(loaded).toBe(true);
  });
});
