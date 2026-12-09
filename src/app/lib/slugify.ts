export function slugify(text: string): string {
  if (!text) return '';

  const translitMap: Record<string, string> = {
    а: 'a',
    б: 'b',
    в: 'v',
    г: 'g',
    д: 'd',
    е: 'e',
    ё: 'e',
    ж: 'zh',
    з: 'z',
    и: 'i',
    й: 'y',
    к: 'k',
    л: 'l',
    м: 'm',
    н: 'n',
    о: 'o',
    п: 'p',
    р: 'r',
    с: 's',
    т: 't',
    у: 'u',
    ф: 'f',
    х: 'kh',
    ц: 'ts',
    ч: 'ch',
    ш: 'sh',
    щ: 'shch',
    ъ: '',
    ы: 'y',
    ь: '',
    э: 'e',
    ю: 'iu',
    я: 'ia',
    ' ': '-',
    ':': '-',
    ',': '-',
    '.': '-',
    '(': '-',
    ')': '-',
    '!': '-',
    '?': '-',
  };

  const result = text.toLowerCase().trim();
  let slug = '';

  for (let i = 0; i < result.length; i += 1) {
    const char = result[i];
    slug += translitMap[char] !== undefined ? translitMap[char] : char;
  }

  return slug.replace(/-+/g, '-').replace(/^-+|-+$/g, '');
}

export function generateArchiveUrl(playlistId: number, playlistTitle: string): string {
  const baseUrl = 'https://storage.yandexcloud.net/muzvizor-storage';
  const slug = slugify(playlistTitle);
  return `${baseUrl}/${playlistId}-${slug}.zip`;
}

