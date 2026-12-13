/**
 * Dates in Vibe and Snapshot mode follow the person's locale (the same order the browser's own
 * date picker uses), with the month as a word so 04/03 is never ambiguous.
 */
export function formatLocalMoment(value: string | Date, locale?: string): string {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}
