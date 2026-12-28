import de from '../../assets/i18n/de.json';
import en from '../../assets/i18n/en.json';
import { UI_LANGUAGES } from '../domain/model/settings';

type Tree = { [key: string]: string | Tree };

const translations: Record<string, Tree> = { en, de };

function flatten(tree: Tree, prefix = ''): Map<string, string> {
  const entries = new Map<string, string>();
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix + key;
    if (typeof value === 'string') {
      entries.set(path, value);
    } else {
      flatten(value, `${path}.`).forEach((text, nested) => entries.set(nested, text));
    }
  }
  return entries;
}

const placeholders = (text: string): string[] => [...text.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1]).sort();

// No release with a half-translated language (ADR-0027).
describe('translations', () => {
  const english = flatten(en);

  it('has a file for every UI language', () => {
    expect(Object.keys(translations).sort()).toEqual([...UI_LANGUAGES].sort());
  });

  for (const language of UI_LANGUAGES.filter((l) => l !== 'en')) {
    describe(language, () => {
      const translated = flatten(translations[language]);

      it('has every English key and no others', () => {
        expect([...translated.keys()].filter((key) => !english.has(key))).toEqual([]);
        expect([...english.keys()].filter((key) => !translated.has(key))).toEqual([]);
      });

      it('has no empty texts', () => {
        expect([...translated].filter(([, text]) => text.trim() === '').map(([key]) => key)).toEqual([]);
      });

      it('uses the same placeholders as English', () => {
        const mismatches = [...english]
          .filter(([key, text]) => placeholders(text).join() !== placeholders(translated.get(key) ?? '').join())
          .map(([key]) => key);
        expect(mismatches).toEqual([]);
      });
    });
  }
});
