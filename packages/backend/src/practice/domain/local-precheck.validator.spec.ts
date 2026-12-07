import { LocalPrecheckValidator } from './local-precheck.validator';

describe('LocalPrecheckValidator', () => {
  const validator = new LocalPrecheckValidator();

  it('rejects empty or < 4 word sentences', async () => {
    const [r1, r2] = await validator.validate({
      word: 'ephemeral',
      sentences: ['', 'Too short here.'],
      lang: 'en',
    });

    expect(r1.ok).toBe(false);
    expect(r2.ok).toBe(false);
  });

  it('rejects identical sentences (case-insensitive)', async () => {
    const [r1, r2] = await validator.validate({
      word: 'ephemeral',
      sentences: [
        'Fame is often ephemeral in modern culture.',
        'fame is often ephemeral in modern culture.',
      ],
      lang: 'uk',
    });

    expect(r1.ok).toBe(true);
    expect(r2.ok).toBe(false);
    expect(r2.message).toContain('різними');
  });

  it('accepts two distinct sentences with >= 4 words', async () => {
    const [r1, r2] = await validator.validate({
      word: 'ephemeral',
      sentences: [
        'Fame is often ephemeral in modern culture.',
        'The beauty of cherry blossoms is ephemeral.',
      ],
      lang: 'en',
    });

    expect(r1.ok).toBe(true);
    expect(r2.ok).toBe(true);
  });
});
