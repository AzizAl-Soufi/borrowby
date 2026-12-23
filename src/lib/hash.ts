/** FNV-1a over UTF-16 code units of each character. Saved progress depends on the result, so never change it. */
export const hashNumber = (text: string): number =>
  [...text].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);

export const hashText = (text: string): string => hashNumber(text).toString(36);
