export function splitLetterPages(text: string, wordsPerPage = 180): string[] {
  const words = text.match(/\S+\s*/g) ?? [];
  if (!words.length) return [''];
  const pages: string[] = [];
  for (let i = 0; i < words.length; i += wordsPerPage) {
    pages.push(words.slice(i, i + wordsPerPage).join(''));
  }
  return pages;
}

export function clampPage(page: number, total: number): number {
  return Math.max(0, Math.min(Math.max(0, total - 1), Math.trunc(page) || 0));
}
