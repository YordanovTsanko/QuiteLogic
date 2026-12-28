import { afterEach, describe, expect, it, vi } from 'vitest';
import { FAQ, Service } from '../../src/models/content.js';
import { applyTextUpdates } from '../../src/seeders/content.js';
import { faqSeed } from '../../src/seeders/data/faq.js';
import { servicesSeed } from '../../src/seeders/data/services.js';
import { textUpdates } from '../../src/seeders/data/text-updates.js';

type Row = Record<string, string>;
type Filter = Record<string, string | { $in: string[] }>;

/** Прост заместител на updateOne: точно съвпадение (или $in) по всички полета от филтъра + $set. */
function fakeCollection(rows: Row[]) {
  return ((filter: Filter, change: { $set: Row }) => {
    const row = rows.find((r) =>
      Object.entries(filter).every(([k, v]) => (typeof v === 'string' ? r[k] === v : v.$in.includes(r[k]!))),
    );
    if (row) Object.assign(row, change.$set);
    return Promise.resolve({ modifiedCount: row ? 1 : 0 });
  }) as never;
}

afterEach(() => vi.restoreAllMocks());

describe('обновяване на началните текстове', () => {
  it.each(textUpdates)('„$key“: новият текст съвпада със seed файла', (u) => {
    const current =
      u.collection === 'service'
        ? servicesSeed.find((s) => s.slug === u.key)?.shortDescription
        : faqSeed.find((f) => f.question === u.key)?.answer;
    expect(current).toBe(u.to);
  });

  it('сменя старите текстове, не пипа редактираните и второ пускане не прави нищо', async () => {
    const rows = (collection: string, id: string): Row[] =>
      textUpdates
        .filter((u) => u.collection === collection)
        .map((u) => ({ [id]: u.key, [u.field]: u.from.at(-1)! }));
    const services = rows('service', 'slug');
    const faqs = rows('faq', 'question');
    const mobile = services.find((s) => s.slug === 'mobilni-prilozheniya')!;
    mobile.shortDescription = 'Мой текст от админа';
    vi.spyOn(Service, 'updateOne').mockImplementation(fakeCollection(services));
    vi.spyOn(FAQ, 'updateOne').mockImplementation(fakeCollection(faqs));

    expect(await applyTextUpdates()).toBe(textUpdates.length - 1);
    expect(mobile.shortDescription).toBe('Мой текст от админа');
    expect(services.find((s) => s.slug === 'personaliziran-softuer')?.shortDescription).toBe(
      'Програма, направена само за вашата фирма, само с функциите, които ви трябват.',
    );
    expect(faqs[0]?.answer).toContain('от няколко дни до месец');
    expect(await applyTextUpdates()).toBe(0);
  });
});
