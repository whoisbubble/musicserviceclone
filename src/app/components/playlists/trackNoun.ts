const pluralRules = new Intl.PluralRules('ru');

export function trackNoun(count: number) {
  switch (pluralRules.select(count)) {
    case 'one':
      return 'трек';
    case 'few':
      return 'трека';
    default:
      return 'треков';
  }
}
