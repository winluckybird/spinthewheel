import en from '../content/copy/en.json';

export type Locale = 'en';
export type CopyKey = keyof typeof en;

const dictionaries = { en } as const;

export function getCopy(locale: Locale, key: CopyKey): string {
  return dictionaries[locale][key];
}
